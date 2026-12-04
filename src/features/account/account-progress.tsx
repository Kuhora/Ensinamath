"use client";

import { useEffect, useSyncExternalStore } from "react";
import { isUuid } from "../daily-challenge/challenge-contracts";
import { localKeys, localObject, readLocal, removeLocal, writeLocal } from "../daily-challenge/local-storage";
import { answerKey, validateSavedAnswer, type SavedAnswer, type StudyAnswer } from "../daily-challenge/student-progress";
import type { AccountAnswer } from "./progress-input";

type Profile = { id: string; email: string; deletionVerified: boolean };
type Snapshot = {
  status: "checking" | "disabled" | "anonymous" | "expired" | "synced" | "pending" | "unavailable";
  profile: Profile | null;
  expiredOwner?: string;
  answers: Map<string, StudyAnswer>;
  solutions: Map<string, SavedAnswer>;
  historyReady: boolean;
  pendingSync: boolean;
  writeFailed: boolean;
  rejected: boolean;
  generation: number;
};
type Remote = { status: "disabled" | "unavailable" } | { status: "anonymous"; accountsUnavailable?: true }
  | { status: "expired"; owner: string } | {
  status: "unavailable"; profile: Profile;
} | { status: "synced"; profile: Profile; revision: string; answers: AccountAnswer[]; today: SavedAnswer[]; studyUnavailable: boolean }
  | { status: "unchanged"; profile: Profile; revision: string };
type Pending = { answer: SavedAnswer; receipt: string | null; rejected?: true };

const accountData = "ensinamath:account-data:";
export const accountStorageKey = (key: string, owner: string | null) => owner ? accountData + owner + ":" + key : key;
const ownerKey = "ensinamath:account-owner";
const signalKey = "ensinamath:account-changed";
const outboxPrefix = (owner: string) => accountStorageKey("pending:", owner);
const queueLock = "ensinamath:account-queue";
const initial: Snapshot = { status: "checking", profile: null, answers: new Map(), solutions: new Map(),
  generation: 0, historyReady: false, pendingSync: false, writeFailed: false, rejected: false };
let snapshot = initial;
let confirmed: {
  owner: string; revision: string; refreshedAt: number; studyUnavailable: boolean;
  answers: Map<string, StudyAnswer>; solutions: Map<string, SavedAnswer>;
} | null = null;
let epoch = 0;
let requests = new AbortController();
let inFlight: Promise<void> | null = null;
let dirty = false;
let channel: BroadcastChannel | null = null;
let markedOwner: string | null = null;
const listeners = new Set<() => void>();
const outbox = new Map<string, Pending>();
const volatile = new Set<string>();
const volatileLocks = new Map<string, () => void>();

function releaseVolatile(owner: string) {
  if ([...volatile].some((key) => key.startsWith(outboxPrefix(owner)))) return;
  volatileLocks.get(owner)?.();
  volatileLocks.delete(owner);
}

function forgetPending(owner: string, key: string) {
  outbox.delete(key);
  volatile.delete(key);
  releaseVolatile(owner);
}

function persistPending(owner: string, key: string, entry: Pending) {
  outbox.set(key, entry);
  if (writeLocal(key, entry) ||
    writeLocal(key, { ...entry, answer: { ...entry.answer, result: { ...entry.answer.result, images: {} } } })) {
    volatile.delete(key);
    releaseVolatile(owner);
    return;
  }
  volatile.add(key);
  if (navigator.locks && !volatileLocks.has(owner)) {
    // A sleeping tab can have progress that did not fit in shared storage.
    const lease = Promise.withResolvers<void>();
    volatileLocks.set(owner, lease.resolve);
    void navigator.locks.request(outboxPrefix(owner), { mode: "shared" }, () => lease.promise).catch(() => {});
  }
}

async function withQueueLock<T>(task: () => T | Promise<T>): Promise<T> {
  if (!navigator.locks) return task();
  let started = false;
  try {
    return await navigator.locks.request(queueLock, () => {
      started = true;
      return task();
    });
  } catch (error) {
    if (started) throw error;
    return task();
  }
}

