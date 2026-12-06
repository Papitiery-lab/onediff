import type { GameNav } from "@/components/common/game-tabs";

/** StarCraft II tabs. Labels and descriptions are keys of the "Nav" messages. */
export const SC2_NAV: GameNav = {
  game: "StarCraft II",
  short: "SC2",
  colorClass: "text-game-sc2-text",
  tabs: [
    { label: "home", href: "/sc2", exact: true, icon: "home" },
    { label: "player", href: "/sc2/joueurs", icon: "me" },
    {
      label: "guides",
      href: "/sc2/encyclopedie",
      icon: "guides",
      links: [{ href: "/sc2/encyclopedie", label: "encyclopedia", desc: "sc2EncyclopediaDesc" }],
    },
    {
      label: "competition",
      href: "/sc2/classements",
      icon: "competition",
      links: [
        { href: "/sc2/classements", label: "leaderboards", desc: "sc2LeaderboardsDesc" },
        { href: "/sc2/esport", label: "tournaments", desc: "tournamentsDesc" },
      ],
    },
  ],
};
