"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const RAIL = [
  { href: "/aoe4", short: "IV", name: "Age of Empires IV", color: "bg-game-aoe4 text-[#120904]" },
  { href: "/lol", short: "LoL", name: "League of Legends", color: "bg-game-lol text-white" },
];
const SOON = [
  { short: "TFT", name: "Teamfight Tactics" },
  { short: "WoW", name: "World of Warcraft" },
  { short: "CS2", name: "Counter-Strike 2" },
  { short: "VAL", name: "Valorant" },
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
              active ? "shadow-[0_0_18px_rgb(255_143_31/0.45)] ring-2 ring-brand" : "opacity-70 hover:opacity-100",
            )}
          >
            {g.short}
          </Link>
        );
      })}
      <span className="my-1 h-px w-6 bg-border" aria-hidden />
      {SOON.map((g) => (
        <span
          key={g.short}
          title={t("soon", { game: g.name })}
          className="grid size-11 place-items-center rounded-xl border border-dashed border-border font-sans text-[10px] text-muted-foreground"
        >
          {g.short}
        </span>
      ))}
    </nav>
  );
}
