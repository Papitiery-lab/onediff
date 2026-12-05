import { useTranslations } from "next-intl";
import { GameTabs, type GameNav } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";

/** AoE IV: five tabs, each with its pages. */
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
    {
      label: "guides",
      href: "/aoe4/builds",
      links: [
        { href: "/aoe4/builds", label: "builds" },
        { href: "/aoe4/encyclopedie", label: "encyclopedia" },
        { href: "/aoe4/outils", label: "tools" },
        { href: "/aoe4/videos", label: "videos" },
      ],
    },
    { label: "esport", href: "/aoe4/esport" },
    {
      label: "me",
      href: "/aoe4/progression",
      also: ["/aoe4/joueurs", "/aoe4/historique", "/aoe4/recherche"],
      links: [
        { href: "/aoe4/partie-en-cours", label: "liveGame" },
        { href: "/aoe4/moi/parties", label: "myGames" },
        { href: "/aoe4/moi/statistiques", label: "statistics" },
        { href: "/aoe4/progression", label: "progress" },
        { href: "/aoe4/comptes", label: "myAccounts" },
      ],
    },
  ],
};

export function Aoe4Subnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(AOE4_NAV, t)} />;
}
