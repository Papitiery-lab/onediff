import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const TABS = [
  { key: "parties", label: "tabGames", path: "" },
  { key: "statistiques", label: "tabStats", path: "/statistiques" },
  { key: "comparer", label: "tabCompare", path: "/comparer" },
] as const;

/** Tabs of a player profile. `query` keeps the extra accounts (avec=…) from tab to tab. */
export function PlayerTabs({ id, current, query = "" }: { id: number; current: (typeof TABS)[number]["key"]; query?: string }) {
  const tr = useTranslations("Aoe4Player");
  return (
    <nav aria-label={tr("tabsLabel")} className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4">
      {TABS.map((t) => {
        const active = t.key === current;
        return (
          <Link
            key={t.key}
            href={`/aoe4/joueurs/${id}${t.path}${query}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-11 shrink-0 items-center gap-2 border-b-[3px] px-3 text-sm whitespace-nowrap transition-colors",
              active ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {active && <span aria-hidden className="size-1.5 bg-brand" />}
            {tr(t.label)}
          </Link>
        );
      })}
    </nav>
  );
}