function emit(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getAccountProgress() {
  return snapshot;
}

export function useAccountProgress() {
  return useSyncExternalStore(subscribe, getAccountProgress, () => initial);
}

export function accountReady(state = snapshot) {
  return state.profile !== null || state.status === "anonymous" || state.status === "disabled";
}

function clearScope(owner: string) {
  if (!isUuid(owner)) return;
  const prefix = accountStorageKey("", owner);
  const pending = outboxPrefix(owner);
  for (const key of localKeys(prefix) ?? []) removeLocal(key);
  for (const key of outbox.keys()) {
    if (key.startsWith(pending)) forgetPending(owner, key);
  }
  if (readLocal(ownerKey) === owner) removeLocal(ownerKey);
}

function invalidate(status: "checking" | "anonymous" = "checking") {
  epoch++;
  confirmed = null;
  requests.abort();
  requests = new AbortController();
  emit({ ...initial, status, generation: snapshot.generation + 1 });
  void refreshAccountProgress();
}

function accountEvent(event: unknown) {
  if (event === "flush") {
    void refreshAccountProgress();
    return;
  }
  const owner = localObject(event)?.left;
  const leftCurrent = isUuid(owner) && (owner === snapshot.profile?.id || owner === snapshot.expiredOwner);
  if (isUuid(owner)) clearScope(owner);
  invalidate(leftCurrent ? "anonymous" : "checking");
}

function notifyTabs(event: "flush" | { left?: string }) {
  if (channel) channel.postMessage(event);
  else writeLocal(signalKey, { event, id: crypto.randomUUID() });
}

export function announceAccountChange(owner?: string) {
  const event = { left: owner };
  accountEvent(event);
  notifyTabs(event);
}

export async function accountRequest(path: string, body?: object, revision?: string) {
  const signal = AbortSignal.any([requests.signal, AbortSignal.timeout(15_000)]);
  const request = () => fetch(path, {
    credentials: "same-origin", cache: "no-store", signal,
    ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : revision ? { headers: { "X-Study-Revision": revision } } : {}),
  });
  // A single browser session shares refresh cookies across all its tabs.
  if (navigator.locks) {
    let started = false;
    try {
      return await navigator.locks.request("ensinamath:auth-request", { signal }, () => {
        started = true;
        return request();
      });
    } catch (error) {
      if (started || signal.aborted) throw error;
    }
  }
  return request();
}

function applyRemote(remote: Remote, currency: number) {
  if (currency !== epoch) return;
  if (remote.status === "disabled" || remote.status === "anonymous" || remote.status === "expired") {
    confirmed = null;
    const previous = snapshot.profile?.id ?? snapshot.expiredOwner ?? readLocal(ownerKey);
    const expiredOwner = remote.status === "expired" && isUuid(remote.owner) ? remote.owner : isUuid(previous) ? previous : undefined;
    const status = expiredOwner && remote.status !== "disabled" ? "expired"
      : remote.status === "anonymous" && remote.accountsUnavailable ? "disabled" : remote.status;
    emit({ ...initial, status,
      expiredOwner, generation: snapshot.generation + Number(snapshot.profile !== null) });
    return;
  }
  if (remote.status === "unavailable" && !("profile" in remote) &&
    (snapshot.status === "anonymous" || snapshot.status === "disabled" || snapshot.status === "expired")) return;
  const profile = "profile" in remote ? remote.profile : snapshot.profile;
  const owner = profile?.id;
  const changed = owner !== snapshot.profile?.id;
  if (confirmed?.owner !== owner) confirmed = null;
  if (remote.status === "synced") {
    confirmed = {
      owner: remote.profile.id, revision: remote.revision, refreshedAt: Date.now(), studyUnavailable: remote.studyUnavailable,
      answers: new Map(remote.answers.map(({ correct, ...entry }) => [answerKey(entry), { ...entry, result: { correct: correct === true } }])),
      solutions: new Map(remote.today.map((answer) => [answerKey(answer), answer])),
    };
  }
  if (owner && (readLocal(ownerKey) === owner || writeLocal(ownerKey, owner))) markedOwner = owner;
  const serverAnswers = confirmed?.answers ?? initial.answers;
  const serverSolutions = confirmed?.solutions ?? initial.solutions;
  let answers = serverAnswers;
  let solutions = serverSolutions;
  let pendingSync = false;
  let writeFailed = false;
  let rejected = false;
  for (const [key, pending] of outbox) {
    if (!owner || !key.startsWith(outboxPrefix(owner))) continue;
    const id = answerKey(pending.answer);
    if (serverAnswers.has(id)) continue;
    pendingSync ||= !pending.rejected;
    rejected ||= pending.rejected === true;
    writeFailed ||= volatile.has(key);
    if (!pending.rejected) {
      if (answers === serverAnswers) answers = new Map(answers);
      answers.set(id, pending.answer);
    }
    if (solutions === serverSolutions) solutions = new Map(solutions);
    solutions.set(id, pending.answer);
  }
  const historyReady = confirmed !== null;
  const status = remote.status === "unavailable" || !confirmed || confirmed.studyUnavailable ? "unavailable"
    : pendingSync ? "pending" : "synced";
  if (!changed && profile?.email === snapshot.profile?.email && profile?.deletionVerified === snapshot.profile?.deletionVerified &&
    answers === snapshot.answers && solutions === snapshot.solutions && status === snapshot.status &&
    historyReady === snapshot.historyReady && pendingSync === snapshot.pendingSync &&
    writeFailed === snapshot.writeFailed && rejected === snapshot.rejected) return;
  emit({ profile, answers, solutions, status, historyReady, pendingSync, writeFailed, rejected,
    generation: snapshot.generation + Number(changed) });
}

