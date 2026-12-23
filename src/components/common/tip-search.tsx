"use client";

import { useId, useState } from "react";
import { Search } from "lucide-react";

/**
 * Word search over the tips of a page (items marked `data-tip` inside `#targetId`). It only hides and shows what is already in the page:
 * nothing is fetched, and without JavaScript every tip is there. While a word is typed, the folded "see more" lists open so their matches show.
 */
export function TipSearch({ targetId, label, placeholder }: { targetId: string; label: string; placeholder: string }) {
  const id = useId();
  const [count, setCount] = useState<number | null>(null);
  const apply = (value: string) => {
    const root = document.getElementById(targetId);
    if (!root) return;
    const q = value.trim().toLowerCase();
    let shown = 0;
    root.querySelectorAll<HTMLElement>("[data-tip]").forEach((el) => {
      const ok = !q || (el.textContent ?? "").toLowerCase().includes(q);
      el.hidden = !ok;
      if (ok) shown++;
    });
    if (q) root.querySelectorAll<HTMLDetailsElement>("details[data-more]").forEach((d) => (d.open = true));
    setCount(q ? shown : null);
  };
  return (
    <div className="relative max-w-sm">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        id={id}
        type="search"
        placeholder={placeholder}
        onChange={(e) => apply(e.target.value)}
        className="h-10 w-full rounded-lg border border-border bg-card pr-12 pl-9 text-sm outline-none focus-visible:border-info"
      />
      {count !== null && (
        <span aria-live="polite" className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground tabular-nums">
          {count}
        </span>
      )}
    </div>
  );
}
