"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The two views of « Mon bilan » (this week, the last games). Both are in the page: the tab only shows one, so the choice
 * costs no request and the hidden view is still there for a reader or a search in the page.
 */
export function PlanTabs({ label, tabs, initial = 0 }: { label: string; tabs: { label: string; pane: ReactNode }[]; initial?: number }) {
  const [at, setAt] = useState(initial);
  return (
    <div className="space-y-3">
      <div role="tablist" aria-label={label} className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/30 p-1">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            id={`plan-tab-${i}`}
            aria-selected={at === i}
            aria-controls={`plan-pane-${i}`}
            onClick={() => setAt(i)}
            className={cn("min-h-11 rounded-md px-1 text-xs font-semibold sm:text-sm transition-colors", at === i ? "bg-card text-foreground shadow-[inset_0_-2px_0_var(--brand)]" : "text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.label} role="tabpanel" id={`plan-pane-${i}`} aria-labelledby={`plan-tab-${i}`} hidden={at !== i} className="space-y-3">
          {t.pane}
        </div>
      ))}
    </div>
  );
}
