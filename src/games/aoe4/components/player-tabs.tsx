import { Link } from "@/i18n/navigation";
import { GitCompareArrows } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollRow } from "@/components/common/scroll-row";
import { useTranslations } from "next-intl";

/**
 * Same sections, same order as the "Mon profil" menu (Martin, 14/12: "la seule différence devrait être qu'on peut
 * cumuler les comptes"). Live game and rank history reuse the shared pages under the profile's own path.
 */
const VIEWS = [
  { key: "profil", label: "tabProfile", href: (id: number) => `/aoe4/joueurs/${id}`, keep: true },
  { key: "progression", label: "tabProgress", href: (id: number) => `/aoe4/joueurs/${id}/progression`, keep: true },
  { key: "badges", label: "tabBadges", href: (id: number) => `/aoe4/joueurs/${id}/badges`, keep: false },
  { key: "parties", label: "tabGames", href: (id: number) => `/aoe4/joueurs/${id}/parties`, keep: true },
  { key: "en-cours", label: "liveGame", href: (id: number) => `/aoe4/joueurs/${id}/partie-en-cours`, keep: false },
  { key: "statistiques", label: "tabStats", href: (id: number) => `/aoe4/joueurs/${id}/statistiques`, keep: true },
  { key: "tournois", label: "tabTournaments", href: (id: number) => `/aoe4/joueurs/${id}/tournois`, keep: false },
  { key: "historique", label: "tabHistory", href: (id: number) => `/aoe4/joueurs/${id}/historique`, keep: false },
] as const;

export type PlayerView = (typeof VIEWS)[number]["key"];

/**
 * Page controls of someone's profile, at the top of each of its pages, then "Comparer" as a button.
 * `query` keeps the extra accounts (avec=…) from view to view.
 */
export function PlayerTabs({
  id,
  current,
  query = "",
  own = false,
}: {
  id: number;
  /** On the player's own profile the "Mon profil" menu already holds these sections: no second switch (Martin, 06/12). */
  own?: boolean;
  current: PlayerView | "comparer";
  query?: string;
}) {
  const tr = useTranslations("Aoe4Player");
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!own && (
        // ScrollRow: on phones the current section is scrolled into view.
        <ScrollRow aria-label={tr("tabsLabel")} className="flex max-w-full overflow-x-auto rounded-lg border border-border bg-card p-0.5 [scrollbar-width:none]">
          {VIEWS.map((v) => {
            const active = v.key === current;
            return (
              <Link
                key={v.key}
                href={`${v.href(id)}${v.keep ? query : ""}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-md px-3 text-sm transition-colors sm:h-8",
                  active ? "bg-info/15 font-medium text-foreground shadow-[inset_0_-2px_0_var(--info)]" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tr(v.label)}
              </Link>
            );
          })}
        </ScrollRow>
      )}
      <Link
        href={`/aoe4/joueurs/${id}/comparer`}
        aria-current={current === "comparer" ? "page" : undefined}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors",
          current === "comparer" ? "border-info bg-info/10" : "border-border hover:border-info",
        )}
      >
        <GitCompareArrows className="size-4" aria-hidden /> {tr("tabCompare")}
      </Link>
    </div>
  );
}
