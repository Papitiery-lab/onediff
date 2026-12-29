"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** A long list in whole on a computer, twenty lines at a time on a phone. Nothing leaves the page: what waits is only hidden. */
export function PhoneList({ items, step = 20, className }: { items: { id: number; node: ReactNode }[]; step?: number; className?: string }) {
  const t = useTranslations("Aoe4Preview");
  const [shown, setShown] = useState(step);
  return (
    <div>
      <ul className={className}>{items.map((x, i) => <li key={x.id} className={cn("min-w-0", i >= shown && "max-sm:hidden")}>{x.node}</li>)}</ul>
      {items.length > shown && (
        <div className="flex flex-col items-center gap-1 pt-3 sm:hidden">
          <button type="button" onClick={() => setShown(shown + step)} className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-semibold hover:border-info">{t("showMore")}</button>
          <p aria-live="polite" className="text-xs text-muted-foreground tabular-nums">{t("shownOfItems", { shown, total: items.length })}</p>
        </div>
      )}
    </div>
  );
}
