import { useTranslations } from "next-intl";
import { GameTabs, type GameNav } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";

/** AoE IV: six tabs, each with its pages. */
/** Labels are keys of the "Nav" messages. */
export const AOE4_NAV: GameNav = {
  game: "Age of Empires IV",
  short: "AoE IV",
  colorClass: "text-game-aoe4-text",
  tabs: [
    { label: "home", href: "/aoe4", exact: true },
    {
      label: "meta",
      href: "/aoe4/civilisations",
      links: [
        { href: "/aoe4/civilisations", label: "tierList" },
        { href: "/aoe4/outils/matchups", label: "matchups" },
        { href: "/aoe4/classements", label: "leaderboards" },
        { href: "/aoe4/outils/meilleures-parties", label: "bestGames" },
      ],
    },
    // Guides opens the build list straight away (feedback from a tester, 05/12).
    { label: "guides", href: "/aoe4/builds" },
    {
      label: "tools",
      href: "/aoe4/outils",
      links: [
        { href: "/aoe4/outils", label: "allTools" },
        { href: "/aoe4/encyclopedie", label: "encyclopedia" },
        { href: "/aoe4/outils/arbre", label: "techTree" },
        { href: "/aoe4/outils/compositions", label: "teams" },
        { href: "/aoe4/outils/simulateur", label: "simulator" },
        { href: "/aoe4/outils/production", label: "production" },
        { href: "/aoe4/outils/cartes", label: "maps" },
        { href: "/aoe4/videos", label: "videos" },
      ],
    },
    { label: "esport", href: "/aoe4/esport" },
    {
      label: "me",
      // /aoe4/moi opens the live game when one of the player's accounts is in a game, else the profile (Martin, 06/12).
      href: "/aoe4/moi",
      // One sub-level only (mockup 05/12). My profile first, live game next to My games (Martin, 06/12).
      also: ["/aoe4/joueurs", "/aoe4/historique", "/aoe4/recherche"],
      links: [
        { href: "/aoe4/progression", label: "progress" },
        { href: "/aoe4/moi/parties", label: "myGames" },
        { href: "/aoe4/partie-en-cours", label: "liveGame" },
        { href: "/aoe4/moi/statistiques", label: "statistics" },
        { href: "/aoe4/comptes", label: "myAccounts" },
      ],
    },
  ],
};

export function Aoe4Subnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(AOE4_NAV, t)} />;
}
