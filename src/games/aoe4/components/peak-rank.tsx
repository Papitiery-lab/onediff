"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { RankBadge } from "./rank-badge";

/**
 * Rank card (highest rank reached, or the best rank of a past season), shown when the rating is hovered,
 * focused or tapped (as on aoe4world). A button, so it works on a phone where there is no hover; a tap
 * elsewhere, Escape or a scroll closes it. The card is placed on the screen (fixed), so a scrolling list
 * (past seasons) does not cut it.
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
  /** Lines under the points (end of season, world rank, record, last game…). */
  lines?: string[];
  /** Footnote in the brand colour (e.g. "your best season"). */
  note?: string;
  children: ReactNode;
}) {
  const [at, setAt] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  const id = useId();
  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setAt(align === "end" ? { top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) } : { top: r.bottom + 8, left: Math.max(8, Math.min(r.left, window.innerWidth - 232)) });
  };
  const hide = () => setAt(null);
  useEffect(() => {
    if (!at) return;
    // Close once the rating has really moved (a scroll of the page or of the list), not on the small
    // scroll events a tap or focus can fire.
    const moved = () => {
      const r = ref.current?.getBoundingClientRect();
      if (!r || Math.abs(r.bottom + 8 - at.top) > 16) hide();
    };
    window.addEventListener("scroll", moved, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", moved, { capture: true });
      window.removeEventListener("resize", hide);
    };
  }, [at]);
  return (
    // Hover with a mouse only: on a touch screen the tap opens it and a tap elsewhere closes it.
    <span className="inline-flex" onPointerEnter={(e) => e.pointerType === "mouse" && show()} onPointerLeave={(e) => e.pointerType === "mouse" && hide()}>
      <button
        ref={ref}
        type="button"
        aria-describedby={at ? id : undefined}
        aria-expanded={!!at}
        // A tap fires mouseenter then click: the click opens (never toggles), a tap elsewhere closes.
        onClick={show}
        onBlur={hide}
        onKeyDown={(e) => e.key === "Escape" && hide()}
        className="-my-2.5 inline-flex cursor-help items-center rounded-md py-2.5 text-left underline decoration-dotted decoration-muted-foreground/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
      >
        {children}
      </button>
      {at && (
        <span
          id={id}
          role="tooltip"
          style={{ top: at.top, left: at.left, right: at.right }}
          className="fixed z-50 flex w-max max-w-[14rem] items-center gap-2.5 rounded-lg border border-border bg-popover p-2.5 text-xs shadow-lg"
        >
          <RankBadge level={level} size={40} label={false} />
          <span className="leading-tight">
            <span className="block text-xs text-muted-foreground">{title}</span>
            <span className="block text-sm font-semibold">{rankLabel}</span>
            <span className="block font-mono tabular-nums text-muted-foreground">{rating}</span>
            {lines?.map((l) => (
              <span key={l} className="mt-0.5 block text-xs text-muted-foreground">
                {l}
              </span>
            ))}
            {note && <span className="mt-1 block text-xs font-medium text-brand-text">{note}</span>}
          </span>
        </span>
      )}
    </span>
  );
}
