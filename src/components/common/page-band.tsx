import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BandStat = { value: ReactNode; label: string };

/**
 * The band that opens an inner page (lot D): a soft halo in the game's colour, a 54 px tile on the left, the h1,
 * one short sentence, and up to three key figures on the right (under the title on a phone). Long introductions go
 * in a folded block under the tabs, not here (`FoldedIntro`).
 */
export function PageBand({ tone, icon, title, text, stats, actions, children, className }: { tone: "aoe4" | "lol" | "pkm" | "wow" | "forever" | "dofus"; icon?: ReactNode; title: ReactNode; text?: ReactNode; stats?: BandStat[]; actions?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <header data-band={tone} className={cn("page-band relative -mx-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-border px-4 py-5 sm:gap-x-6", className)}>
      {icon && <div className="band-tile grid size-[54px] shrink-0 place-items-center overflow-hidden rounded-xl bg-card">{icon}</div>}
      <div className={cn("min-w-0 flex-1 space-y-1", actions ? "basis-0" : "basis-60")}>
        <h1 className="no-bar text-[26px] leading-tight font-bold tracking-tight sm:text-[34px]">{title}</h1>
        {text && <p className="max-w-prose text-sm text-muted-foreground sm:text-base">{text}</p>}
        {children && <div className="flex flex-wrap gap-2 pt-1">{children}</div>}
      </div>
      {/* Beside the title, on a phone too: what the player comes here to do first. */}
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      {stats && stats.length > 0 && (
        <dl className="grid w-full shrink-0 grid-cols-3 gap-2 sm:w-auto sm:flex">
          {stats.slice(0, 3).map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card/70 px-3 py-2 text-center sm:min-w-24">
              <dd className="font-mono text-lg font-bold whitespace-nowrap tabular-nums">{s.value}</dd>
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

/** A long introduction folded under a one-line "Read ▾" (the whole text stays in the page). */
export function FoldedIntro({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group rounded-xl border border-dashed border-border px-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
        <span>{label}</span>
        <span className="font-semibold text-info-text group-open:hidden">▾</span>
        <span className="hidden font-semibold text-info-text group-open:inline">▴</span>
      </summary>
      <div className="space-y-2 pb-3 text-sm leading-relaxed">{children}</div>
    </details>
  );
}
