"use client";

import { BookOpen, ChartNoAxesColumnIncreasing, ChevronDown, CircleAlert, CircleCheck, Cloud, Download, Layers, LogOut, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import localFont from "next/font/local";
import { useEffect, useState, type FormEvent } from "react";
import { useAnonymousProgress } from "@/features/daily-challenge/components/use-student-progress";
import { accountRequest, announceAccountChange, discardRejectedAnswers, getAccountProgress, leaveAccount, refreshAccountProgress, useAccountProgress } from "./account-progress";
import { importLimit, parseElapsed } from "./progress-input";

const messages: Record<string, string> = {
  unavailable: "O serviço está indisponível. Tente novamente em instantes.",
  invalid: "Confira os dados informados e tente novamente.",
  session: "Sua sessão mudou ou expirou. Entre novamente para continuar.",
  deleted: "Sua conta e o histórico sincronizado foram excluídos.",
  signed_out: "Você saiu da conta.",
  verify_delete: "A confirmação expirou. Confirme sua identidade com Google novamente.",
  "oauth-outra-conta": "Escolha a mesma conta do Google ou saia antes de trocar de conta.",
  "oauth-cancelado": "A autorização no Google foi cancelada. Você pode tentar novamente.",
  "oauth-invalido": "A autorização expirou ou já foi usada. Inicie o acesso de novo nesta página.",
  "oauth-indisponivel": "Não foi possível concluir a autorização com Google. Tente novamente.",
  "exclusao-verificada": "Identidade confirmada. Você pode excluir sua conta agora.",
  imported: "Histórico importado e respostas corrigidas pelo servidor.",
  references: "O histórico contém respostas que não correspondem a desafios publicados. As respostas já importadas foram preservadas.",
};

const primary = "min-h-12 w-fit rounded-md bg-primary px-5 py-2 text-base font-semibold text-primary-foreground enabled:hover:bg-primary-hover disabled:cursor-default disabled:opacity-50 motion-safe:transition-colors";
const linkButton = "inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4 hover:text-primary-hover";
const googleButtonFont = localFont({ src: "./roboto-medium.woff2", weight: "500", display: "swap" });
const sectionTitle = "font-display text-xl font-bold tracking-tight";
const sectionCopy = "mt-2 text-sm leading-6 text-muted-foreground";
const columns = "grid gap-y-5 pt-5 sm:pt-6 lg:grid-cols-2";
const leftColumn = "min-w-0 lg:pe-8 xl:pe-9";
const rightColumn = "min-w-0 border-t pt-6 lg:border-s lg:border-t-0 lg:ps-8 lg:pt-0 xl:ps-9";
const benefits = [
  { Icon: Cloud, title: "Sincronizar progresso", description: "Acesse suas respostas no celular e no computador." },
  { Icon: ChartNoAxesColumnIncreasing, title: "Acompanhar desempenho", description: "Veja seus acertos, sequências e assuntos para revisar." },
  { Icon: BookOpen, title: "Manter o histórico", description: "Consulte os desafios que você já resolveu." },
];

export function AccountPage({ notice }: { notice?: string }) {
  const account = useAccountProgress();
  const anonymous = useAnonymousProgress();
  const [message, setMessage] = useState(notice && Object.hasOwn(messages, notice) ? messages[notice] : "");
  const [busy, setBusy] = useState(false);
  const [confirmExit, setConfirmExit] = useState<string | null>(null);
  const [importGeneration, setImportGeneration] = useState<number | null>(null);
  const importConfirmed = importGeneration === account.generation;
  const profile = account.profile;
  const departingOwner = profile?.id ?? account.expiredOwner;
  const hasLocalHistory = anonymous.answers.size > 0;
  const synced = account.status === "synced" && !account.rejected;
  const SyncIcon = synced ? CircleCheck : CircleAlert;

  useEffect(() => {
    if (notice) {
      if (notice === "conectado" || notice === "exclusao-verificada") announceAccountChange();
      window.history.replaceState(null, "", "/conta");
    }
  }, [notice]);

  async function exit(discard: boolean) {
    if (!departingOwner || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const status = await leaveAccount(departingOwner, discard);
      setConfirmExit(status === "pending" ? departingOwner : null);
      setMessage(messages[status] ?? "");
      if (status === "session") void refreshAccountProgress();
    } catch {
      setMessage(messages.unavailable);
    } finally {
      setBusy(false);
    }
  }

  async function submit(action: "google" | "verify_delete" | "delete", confirmed = false) {
    if (busy) return;
    const generation = account.generation;
    setBusy(true);
    setMessage("");
    try {
      const response = await accountRequest("/api/account", {
        action, expected: departingOwner, confirmed,
      });
      const { status, url } = await response.json();
      if (getAccountProgress().generation !== generation) return;
      if (response.ok && status === "redirect" && typeof url === "string") {
        window.location.assign(url);
        return;
      }
      setMessage(messages[status] ?? "");
      if (status === "deleted") announceAccountChange(profile?.id);
      else if (status === "session" || status === "verify_delete") void refreshAccountProgress();
    } catch {
      if (getAccountProgress().generation === generation) setMessage(messages.unavailable);
    } finally {
      setBusy(false);
    }
  }

  async function importHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || busy || !importConfirmed) return;
    const generation = account.generation;
    setBusy(true);
    setMessage("");
    try {
      const answers = [...anonymous.answers.values()].map(({ itemId, challengeId, date, alternativeId, elapsedMs }) => ({
        itemId, challengeId, date, alternativeId, elapsedMs: parseElapsed(elapsedMs),
      }));
      for (let index = 0; index < answers.length; index += importLimit) {
        if (getAccountProgress().generation !== generation) return;
        const response = await accountRequest("/api/study-progress", { action: "import", confirmed: true,
          expected: profile.id, answers: answers.slice(index, index + importLimit) });
        if (getAccountProgress().generation !== generation) return;
        if (!response.ok) {
          const { status } = await response.json();
          setMessage(messages[status] ?? messages.unavailable);
          return;
        }
      }
      setImportGeneration(null);
      setMessage(messages.imported);
    } catch {
      if (getAccountProgress().generation === generation) setMessage(messages.unavailable);
    } finally {
      setBusy(false);
      void refreshAccountProgress();
    }
  }

  const exitControls = departingOwner && (
    <section className="mt-3" aria-label="Saída da conta">
      {confirmExit === departingOwner ? (
        <>
          <p role="alert" className="text-sm">As respostas pendentes serão perdidas se você sair agora.</p>
          <div className="mt-2 flex flex-wrap gap-x-5">
            <button type="button" className={linkButton} disabled={busy} onClick={() => setConfirmExit(null)}>Cancelar saída</button>
            <button type="button" className="min-h-11 text-sm font-medium text-destructive underline underline-offset-4" disabled={busy} onClick={() => void exit(true)}>Descartar e sair</button>
          </div>
        </>
      ) : (
        <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-md border bg-surface/60 px-3 text-start text-sm font-medium enabled:hover:border-input enabled:hover:bg-surface disabled:opacity-50" disabled={busy} onClick={() => void exit(false)}>
          <LogOut className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>{profile ? "Sair da conta" : "Trocar de conta"}</span>
        </button>
      )}
    </section>
  );

  return (
    <div data-study-page="">
      <header className="border-b pb-4 sm:pb-5">
        <h1 className="flex items-center gap-2.5 font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          <UserRound className="size-6 shrink-0 text-primary" aria-hidden="true" />
          {profile ? "Sua conta" : account.status === "anonymous" || account.status === "expired" ? "Entrar" : "Conta"}
        </h1>
      </header>
      <div>
        {message && !account.profile && <p className="mt-5 text-sm" role="status">{message}</p>}
        {account.status === "expired" && <p className="mt-5 text-sm" role="status">
          Sua sessão expirou. Entre na mesma conta para retomar a sincronização.
        </p>}
        {account.status === "checking" ? <p className="mt-5 text-sm" role="status">Verificando sessão…</p>
          : account.status === "disabled" ? <p className="mt-5 text-sm">Contas indisponíveis neste ambiente.</p>
          : !profile && account.status === "unavailable" ? (
            <div className="mt-5">
              <p className="text-sm" role="status">Não foi possível verificar sua sessão.</p>
              <button type="button" className={linkButton} onClick={() => void refreshAccountProgress()}>Tentar novamente</button>
            </div>
          )
          : profile ? (
            <>
              {message && <p className="mt-4 text-sm" role="status">{message}</p>}
              <div className={columns}>
                <div className={leftColumn}>
                  <div className="flex items-center gap-3 border-b pb-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground" aria-hidden="true">
                      {Array.from(profile.email.trim())[0]?.toLocaleUpperCase("pt-BR") || <UserRound className="size-5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Conta Google</p>
                      <p className="font-semibold wrap-anywhere">{profile.email}</p>
                    </div>
                  </div>
                  <div className="border-b py-4 text-sm text-muted-foreground">
                    <p className="flex items-start gap-3 leading-6" role="status">
                      <SyncIcon className={"mt-0.5 size-5 shrink-0" + (synced ? " text-success" : "")} aria-hidden="true" />
                      {synced ? "Progresso sincronizado." : account.status === "pending" ? "Sincronizando respostas…"
                        : account.status === "unavailable" ? "Sincronização indisponível. Você pode continuar estudando."
                        : "A sincronização tem respostas rejeitadas."}
                    </p>
                    {account.pendingSync && account.status === "unavailable" && <p className="mt-2 text-sm" role="status">Há respostas corrigidas aguardando sincronização.</p>}
                    {account.writeFailed && <p className="mt-2 text-sm" role="status">Uma resposta corrigida ainda não foi salva nem sincronizada. Ela só está disponível nesta aba.</p>}
                    {account.rejected && (
                      <>
                        <p className="mt-2 text-sm">As respostas rejeitadas ficam neste navegador e não entram nas estatísticas da conta.</p>
                        <button type="button" className={linkButton} disabled={busy}
                          onClick={() => void discardRejectedAnswers(profile.id)}>Remover cópias locais rejeitadas</button>
                      </>
                    )}
                    {account.status === "unavailable" && <button type="button" className={linkButton}
                      onClick={() => void refreshAccountProgress()}>Tentar sincronizar novamente</button>}
                  </div>
                  <section className="pt-4" aria-labelledby="manage-title">
                    <h2 id="manage-title" className={sectionTitle}>Gerenciamento da conta</h2>
                    {exitControls}
                    <details className="group mt-2 rounded-md border border-destructive/35" open={profile.deletionVerified || undefined}>
                      <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3 rounded-md px-3 py-2.5 hover:bg-destructive/5 [&::-webkit-details-marker]:hidden"
                        aria-labelledby="delete-title" aria-describedby="delete-description">
                        <Trash2 className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span id="delete-title" className="block text-sm font-medium text-destructive">Excluir conta</span>
                          <span id="delete-description" className="mt-1 block text-sm leading-6 text-muted-foreground">A exclusão é permanente e remove o histórico sincronizado e as respostas pendentes desta conta.</span>
                        </span>
                        <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <div className="px-3 pb-3 ps-10">
                        {profile.deletionVerified ? (
                          <form className="grid gap-4" onSubmit={(event) => {
                            event.preventDefault();
                            void submit("delete", new FormData(event.currentTarget).get("confirm") === "on");
                          }}>
                            <label className="flex min-h-11 items-center gap-2 text-sm">
                              <input name="confirm" type="checkbox" required />
                              Confirmo a exclusão da minha conta.
                            </label>
                            <button className="min-h-11 w-fit rounded-md border border-destructive px-4 py-2 text-sm font-semibold text-destructive enabled:hover:bg-accent disabled:opacity-50"
                              disabled={busy}>Excluir minha conta</button>
                          </form>
                        ) : (
                          <button type="button" className={linkButton} disabled={busy} onClick={() => void submit("verify_delete")}>
                            Confirmar identidade com Google
                          </button>
                        )}
                      </div>
                    </details>
                  </section>
                </div>
                <section className={rightColumn} aria-labelledby="import-title">
                  <h2 id="import-title" className={sectionTitle + " flex items-start gap-2.5"}>
                    <Download className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
                    Importar histórico deste navegador
                  </h2>
                  {hasLocalHistory ? (
                    <>
                      <p className={sectionCopy}>O servidor corrige as respostas importadas pelo gabarito oficial. Elas entram nas estatísticas da conta. Os tempos do navegador ficam fora das médias.</p>
                      <p className="mt-4 flex items-center gap-3 rounded-md border bg-surface px-3 py-3 text-sm font-semibold tabular-nums">
                        <Layers className="size-5 shrink-0 text-primary" aria-hidden="true" />
                        {anonymous.answers.size} {anonymous.answers.size === 1 ? "resposta disponível" : "respostas disponíveis"}
                      </p>
                      <form className="mt-3 grid justify-items-start gap-3" onSubmit={(event) => void importHistory(event)}>
                        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:text-base">
                          <input className="size-4 shrink-0 accent-primary" type="checkbox" required checked={importConfirmed}
                            onChange={(event) => setImportGeneration(event.target.checked ? account.generation : null)} />
                          Quero associar esse histórico à minha conta.
                        </label>
                        <button className={primary} disabled={busy || !importConfirmed}>Importar histórico</button>
                      </form>
                      <p className="mt-4 text-sm leading-6 text-muted-foreground">O histórico importado fica disponível nos dispositivos em que você acessar esta conta.</p>
                    </>
                  ) : (
                    <p className={sectionCopy}>Ainda não há respostas feitas sem conta neste navegador para importar.</p>
                  )}
                </section>
              </div>
            </>
          ) : (
            <div className={columns}>
              <section className={leftColumn} aria-labelledby="sign-in-title">
                <h2 id="sign-in-title" className={sectionTitle}>Acesso com Google</h2>
                <button type="button" disabled={busy} onClick={() => void submit("google")}
                  className={googleButtonFont.className + " mt-4 inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-[10px] rounded-md border border-[#747775] bg-white px-3 text-sm font-medium text-[#1f1f1f] enabled:hover:bg-[#f2f2f2] disabled:opacity-60 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:enabled:hover:bg-[#252526]"}>
                  <Image src="/google-g.png" width={18} height={18} alt="" unoptimized />
                  Continuar com Google
                </button>
                {exitControls}
                <p className={sectionCopy}>Você também pode resolver o desafio e acompanhar seu progresso neste navegador.</p>
                <Link href="/" prefetch={false} className={linkButton + " mt-1"}>Continuar sem conta</Link>
              </section>
              <section className={rightColumn} aria-labelledby="benefits-title">
                <h2 id="benefits-title" className={sectionTitle}>Benefícios da conta</h2>
                <ul className="mt-3 divide-y" role="list">
                  {benefits.map(({ Icon, title, description }) => (
                    <li key={title} className="flex items-start gap-3 py-2.5 first:pt-0">
                      <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold">{title}</p>
                        <p className="mt-0.5 text-sm leading-5 text-muted-foreground">{description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        {(profile || account.status === "checking" || account.status === "disabled") && (
          <Link href="/" prefetch={false} className={linkButton + " mt-4"}>Voltar ao desafio</Link>
        )}
      </div>
    </div>
  );
}
