"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumn, CalendarDays, Flame, Pi, UserRound } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { useOfficialStudyDate, useStudentProgress } from "@/features/daily-challenge/components/use-student-progress";
import { summarizeProgress } from "@/features/daily-challenge/student-progress";
import { AppChrome } from "./app-chrome";
import { AppearanceSettings } from "./appearance-settings";

const destinations = [
  { href: "/", label: "Desafio diário", Icon: CalendarDays },
  { href: "/estatisticas", label: "Estatísticas", Icon: ChartNoAxesColumn },
  { href: "/conta", label: "Conta", Icon: UserRound },
];

const rowClass =
  "flex min-h-11 items-center gap-2 rounded-md px-2.5 text-sm md:whitespace-nowrap";

function Brand() {
  return (
    <Link href="/" prefetch={false} aria-label="RoadMath, página inicial"
      className="flex min-h-11 shrink-0 items-center gap-2 rounded-md text-foreground md:justify-self-start">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md border-[1.5px] border-current">
        <Pi size={16} strokeWidth={2.25} />
      </span>
      <span className="font-display text-lg leading-none font-bold tracking-[-0.01em]">
        RoadMath
      </span>
    </Link>
  );
}

function NavigationLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return (
    <>
      <span className={pending ? "underline underline-offset-4" : undefined}>{label}</span>
      <span className="sr-only" role="status">{pending ? `Carregando ${label}…` : ""}</span>
    </>
  );
}

function Navigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navegação principal">
      <ul className="space-y-1 md:flex md:items-center md:gap-1 md:space-y-0">
        {destinations.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              aria-current={pathname === href ? "page" : undefined}
              title={label}
              className={rowClass + " text-muted-foreground hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground max-md:hover:bg-surface max-md:aria-[current=page]:bg-accent max-md:aria-[current=page]:text-accent-foreground md:relative md:aria-[current=page]:after:absolute md:aria-[current=page]:after:inset-x-2.5 md:aria-[current=page]:after:-bottom-[calc(0.625rem+1px)] md:aria-[current=page]:after:h-0.5 md:aria-[current=page]:after:bg-primary"}
            >
              <Icon size={18} className="shrink-0 md:hidden" aria-hidden="true" />
              <NavigationLabel label={label} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function CurrentStreak() {
  const date = useOfficialStudyDate();
  const { ready, answers, account } = useStudentProgress();
  const scope = account.profile ? "account" : "local";
  const days = useMemo(() => date && ready ? summarizeProgress(answers.values(), date, scope).streak.current : 0, [answers, date, ready, scope]);
  if (!days) return null;
  return (
    <Link href="/estatisticas" prefetch={false} aria-label={`Sequência atual de ${days} ${days === 1 ? "dia" : "dias"}. Ver estatísticas`}
      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md text-sm font-semibold text-primary tabular-nums hover:bg-surface">
      <Flame size={17} aria-hidden="true" />
      {days}
    </Link>
  );
}

function SiteFooter() {
  return (
    <footer className="flex flex-col items-center border-t px-5 py-2 text-center text-sm text-muted-foreground sm:px-8">
      <p>Três questões de matemática por dia, com resoluções comentadas.</p>
      <Link href="/privacidade" prefetch={false}
        className="inline-flex min-h-6 items-center rounded-sm px-2 underline-offset-4 hover:text-foreground hover:underline">
        Privacidade
      </Link>
    </footer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AppChrome
      brand={<Brand />}
      navigation={<Navigation />}
      controls={<CurrentStreak />}
      settings={<AppearanceSettings />}
      footer={<SiteFooter />}
    >
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl grow px-5 pt-8 pb-14 sm:px-8 sm:pt-12 has-[[data-daily-workspace]]:max-w-none has-[[data-study-page]]:max-w-[76rem] has-[[data-section-band]]:max-w-none! has-[[data-section-band]]:pt-0!"
      >
        {children}
      </main>
    </AppChrome>
  );
}
