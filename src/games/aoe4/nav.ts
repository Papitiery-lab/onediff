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
        // Same sections and order as someone else's profile (Martin, 14/12; see player-tabs.tsx).
        { href: "/aoe4/moi/profil", mineRest: "", label: "profileOverview", desc: "profileOverviewDesc" },
        // Progression holds Badges and Rank history as inner tabs (audit 23/12): the addresses stay, the menu stays short.
        { href: "/aoe4/progression", mineRest: "/progression", mineAlso: ["/badges", "/historique"], label: "overview", desc: "overviewDesc", match: ["/aoe4/moi/badges", "/aoe4/historique"] },
        { href: "/aoe4/moi/parties", mineRest: "/parties", label: "myGames", desc: "myGamesDesc" },
        { href: "/aoe4/partie-en-cours", label: "liveGame", desc: "liveGameDesc" },
        { href: "/aoe4/moi/statistiques", mineRest: "/statistiques", label: "statistics", desc: "statisticsDesc" },
        // Martin 23/12: his 1DIFF tournaments as a section of the profile, after Statistics.
        { href: "/aoe4/moi/tournois", mineRest: "/tournois", since: "2026-12-23", label: "myTournaments", desc: "myTournamentsDesc" },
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
        { href: "/aoe4/timings", label: "timings", desc: "timingsDesc" },
        { href: "/aoe4/ladder", label: "ladder", desc: "ladderDesc" },
        { href: "/aoe4/outils/compositions", label: "teams", desc: "teamsDesc" },
      ],
    },
    {
      label: "learn",
      // The tab opens its landing page (Martin, 23/12), like Tools; patch notes come right after.
      href: "/aoe4/apprendre",
      icon: "learn",
      links: [
        { href: "/aoe4/apprendre", since: "2026-12-23", label: "learnAll", desc: "learnAllDesc" },
        { href: "/aoe4/patchs", label: "patches", desc: "patchesDesc" },
        // The advice library is what the paths by level point into: it lights this line, not the encyclopedia.
        { href: "/aoe4/parcours", label: "paths", desc: "pathsDesc", match: ["/aoe4/encyclopedie/conseils"] },
        { href: "/aoe4/videos", label: "videos", desc: "videosDesc", match: ["/aoe4/regarder"] },
        // The tech tree is read from the encyclopedia (audit 23/12); its address stays.
        { href: "/aoe4/encyclopedie", label: "encyclopedia", desc: "encyclopediaDesc", match: ["/aoe4/outils/arbre"] },
      ],
    },
    {
      // Build orders have their own tab (Martin, 23/12): the list, the editor, and what comes next (favourites, my builds).
      label: "builds",
      since: "2026-12-23",
      href: "/aoe4/builds",
      icon: "builds",
      links: [
        { href: "/aoe4/builds", label: "buildsAll", desc: "buildsDesc" },
        { href: "/aoe4/builds/editeur", since: "2026-12-23", label: "buildEditor", desc: "buildEditorDesc" },
        { href: "/aoe4/builds/favoris", since: "2026-12-23", label: "buildFavorites", desc: "buildFavoritesDesc" },
      ],
    },
    {
      label: "tools",
      // The tab opens the page that lists every tool (Martin, 10/12), on the web and on phones.
      href: "/aoe4/outils",
      icon: "tools",
      // Best games is read from Competition (audit 23/12), though its address sits under /outils.
      except: ["/aoe4/outils/meilleures-parties"],
      links: [
        { href: "/aoe4/outils", label: "allTools", desc: "allToolsDesc" },
        { href: "/aoe4/outils/simulateur", label: "simulator", desc: "simulatorDesc" },
        { href: "/aoe4/outils/production", label: "production", desc: "productionDesc" },
        // Every tool of the Tools page shows on hover (Martin, 22/12).
        { href: "/aoe4/outils/quelle-civ", since: "2026-12-22", label: "civMatch", desc: "civMatchDesc" },
        { href: "/aoe4/outils/quiz", label: "quiz", desc: "quizDesc" },
        { href: "/aoe4/outils/raccourcis", label: "hotkeys", desc: "hotkeysDesc" },
        { href: "/aoe4/outils/draft", label: "draft", desc: "draftDesc" },
        { href: "/aoe4/outils/tournoi", since: "2026-12-23", label: "tournament", desc: "tournamentDesc" },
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
        { href: "/aoe4/outils/meilleures-parties", label: "bestGames", desc: "bestGamesDesc" },
        { href: "/aoe4/esport/tier-list", label: "proTierList", desc: "proTierListDesc" },
        { href: "/pronostics?jeu=aoe4", label: "predictions", desc: "predictionsDesc" },
      ],
    },
  ],
};
