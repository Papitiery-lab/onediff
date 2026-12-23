import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TierLetter = "S" | "A" | "B" | "C" | "D";

const LETTER: Record<TierLetter, string> = {
  S: "bg-brand text-on-brand",
  A: "bg-mustard text-on-brand",
  B: "bg-teal text-on-brand",
  C: "bg-secondary text-foreground",
  D: "bg-muted text-muted-foreground",
};

/**
 * One tier of a tier list (lot D): the letter in a 78 px square, the threshold above it, then the entries as cards
 * (3 columns on a desktop, 2 at 768 px, 1 on a phone). Only the S block is highlighted (gold outline + offset shadow).
 */
export function TierBlock({ tier, label, count, children, empty }: { tier: TierLetter; label: string; count?: ReactNode; children?: ReactNode; empty?: string }) {
  return (
    <section aria-label={`${tier} · ${label}`} className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:flex-row sm:p-4", tier === "S" ? "border-mustard shadow-[4px_4px_0_var(--mustard)] mr-1 mb-1" : "border-border")}>
      <div className="flex shrink-0 items-center gap-3 sm:w-28 sm:flex-col sm:justify-start">
        <span className={cn("grid size-[78px] place-items-center rounded-xl font-mono text-4xl font-bold", LETTER[tier])}>{tier}</span>
        <span className="min-w-0 text-xs leading-tight text-muted-foreground sm:text-center">
          {label}
          {count !== undefined && <span className="block font-mono tabular-nums">{count}</span>}
        </span>
      </div>
      {children ? <ul className="grid flex-1 content-start gap-2 md:grid-cols-2 lg:grid-cols-3">{children}</ul> : <p className="self-center text-sm text-muted-foreground">{empty}</p>}
    </section>
  );
}

/** A card of a tier block: icon or flag, name (a link), a sub-line, and the figure in mono on the right. `me` rings it in info blue (the signed-in player's own pick). */
export function TierCard({ icon, name, sub, figure, me, title, className }: { icon?: ReactNode; name: ReactNode; sub?: ReactNode; figure: string; me?: boolean; title?: string; className?: string }) {
  return (
    <li title={title} className={cn("flex min-h-14 items-center gap-3 rounded-xl border border-border bg-background/50 px-3 py-2", me && "border-info ring-2 ring-info/60", className)}>
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{name}</span>
        {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
      </span>
      <span className="shrink-0 font-mono text-base font-bold whitespace-nowrap tabular-nums">{figure}</span>
    </li>
  );
}
