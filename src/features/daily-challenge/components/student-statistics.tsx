"use client";

import { BookOpen, ChartNoAxesColumnIncreasing } from "lucide-react";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { refreshAccountProgress } from "@/features/account/account-progress";
import { difficultyOptions } from "../difficulty";
import { reviewCriteria, summarizeProgress } from "../student-progress";
import { useDailyWorkRetention } from "./daily-scratchpad-provider";
import { useStudentProgress } from "./use-student-progress";

const percentage = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" });
const panel = "min-w-0 rounded-[0.625rem] border border-rule/75 bg-panel p-3.5 sm:px-4";
const card = "flex min-w-0 flex-col gap-1 rounded-[0.625rem] border px-3 py-2.5";
const metricValue = "order-first font-display text-3xl leading-none font-semibold tracking-tight wrap-anywhere sm:text-[2rem]";
const metricLabel = "text-sm font-semibold text-muted-foreground";
const bar = "h-2.5 w-full appearance-none overflow-hidden rounded-full bg-border [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-current [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-current";
const difficultyColor = { easy: "text-success", medium: "text-primary", hard: "text-destructive" };
const durationPlaceholder = <><span aria-hidden="true">—</span><span className="sr-only">Sem medições</span></>;

function formatDuration(ms: number) {
  if (ms === 0) return "0 s";
  if (ms < 1000) return "Menos de 1 s";
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`, seconds % 60 && `${seconds % 60} s`]
    .filter(Boolean).join(" ");
}

function StatsSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 font-display text-lg leading-snug font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-1.5 text-sm">
      <dt className="wrap-anywhere">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function RateDetails({ correct, total, compact }: { correct: number; total: number; compact?: boolean }) {
  return (
    <>
      {compact ? (
        <>
          <span className="sr-only">{correct} de {total}</span>
          <span aria-hidden="true" className="whitespace-nowrap">{correct}/{total}</span>
        </>
      ) : <span className="whitespace-nowrap">{correct} de {total}</span>}
      {" "}<span className="whitespace-nowrap text-xs font-normal text-muted-foreground">· {percentage.format(correct / total)}</span>
    </>
  );
}

export function StudentStatistics({ date }: { date: string }) {
  useDailyWorkRetention(date);
  const { answers, ready, writeFailed, account } = useStudentProgress();
  const [retrying, setRetrying] = useState(false);
  const unavailable = account.status === "unavailable";
  const expired = account.status === "expired";
  const showStats = ready && !expired && (!unavailable || account.historyReady);
  const error = expired ? "Sua sessão expirou. Entre novamente para consultar seu histórico."
    : unavailable && account.historyReady ? "Sincronização indisponível. O histórico pode estar incompleto."
      : unavailable ? "Não foi possível carregar seu histórico." : null;
  const summary = summarizeProgress(answers.values(), date, account.profile ? "account" : "local");
  const { accuracy, correct, total, time } = summary;
  const imports = [...answers.values()].filter(({ origin }) => origin === "imported").length;
  const metrics = [
    { label: "Questões resolvidas", value: total },
    { label: "Desafios concluídos", value: summary.completed, detail: `Desafios perfeitos: ${summary.perfectChallenges}` },
    {
      label: "Sequência atual",
      value: `${summary.streak.current} ${summary.streak.current === 1 ? "dia" : "dias"}`,
      detail: `Recorde: ${summary.streak.best} ${summary.streak.best === 1 ? "dia" : "dias"}`,
    },
  ];
  const review = summary.bySubject.filter((subject) => subject.review);
  const hasReviewSample = summary.bySubject.some(({ total }) => total >= reviewCriteria.minimumAnswers);
  const recorded = time.total.count;
  const scrollableHistory = summary.byDate.length > 8;

  return (
    <div data-study-page="" className="mx-auto max-w-[72rem] pt-3 tabular-nums sm:pt-4">
      <header data-section-band="" className="mb-4">
        <h1 className="flex items-center gap-2.5 font-display text-[1.375rem] leading-tight font-bold tracking-tight">
          <ChartNoAxesColumnIncreasing className="size-6 shrink-0 text-primary" aria-hidden="true" />
          Estatísticas
        </h1>
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
          <p>Acompanhe seu progresso e identifique os assuntos que precisa revisar.</p>
          <time dateTime={date} className="text-xs text-muted-foreground">{dateFormat.format(new Date(date))}</time>
        </div>
      </header>
      {account.status === "pending" && <p className="mb-3 text-sm text-muted-foreground" role="status">
        Sincronizando respostas…
      </p>}
      {error && <div className={panel + " mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"}>
        <p role="status" className="text-muted-foreground">{error}</p>
        <button type="button" disabled={retrying} onClick={() => {
          setRetrying(true);
          void refreshAccountProgress().finally(() => setRetrying(false));
        }} className="inline-flex min-h-11 cursor-pointer items-center rounded-sm border border-input px-3 font-semibold enabled:hover:border-primary enabled:hover:text-primary disabled:cursor-default disabled:opacity-50">
          {retrying ? "Tentando novamente…" : "Tentar novamente"}
        </button>
        {expired && <Link href="/conta" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Ir para Conta</Link>}
      </div>}
      {showStats && imports > 0 && <p className="mb-3 text-sm text-muted-foreground">
        {imports === 1 ? "1 resposta importada" : imports + " respostas importadas"} do navegador. Importações validadas pelo servidor entram nos indicadores. Os tempos importados são locais, sem verificação, e ficam fora das médias.
      </p>}
      {showStats && writeFailed && <p className="mb-3 text-sm">Algumas respostas só estão disponíveis nesta aba.</p>}

      {!ready && !error && <p role="status" className="text-sm text-muted-foreground">Carregando estatísticas…</p>}
      {showStats && (
        <>
          <section aria-label="Indicadores gerais">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className={card + " border-primary/60 bg-accent"}>
                <dt className="text-[0.8125rem] leading-snug text-accent-foreground">Taxa de acertos</dt>
                <dd className={metricValue}>
                  {accuracy === null ? <><span aria-hidden="true">—</span><span className="sr-only">Sem respostas</span></>
                    : percentage.format(accuracy)}
                </dd>
                <dd className="text-[0.6875rem] leading-tight text-muted-foreground">
                  {correct} {correct === 1 ? "acerto" : "acertos"} em {total} {total === 1 ? "questão" : "questões"}
                </dd>
              </div>
              {metrics.map(({ label, value, detail }) => (
                <div key={label} className={card + " border-rule/75 bg-panel"}>
                  <dt className="text-[0.8125rem] leading-snug">{label}</dt>
                  <dd className={metricValue}>{value}</dd>
                  {detail && <dd className="text-[0.6875rem] leading-tight text-muted-foreground">{detail}</dd>}
                </div>
              ))}
            </dl>
          </section>

          {total === 0 ? (
            <section aria-labelledby="empty-stats-title" className={panel + " mt-4 sm:mt-5"}>
              <h2 id="empty-stats-title" className="font-display text-xl font-bold">
                {account.profile ? "Nenhuma resposta validada ainda" : "Nenhuma resposta ainda"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Responda ao desafio para acompanhar seu desempenho.</p>
              <Link href="/" prefetch={false}
                className="mt-4 inline-flex min-h-12 items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover motion-safe:transition-colors">
                Ver desafio diário
              </Link>
            </section>
          ) : (
            <div className="mt-4 grid gap-4 sm:mt-5 sm:grid-cols-2">
                <div className={panel}>
                  <StatsSection id="difficulty-stats" title="Desempenho por dificuldade">
                    <ul className="space-y-2 pt-2" role="list">
                      {difficultyOptions.map(({ value, label }) => {
                        const { total, correct } = summary.byDifficulty[value];
                        return (
                          <li key={value} className="grid grid-cols-[3.5rem_minmax(0,1fr)_5ch] items-center gap-x-2.5 text-sm sm:gap-x-3">
                            <p className="leading-4 font-medium">
                              {label}
                              {total > 0 && <span className="block text-[0.6875rem] leading-3.5 font-normal text-muted-foreground">{correct} de {total}</span>}
                            </p>
                            {total > 0 ? (
                              <>
                                <progress aria-hidden="true" max={total} value={correct}
                                  className={bar + " " + difficultyColor[value]} />
                                <p className="text-right font-semibold whitespace-nowrap">{percentage.format(correct / total)}</p>
                              </>
                            ) : <p className="col-span-2 text-xs text-muted-foreground">Sem respostas</p>}
                          </li>
                        );
                      })}
                    </ul>
                  </StatsSection>
                </div>

                <div className={panel}>
                  <StatsSection id="review-stats" title="Assuntos para revisar">
                    {review.length ? (
                      <ul className="divide-y divide-border/75" role="list">
                        {review.map(({ key, label, correct, total }) => (
                          <li key={key} className="flex items-center gap-3 py-1">
                            <BookOpen className="size-[1.125rem] shrink-0 text-primary" aria-hidden="true" />
                            <div className="min-w-0">
                              <p className="text-sm leading-4 font-semibold wrap-anywhere">{label}</p>
                              <p className="text-xs leading-4 text-muted-foreground"><RateDetails correct={correct} total={total} compact /></p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="text-sm text-muted-foreground">
                      {hasReviewSample ? "Nenhum assunto atende ao critério de revisão." : "Ainda não há respostas suficientes por assunto."}
                    </p>}
                    <p className="mt-1 text-xs leading-snug text-muted-foreground">
                      Pelo menos {reviewCriteria.minimumAnswers} respostas e menos de {reviewCriteria.accuracyPercent}% de acertos.
                    </p>
                  </StatsSection>
                </div>

                <div className={panel}>
                  <StatsSection id="subject-stats" title="Assuntos praticados">
                    {summary.bySubject.length ? (
                      <dl className="divide-y divide-border/75">
                        {summary.bySubject.map(({ key, label, correct, total }) => (
                          <StatRow key={key} label={label}><RateDetails correct={correct} total={total} compact /></StatRow>
                        ))}
                      </dl>
                    ) : <p className="text-sm text-muted-foreground">Nenhuma resposta com assunto registrado.</p>}
                    {summary.withoutSubject > 0 && <p className="mt-2 text-sm text-muted-foreground">
                      Respostas sem assunto registrado: {summary.withoutSubject}.
                    </p>}
                  </StatsSection>
                </div>

                <section aria-labelledby="time-stats" className={panel}>
                    <h2 id="time-stats" className={metricLabel}>Tempo médio de resolução</h2>
                    <p className="mt-1.5 font-display text-3xl leading-none font-bold wrap-anywhere sm:text-4xl">
                      {recorded ? <span>{formatDuration(time.total.totalMs / recorded)}</span> : durationPlaceholder}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {recorded === 1 ? "1 questão cronometrada" : recorded + " questões cronometradas"}
                    </p>
                    <dl aria-label="Tempo médio por dificuldade e total registrado" className="mt-3 divide-y divide-border/75 border-t [&>div]:py-1">
                      {difficultyOptions.map(({ value, label }) => {
                        const { count, totalMs } = time.byDifficulty[value];
                        return (
                          <StatRow key={value} label={label}>{count ? formatDuration(totalMs / count) : durationPlaceholder}</StatRow>
                        );
                      })}
                      <StatRow label="Total">{recorded ? formatDuration(time.total.totalMs) : durationPlaceholder}</StatRow>
                    </dl>
                    {!recorded && <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                      <p>Nenhuma questão corrigida com tempo registrado.</p>
                      <p>Inicie o cronômetro antes de confirmar a resposta.</p>
                    </div>}
                </section>
            </div>
          )}

          {summary.byDate.length > 0 && (
              <div className={panel + " mt-4 sm:mt-5"}>
                <StatsSection id="participation-history" title="Histórico">
                  {scrollableHistory && <p id="history-scroll-hint" className="mb-2 text-sm text-muted-foreground">
                    Role a tabela para consultar dias anteriores.
                  </p>}
                  <div className={"overflow-auto border-y border-border" + (scrollableHistory ? " max-h-[26rem]" : "")}
                    tabIndex={scrollableHistory ? 0 : undefined}
                    role={scrollableHistory ? "region" : undefined}
                    aria-label={scrollableHistory ? "Tabela de atividade com rolagem" : undefined}
                    aria-describedby={scrollableHistory ? "history-scroll-hint" : undefined}>
                    <table aria-labelledby="participation-history" className="w-full text-left text-sm">
                      <thead className="sticky top-0 bg-panel text-sm text-muted-foreground">
                        <tr>
                          <th scope="col" className="w-[44%] px-2.5 py-2 font-medium sm:w-1/2 sm:px-6">Data</th>
                          <th scope="col" className="px-1.5 py-2 font-medium sm:px-3">Resultado</th>
                          <th scope="col" className="px-2.5 py-2 text-right font-medium sm:px-6">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/75 border-t">
                        {summary.byDate.map(({ date: day, correct, total, completed, imported }) => (
                          <tr key={day}>
                            <th scope="row" className="px-2.5 py-2.5 font-normal sm:px-6"><time dateTime={day}>{dateFormat.format(new Date(day))}</time></th>
                            <td className="px-1.5 py-2.5 sm:px-3">
                              {total > 0 && <div className="font-semibold"><RateDetails correct={correct} total={total} /></div>}
                              {imported && <span className="text-xs text-muted-foreground">
                                {imported} {imported === 1 ? "importada" : "importadas"}
                              </span>}
                            </td>
                            <td className={"px-2.5 py-2.5 text-right font-medium sm:px-6 " + (completed ? "text-success" : "text-muted-foreground")}>
                              {completed ? "Concluído" : total ? "Parcial" : "Importado"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </StatsSection>
              </div>
          )}
        </>
      )}
      {showStats && <p className="mt-6 text-xs leading-5 text-muted-foreground">
        {account.profile ? "Progresso vinculado à sua conta." : "Progresso armazenado neste navegador."}
      </p>}
    </div>
  );
}
