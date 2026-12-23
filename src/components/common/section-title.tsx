import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The one h2 of the inner pages (lot D): a 22 × 6 px bar in the three logo colours, the title at 22 px, then a small
 * precision on the same line ("ranked 1v1, 200 games and more").
 */
export function SectionTitle({ id, children, hint, className }: { id?: string; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[22px] leading-tight font-bold tracking-tight", className)}>
      <span aria-hidden className="section-bar self-center" />
      <span>{children}</span>
      {hint && <span className="text-sm font-normal tracking-normal text-muted-foreground">{hint}</span>}
    </h2>
  );
}
