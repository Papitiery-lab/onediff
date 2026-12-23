"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

/**
 * Long lists (audit 22/12): the first `initial` items, then a button that adds `step` more in place, so the page keeps
 * its scroll position. The count under the button is the visible feedback.
 */
export function ShowMore({ items, initial = 10, step = 10, className, kind = "games" }: { items: ReactNode[]; initial?: number; step?: number; className?: string; /** What the list holds, for the counter under the button. */ kind?: "games" | "items" }) {
  const t = useTranslations("Aoe4Preview");
  const [shown, setShown] = useState(initial);
  const visible = items.slice(0, shown);
  return (
    <>
      <div className={className}>{visible}</div>
      {items.length > shown && (
        <div className="flex flex-col items-center gap-1 pt-3">
          <button
            type="button"
            onClick={() => setShown((n) => n + step)}
            className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-semibold hover:border-info"
          >
            {t("showMore")}
          </button>
          <p aria-live="polite" className="text-xs text-muted-foreground tabular-nums">{t(kind === "games" ? "shownOf" : "shownOfItems", { shown: visible.length, total: items.length })}</p>
        </div>
      )}
    </>
  );
}