async function fetchRemote(): Promise<Remote> {
  const revision = confirmed && !confirmed.studyUnavailable && Date.now() - confirmed.refreshedAt < 15 * 60_000
    ? confirmed.revision : undefined;
  const response = await accountRequest("/api/study-progress", undefined, revision);
  const remote = await response.json() as Remote;
  if (remote.status === "unchanged" && (!revision || remote.revision !== revision || remote.profile.id !== confirmed?.owner)) {
    return { status: "unavailable" };
  }
  return remote;
}

async function synchronize() {
  const currency = epoch;
  try {
    const remote = await fetchRemote();
    if (currency !== epoch) return;
    const previous = snapshot.profile?.id ?? snapshot.expiredOwner ?? readLocal(ownerKey);
    if ("profile" in remote && isUuid(previous) && previous !== remote.profile.id) {
      if (await hasPending(previous)) {
        // The browser may have cleared its cookies while retaining the previous queue.
        if (currency !== epoch) return;
        applyRemote({ status: "expired", owner: previous }, currency);
        await accountRequest("/api/account", { action: "logout", expected: remote.profile.id, confirmed: true });
        return;
      }
      if (currency !== epoch) return;
      clearScope(previous);
    }
    if (remote.status !== "synced" && remote.status !== "unchanged") {
      applyRemote(remote, currency);
      return;
    }
    const owner = remote.profile.id;
    const prefix = outboxPrefix(owner);
    for (const key of localKeys(prefix) ?? []) {
      const pending = localObject(readLocal(key));
      const answer = validateSavedAnswer(key.slice(prefix.length), pending?.answer);
      if (answer && (typeof pending?.receipt === "string" || pending?.receipt === null) &&
        (!outbox.has(key) || (pending.rejected === true && !outbox.get(key)?.rejected))) {
        outbox.set(key, { answer, receipt: pending.receipt, ...(pending.rejected === true ? { rejected: true } : {}) });
      }
    }
    applyRemote(remote, currency);
    const uploaded = new Set<string>();
    let failed = false;
    let changedQueue = false;
    for (const [key, entry] of outbox) {
      if (currency !== epoch || snapshot.profile?.id !== owner) return;
      if (!key.startsWith(prefix)) continue;
      if (confirmed?.answers.has(answerKey(entry.answer))) {
        removeLocal(key);
        forgetPending(owner, key);
        continue;
      }
      if (entry.rejected) continue;
      const response = entry.receipt
        ? await accountRequest("/api/study-progress", { action: "retry", expected: owner, receipt: entry.receipt })
        : null;
      if (currency !== epoch || snapshot.profile?.id !== owner) return;
      if (response?.status === 401) { invalidate(); return; }
      if (response?.ok) uploaded.add(key);
      else if (!response || response.status === 400 || response.status === 422) {
        if (outbox.get(key) !== entry) continue;
        persistPending(owner, key, { ...entry, receipt: null, rejected: true });
        changedQueue = true;
      }
      else failed = true;
    }
    if (uploaded.size) {
      const latest = await fetchRemote();
      if (currency !== epoch) return;
      if ((latest.status === "synced" || latest.status === "unchanged") && latest.profile.id === owner) {
        for (const key of uploaded) {
          const entry = outbox.get(key);
          const synchronized = entry && (latest.status === "synced"
            ? latest.answers.some(({ itemId }) => entry.answer.itemId === itemId)
            : confirmed?.answers.has(answerKey(entry.answer)));
          if (!synchronized) continue;
          removeLocal(key);
          forgetPending(owner, key);
        }
      }
      applyRemote(latest, currency);
    } else if (changedQueue && confirmed) {
      applyRemote({ status: "unchanged", profile: remote.profile, revision: confirmed.revision }, currency);
    }
    if (failed && snapshot.profile?.id === owner) applyRemote({ status: "unavailable" }, currency);
  } catch {
    applyRemote({ status: "unavailable" }, currency);
  }
}

