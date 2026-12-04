import { isUuid, parseGradeItemInput } from "../daily-challenge/challenge-contracts.ts";
import { answerKey, isCivilDate, isElapsedMs, type StudyAnswer } from "../daily-challenge/student-progress.ts";
import { localObject } from "../daily-challenge/local-storage.ts";

type ImportAnswer = Parameters<typeof answerKey>[0] & {
  alternativeId: string;
  elapsedMs: number | null;
};

export type AccountAnswer = Omit<StudyAnswer, "result"> & {
  correct: boolean | null;
  origin: "server" | "imported";
  validatedByServer: boolean;
};

export const importLimit = 100;

export function parseElapsed(value: unknown) {
  return isElapsedMs(value) && value <= 86_400_000 ? value : null;
}

export function parseImport(value: unknown): ImportAnswer[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > importLimit) return null;
  const answers = new Map<string, ImportAnswer>();
  for (const entry of value) {
    const fields = localObject(entry);
    if (!fields || Object.keys(fields).length !== (Object.hasOwn(fields, "correct") ? 6 : 5)) return null;
    const { challengeId, date, itemId, alternativeId, elapsedMs } = fields;
    const input = parseGradeItemInput(itemId, alternativeId);
    if (!isUuid(challengeId) || !isCivilDate(date) || input.status !== "ok" ||
      (elapsedMs !== null && parseElapsed(elapsedMs) === null)) return null;
    const answer = { challengeId, date, ...input.value, elapsedMs: parseElapsed(elapsedMs) };
    const key = answerKey(answer);
    if (answers.has(key)) return null;
    answers.set(key, answer);
  }
  return [...answers.values()];
}
