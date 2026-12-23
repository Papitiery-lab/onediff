import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FoldedBlock } from "./folded-block";
import { cn } from "@/lib/utils";

/** A flat block of the statistics tab. */
export function StatBlock({ title, hint, children, className, fold }: { title: string; hint?: string; children: ReactNode; className?: string; /** Folded by default on phones (audit 22/12): a secondary block. */ fold?: boolean }) {
  if (fold) return <FoldedBlock title={title} hint={hint} className={className}>{children}</FoldedBlock>;
  return (
    <section className={cn("flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5", className)}>
      <div>
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {hint && <p className="mt-1 text-[13px] text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Win rate drawn as 10 pixel segments: lit in green (or red under 50 %) up to the rate. */
export function WinSegments({ rate }: { rate: number }) {
  const lit = Math.round(rate / 10);
  const tone = rate >= 50 ? "bg-success" : "bg-danger";
  return (
    <div aria-hidden className="flex gap-0.5">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={cn("h-2.5 flex-1", i < lit ? tone : "bg-muted")} />
      ))}
    </div>
  );
}

/** One line of a tally: name, win rate, segments, then games and wins. */
export function WinRow({ name, rate, games, wins }: { name: ReactNode; rate: number; games: number; wins: number }) {
  const t = useTranslations("Aoe4Stats");
  const en = useLocale() === "en";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">{name}</span>
        <span className="score shrink-0 whitespace-nowrap tabular-nums">{en ? `${rate}%` : `${rate} %`}</span>
      </div>
      <WinSegments rate={rate} />
      <span className="text-xs text-muted-foreground">
        {t("games", { count: games })} · {t("winsCount", { count: wins })}
      </span>
    </div>
  );
}

/** A title earned in a game (MVP, Porté…), as a small pixel tag: mustard for MVP, teal when good, coral when not. */
export function TitleTag({ label, good, id, help }: { label: string; good: boolean; id?: string; help?: string }) {
  const tone = id === "mvp" || label === "MVP" ? "bg-mustard" : good ? "bg-teal" : "bg-danger";
  return (
    <span className="group/title relative inline-flex">
      <span className={cn("inline-flex h-[22px] items-center rounded-md px-2 text-xs font-bold whitespace-nowrap", tone === "bg-danger" ? "text-white dark:text-[#2b160c]" : tone === "bg-teal" ? "text-[#2b160c]" : "text-[#2b160c]", tone, help && "cursor-help")}>{label}</span>
      {help && (
        <span
          role="tooltip"
          className="pointer-events-none invisible absolute top-full left-0 z-[var(--z-popover)] mt-1 w-60 max-w-[80vw] max-sm:hidden max-sm:group-hover/title:block rounded-lg border border-foreground/20 bg-popover p-2 text-xs font-normal whitespace-normal text-popover-foreground opacity-0 shadow-lg transition-opacity group-hover/title:visible group-hover/title:opacity-100"
        >
          {help}
        </span>
      )}
    </span>
  );
}