export function refreshAccountProgress() {
  dirty = true;
  if (!inFlight) {
    inFlight = (async () => {
      while (dirty) {
        dirty = false;
        await synchronize();
      }
    })().finally(() => { inFlight = null; });
  }
  return inFlight;
}

export function queueAccountAnswer(owner: string, answer: SavedAnswer, receipt: string | null) {
  const generation = snapshot.generation;
  return withQueueLock(() => {
    if (snapshot.profile?.id !== owner || snapshot.generation !== generation ||
      (markedOwner === owner && readLocal(ownerKey) !== owner)) return;
    const id = answerKey(answer);
    const key = outboxPrefix(owner) + id;
    if (snapshot.answers.has(id) || outbox.has(key) || readLocal(key)) return;
    const entry = { answer, receipt };
    persistPending(owner, key, entry);
    emit({ ...snapshot, status: "pending", pendingSync: true, writeFailed: snapshot.writeFailed || volatile.has(key),
      answers: new Map(snapshot.answers).set(id, answer), solutions: new Map(snapshot.solutions).set(id, answer) });
    void refreshAccountProgress();
  });
}

export function discardRejectedAnswers(owner: string) {
  return withQueueLock(() => {
    const { profile } = snapshot;
    if (profile?.id !== owner) return;
    const prefix = outboxPrefix(owner);
    for (const [key, entry] of outbox) {
      if (!key.startsWith(prefix) || !entry.rejected) continue;
      removeLocal(key);
      if (readLocal(key) === null) forgetPending(owner, key);
    }
    applyRemote({ status: "unavailable", profile }, epoch);
    void refreshAccountProgress();
  });
}

async function hasPending(owner: string) {
  const prefix = outboxPrefix(owner);
  const keys = localKeys(prefix);
  if (!keys || !navigator.locks || keys.length || [...outbox.keys()].some((key) => key.startsWith(prefix))) return true;
  try {
    const locks = await navigator.locks.query();
    return [...(locks.held ?? []), ...(locks.pending ?? [])].some(({ name }) => name === prefix);
  } catch {
    return true;
  }
}

export async function leaveAccount(owner: string, discard: boolean) {
  if (!discard && snapshot.profile?.id === owner) {
    notifyTabs("flush");
    const deadline = AbortSignal.timeout(8_000);
    await Promise.race([refreshAccountProgress(), new Promise<void>((done) => {
      deadline.addEventListener("abort", () => done(), { once: true });
    })]);
  }
  return withQueueLock(async () => {
    if (snapshot.profile?.id !== owner && snapshot.expiredOwner !== owner) return "session";
    if (!discard && await hasPending(owner)) return "pending";
    const response = await accountRequest("/api/account", { action: "logout", expected: owner, confirmed: discard });
    const { status } = await response.json();
    if (status === "signed_out") announceAccountChange(owner);
    return status as string;
  });
}

export function AccountSync() {
  useEffect(() => {
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(signalKey);
      channel.onmessage = (event) => accountEvent(event.data);
    }
    const refresh = () => {
      if (document.visibilityState === "visible" && snapshot.status !== "disabled") void refreshAccountProgress();
    };
    const storage = (event: StorageEvent) => {
      if (event.key === signalKey) accountEvent(localObject(readLocal(signalKey))?.event);
      else if (event.key === null) invalidate();
      else if (event.key?.startsWith(accountData)) {
        const owner = snapshot.profile?.id ?? snapshot.expiredOwner;
        if (!event.newValue && owner && event.key.startsWith(outboxPrefix(owner)) && !volatile.has(event.key)) {
          forgetPending(owner, event.key);
          refresh();
        } else if (event.newValue && owner && event.key.startsWith(outboxPrefix(owner))) {
          refresh();
        }
      }
    };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) invalidate(); };
    const timer = window.setInterval(() => {
      if (snapshot.profile || snapshot.status === "unavailable") refresh();
    }, 30_000);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", restore);
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", refresh);
      channel?.close();
      channel = null;
    };
  }, []);
  return null;
}
