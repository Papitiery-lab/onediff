"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { SOON_GAMES } from "@/games/soon/catalog";
import { GameTile } from "./game-tile";

export const RAIL = [
  { id: "aoe4", href: "/aoe4", short: "IV", name: "Age of Empires IV", color: "bg-game-aoe4 text-[#120904]" },
  { id: "lol", href: "/lol", short: "LoL", name: "League of Legends", color: "bg-game-lol text-white" },
  { id: "sc2", href: "/sc2", short: "SC2", name: "StarCraft II", color: "bg-game-sc2 text-white" },
  { id: "pokemon-champions", href: "/pokemon-champions", short: "PKM", name: "Pokémon Champions", color: "bg-game-pkm text-white" },
  { id: "tft", href: "/tft", short: "TFT", name: "Teamfight Tactics", color: "bg-game-tft text-white" },
  { id: "hots", href: "/hots", short: "HotS", name: "Heroes of the Storm", color: "bg-game-hots text-white" },
  { id: "wow", href: "/wow", short: "WoW", name: "World of Warcraft", color: "bg-game-wow text-white" },
  { id: "wow-forever", href: "/wow/forever", short: "WoW∞", name: "WoW Forever", color: "bg-game-wow text-white" },
];

/** WoW and WoW Forever share a path prefix: /wow/forever belongs to Forever only. */
export const inGame = (path: string, href: string) => (href === "/wow" ? (path === "/wow" || path.startsWith("/wow/")) && !path.startsWith("/wow/forever") : path === href || path.startsWith(`${href}/`));

/** The games, in a rail on the left of wide screens: you enter 1DIFF through a game. */
export function GameRail() {
  const path = usePathname();
  const t = useTranslations("Nav");
  // The home page has only the search and the games.
  if (path === "/") return null;
  return (
    <nav aria-label={t("games")} className="fixed top-24 left-4 z-20 hidden flex-col items-center gap-3 xl:flex">
      {RAIL.map((g) => {
        const active = inGame(path, g.href);
        return (
          <Link
            key={g.href}
            href={g.href}
            title={g.name}
            aria-label={g.name}
            aria-current={active ? "page" : undefined}
            className={cn("rounded-xl transition-[opacity,translate]", active ? "" : "opacity-85 hover:-translate-y-0.5 hover:opacity-100")}
          >
            <GameTile game={g.id} active={active} />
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
            className={cn("rounded-xl transition-opacity", active ? "" : "opacity-80 hover:opacity-100")}
          >
            <GameTile game={g.id} active={active} soon={!active} />
          </Link>
        );
      })}
    </nav>
  );
}
