"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Players by rating, as bars. Touch or hover a bar to read it: the line above the chart says how many
 * players are in that 50-point step and what share of the ladder is above it (the native tooltip did not
 * show on phones, and was slow on a computer). Labels are worded by the page, in the visitor's language.
 */
export function LadderDistribution({ bars, aria, hint }: { bars: { count: number; label: string }[]; aria: string; hint: string }) {
  const [active, setActive] = useState<number | null>(null);
  const peak = Math.max(...bars.map((b) => b.count), 1);
  return (
    <div className="space-y-2">
      <p className="min-h-5 text-sm font-medium tabular-nums" aria-live="polite">
        {active === null ? <span className="font-normal text-muted-foreground">{hint}</span> : bars[active].label}
      </p>
      <div role="group" aria-label={aria} className="flex h-36 items-end gap-px" onPointerLeave={() => setActive(null)}>
        {bars.map((b, i) => (
          <button
            key={i}
            type="button"
            aria-label={b.label}
            onPointerEnter={() => setActive(i)}
            onClick={() => setActive(i)}
            onFocus={() => setActive(i)}
            className="group flex h-full min-w-0 flex-1 items-end focus-visible:outline-none"
          >
            <span className={cn("block w-full rounded-t-[2px] transition-colors", active === i ? "bg-brand" : "bg-info/60 group-hover:bg-brand/80")} style={{ height: `${Math.max(2, (b.count / peak) * 100)}%` }} />
          </button>
        ))}
      </div>
    </div>
  );
}
