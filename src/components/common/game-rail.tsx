"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { SOON_GAMES } from "@/games/soon/catalog";

export const RAIL = [
  { href: "/aoe4", short: "IV", name: "Age of Empires IV", color: "bg-game-aoe4 text-[#120904]" },
  { href: "/lol", short: "LoL", name: "League of Legends", color: "bg-game-lol text-white" },
  { href: "/sc2", short: "SC2", name: "StarCraft II", color: "bg-game-sc2 text-white" },
];

/** The games, in a rail on the left of wide screens: you enter 1DIFF through a game. */
export function GameRail() {
  const path = usePathname();
  const t = useTranslations("Nav");
  // The home page has only the search and the games.
  if (path === "/") return null;
  return (
    <nav aria-label={t("games")} className="fixed top-24 left-4 z-20 hidden flex-col items-center gap-3 xl:flex">
      {RAIL.map((g) => {
        const active = path === g.href || path.startsWith(`${g.href}/`);
        return (
          <Link
            key={g.href}
            href={g.href}
            title={g.name}
            aria-label={g.name}
            aria-current={active ? "page" : undefined}
            className={cn(
              "grid size-11 place-items-center rounded-xl font-sans text-xs font-semibold transition-[box-shadow,opacity]",
              g.color,
              active ? "shadow-[0_0_18px_rgb(255_143_31/0.45)] ring-2 ring-mustard ring-offset-2 ring-offset-background" : "opacity-80 hover:opacity-100",
            )}
          >
            {g.short}
          </Link>
        );
      })}
      <span className="my-1 h-px w-6 bg-border" aria-hidden />
      {/* Coming games keep their own colour, muted: each leads to its home page marked "Bientôt". */}
      {SOON_GAMES.map((g) => {
        const active = path === `/${g.id}` || path.startsWith(`/${g.id}/`);
        return (
          <Link
            key={g.id}
            href={`/${g.id}`}
            title={t("soon", { game: g.name })}
            aria-label={t("soon", { game: g.name })}
            aria-current={active ? "page" : undefined}
            className={cn(
              "grid size-11 place-items-center rounded-xl font-sans text-[10px] font-extrabold text-white/85 transition-opacity",
              active ? "opacity-100 ring-2 ring-mustard ring-offset-2 ring-offset-background" : "opacity-60 hover:opacity-90",
            )}
            style={{ background: g.rail }}
          >
            {g.short}
          </Link>
        );
      })}
    </nav>
  );
}
