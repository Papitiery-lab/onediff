import { Link } from "@/i18n/navigation";
import { GitCompareArrows, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const VIEWS = [
  { key: "profil", label: "tabProfile", path: "" },
  { key: "parties", label: "tabGames", path: "/parties" },
  { key: "statistiques", label: "tabStats", path: "/statistiques" },
  { key: "progression", label: "tabProgress", path: "/progression" },
] as const;

/**
 * Page controls of a player profile (Martin, 08/12): Profile, Games, Statistics and Progress at the top of
 * every page of someone's profile, then "Comparer" and "Partie en cours" as buttons.
 * `query` keeps the extra accounts (avec=…) from view to view.
 */
export function PlayerTabs({
  id,
  current,
  query = "",
  own = false,
}: {
  id: number;
  /** On the player's own profile the "Moi" menu already switches games and statistics: no second switch (Martin, 06/12). */
  own?: boolean;
  current: (typeof VIEWS)[number]["key"] | "comparer";
  query?: string;
}) {
  const tr = useTranslations("Aoe4Player");
  const button =
    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!own && (
        <nav
          aria-label={tr("tabsLabel")}
          className="flex max-w-full overflow-x-auto rounded-lg border border-border bg-card p-0.5"
        >
          {VIEWS.map((v) => {
            const active = v.key === current;
            return (
              <Link
                key={v.key}
                href={`/aoe4/joueurs/${id}${v.path}${query}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-md px-3 text-sm transition-colors sm:h-8",
                  active
                    ? "bg-info/15 font-medium text-foreground shadow-[inset_0_-2px_0_var(--info)]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tr(v.label)}
              </Link>
            );
          })}
        </nav>
      )}
      <Link
        href={`/aoe4/joueurs/${id}/comparer`}
        aria-current={current === "comparer" ? "page" : undefined}
        className={cn(
          button,
          current === "comparer"
            ? "border-info bg-info/10"
            : "border-border hover:border-info",
        )}
      >
        <GitCompareArrows className="size-4" aria-hidden /> {tr("tabCompare")}
      </Link>
      <Link
        href={`/aoe4/partie-en-cours?ids=${id}`}
        className={cn(button, "border-border hover:border-info")}
      >
        <Radio className="size-4 text-danger" aria-hidden /> {tr("liveGame")}
      </Link>
    </div>
  );
}
