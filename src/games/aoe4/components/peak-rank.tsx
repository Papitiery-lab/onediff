"use client";

import { useId, useState, type ReactNode } from "react";
import { RankBadge } from "./rank-badge";

/**
 * Rank card (highest rank reached, or the recorded rank of a past season), shown when the rating is hovered, focused or tapped (as on aoe4world). A button, so
 * it works on a phone where there is no hover; a tap elsewhere or Escape closes it.
 */
export function PeakRank({
  level,
  rankLabel,
  rating,
  title,
  align = "start",
  lines,
  note,
  children,
}: {
  level: string;
  rankLabel: string;
  rating: number;
  title: string;
  align?: "start" | "end";
  /** Extra lines under the points (world rank, record, date of the last game…). */
  lines?: string[];
  /** Small footnote (for example "your best rank across all seasons"). */
  note?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="inline-flex cursor-help items-center rounded-md text-left underline decoration-dotted decoration-muted-foreground/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
      >
        {children}
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className={`absolute top-full z-30 mt-2 flex w-max max-w-[14rem] items-center gap-2.5 rounded-lg border border-border bg-popover p-2.5 text-xs shadow-lg ${align === "end" ? "right-0" : "left-0"}`}
        >
          <RankBadge level={level} size={40} label={false} />
          <span className="leading-tight">
            <span className="block text-xs text-muted-foreground">{title}</span>
            <span className="block text-sm font-semibold">{rankLabel}</span>
            <span className="block font-mono tabular-nums text-muted-foreground">{rating}</span>
            {lines?.map((l) => (
              <span key={l} className="block text-xs text-muted-foreground">{l}</span>
            ))}
            {note && <span className="mt-1 block text-xs font-medium text-brand">{note}</span>}
          </span>
        </span>
      )}
    </span>
  );
}
