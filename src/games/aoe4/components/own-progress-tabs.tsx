import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getTranslations } from "next-intl/server";

/**
 * "Progression" of the signed-in player holds three inner tabs (audit 23/12: Mon profil 7 → 5 entries):
 * the review, the badges and the rank history. The three addresses stay as they were.
 */
const VIEWS = [
  { key: "progression", label: "tabProgress", href: "/aoe4/progression" },
  { key: "badges", label: "tabBadges", href: "/aoe4/moi/badges" },
  { key: "historique", label: "tabHistory", href: "/aoe4/historique" },
] as const;

export async function OwnProgressTabs({ current }: { current: (typeof VIEWS)[number]["key"] }) {
  const t = await getTranslations("Aoe4Player");
  return (
    <div role="tablist" aria-label={t("tabProgress")} className="flex w-fit max-w-full overflow-x-auto rounded-lg border border-border bg-card p-0.5 [scrollbar-width:none]">
      {VIEWS.map((v) => {
        const on = v.key === current;
        return (
          <Link
            key={v.key}
            href={v.href}
            role="tab"
            aria-selected={on}
            aria-current={on ? "page" : undefined}
            className={cn(
              "inline-flex h-10 shrink-0 items-center rounded-md px-3 text-sm transition-colors sm:h-8",
              on ? "bg-info/15 font-medium text-foreground shadow-[inset_0_-2px_0_var(--info)]" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(v.label)}
          </Link>
        );
      })}
    </div>
  );
}
