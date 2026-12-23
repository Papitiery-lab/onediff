"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * "PvE | PvP" switch at the top of a pair of pages (Martin, 23/12: the two were too far apart). It only shows on the two
 * pages of the pair and keeps the query (class, spec) when going across.
 */
export function PvePvpToggle({ pve, pvp }: { pve: string; pvp: string }) {
  const t = useTranslations("Nav");
  // usePathname gives the path without the locale prefix with next-intl's navigation, the raw one with next/navigation.
  const raw = usePathname().replace(/^\/en(?=\/)/, "");
  const q = useSearchParams().toString();
  if (raw !== pve && raw !== pvp) return null;
  const seg = (href: string, label: string) => {
    const on = raw === href;
    return (
      <Link
        href={q ? `${href}?${q}` : href}
        aria-current={on ? "page" : undefined}
        className={cn("inline-flex h-10 min-w-20 items-center justify-center rounded-md px-4 text-sm transition-colors", on ? "bg-info/15 font-semibold text-info-text shadow-[inset_0_-2px_0_var(--info)]" : "text-muted-foreground hover:text-foreground")}
      >
        {label}
      </Link>
    );
  };
  return (
    <div role="group" aria-label="PvE / PvP" className="mb-5 flex w-fit rounded-lg border border-border bg-card p-0.5">
      {seg(pve, t("wowPveShort"))}
      {seg(pvp, t("wowPvpShort"))}
    </div>
  );
}
