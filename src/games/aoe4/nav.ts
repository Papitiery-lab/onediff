import type { GameNav } from "@/components/common/game-tabs";

/**
 * AoE IV navigation by intention (Martin, 06/12, spec /mnt/project-files/maquette-ecarts/nav-analyse/spec.md):
 * six tabs, each answers one question. The URLs do not change, only how they are grouped.
 * Labels and descriptions are keys of the "Nav" messages. Also used by the header search ("Aller à").
 */
export const AOE4_NAV: GameNav = {
  game: "Age of Empires IV",
  short: "AoE IV",
  colorClass: "text-game-aoe4-text",
  tabs: [
    { label: "home", href: "/aoe4", exact: true, icon: "home" },
    {
      // "Mon profil" (Martin, 06/12): the player's own AoE IV pages; the account menu keeps only what is valid for every game.
      label: "myProfile",
      // /aoe4/moi opens the live game when one of the player's accounts is in a game, else the profile (Martin, 06/12).
      href: "/aoe4/moi",
      icon: "me",
      // Someone else's profile is not "Me": only the player's own accounts light this tab.
      mine: "/aoe4/joueurs/",
      // The game accounts page is reached from the account menu, it still belongs here.
      also: ["/aoe4/comptes"],
      links: [
        { href: "/aoe4/progression", label: "overview", desc: "overviewDesc" },
        { href: "/aoe4/moi/parties", label: "myGames", desc: "myGamesDesc" },
        { href: "/aoe4/partie-en-cours", label: "liveGame", desc: "liveGameDesc" },
        { href: "/aoe4/moi/statistiques", label: "statistics", desc: "statisticsDesc" },
        { href: "/aoe4/historique", label: "eloHistory", desc: "eloHistoryDesc" },
      ],
    },
    {
      label: "meta",
      href: "/aoe4/civilisations",
      icon: "meta",
      links: [
        { href: "/aoe4/civilisations", label: "tierList", desc: "tierListDesc" },
        { href: "/aoe4/outils/matchups", label: "matchups", desc: "matchupsDesc" },
        { href: "/aoe4/outils/cartes", label: "maps", desc: "mapsDesc" },
        { href: "/aoe4/outils/compositions", label: "teams", desc: "teamsDesc" },
      ],
    },
    {
      label: "learn",
      href: "/aoe4/builds",
      icon: "learn",
      links: [
        { href: "/aoe4/builds", label: "builds", desc: "buildsDesc" },
        { href: "/aoe4/encyclopedie", label: "encyclopedia", desc: "encyclopediaDesc" },
        { href: "/aoe4/outils/arbre", label: "techTree", desc: "techTreeDesc" },
        { href: "/aoe4/outils/meilleures-parties", label: "bestGames", desc: "bestGamesDesc" },
        { href: "/aoe4/regarder", label: "watch", desc: "watchDesc" },
        { href: "/aoe4/videos", label: "videos", desc: "videosDesc" },
        { href: "/aoe4/patchs", label: "patches", desc: "patchesDesc" },
      ],
    },
    {
      label: "tools",
      href: "/aoe4/outils/simulateur",
      icon: "tools",
      // The tools page lists every tool.
      also: ["/aoe4/outils"],
      links: [
        { href: "/aoe4/outils/simulateur", label: "simulator", desc: "simulatorDesc" },
        { href: "/aoe4/outils/production", label: "production", desc: "productionDesc" },
        { href: "/aoe4/outils", label: "allTools", desc: "allToolsDesc" },
      ],
    },
    {
      label: "competition",
      href: "/aoe4/classements",
      icon: "competition",
      links: [
        { href: "/aoe4/classements", label: "leaderboards", desc: "leaderboardsDesc" },
        { href: "/aoe4/esport", label: "tournaments", desc: "tournamentsDesc" },
        { href: "/aoe4/esport/joueurs", label: "proPlayers", desc: "proPlayersDesc" },
        { href: "/aoe4/esport/tier-list", label: "proTierList", desc: "proTierListDesc" },
        { href: "/aoe4/esport/pronostics", label: "predictions", desc: "predictionsDesc" },
      ],
    },
  ],
};
