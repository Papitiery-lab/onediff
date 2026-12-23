import type { GameNav } from "@/components/common/game-tabs";

/** StarCraft II tabs. Labels and descriptions are keys of the "Nav" messages. */
export const SC2_NAV: GameNav = {
  game: "StarCraft II",
  short: "SC2",
  colorClass: "text-game-sc2-text",
  tabs: [
    { label: "home", href: "/sc2", exact: true, icon: "home" },
    { label: "myProfile", href: "/sc2/moi", icon: "me" },
    {
      label: "meta",
      href: "/sc2/meta",
      icon: "meta",
      links: [{ href: "/sc2/meta", label: "sc2Meta", as: "tierList", desc: "sc2MetaDesc" }],
    },
    {
      label: "learn",
      href: "/sc2/encyclopedie",
      icon: "learn",
      links: [
        { href: "/sc2/encyclopedie", label: "encyclopedia", desc: "sc2EncyclopediaDesc" },
        { href: "/sc2/regarder", label: "watch", desc: "sc2WatchDesc" },
        { href: "/sc2/videos", label: "videos", desc: "videosDesc" },
      ],
    },
    {
      label: "competition",
      href: "/sc2/classements",
      icon: "competition",
      links: [
        { href: "/sc2/classements", label: "leaderboards", desc: "sc2LeaderboardsDesc" },
        { href: "/sc2/esport", label: "tournaments", desc: "tournamentsDesc" },
        { href: "/pronostics?jeu=sc2", label: "predictions", desc: "predictionsDesc" },
      ],
    },
  ],
};
