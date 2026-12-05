import { GameTabs, type GameNav } from "@/components/common/game-tabs";

/** AoE IV: five tabs, each with its pages. */
export const AOE4_NAV: GameNav = {
  game: "Age of Empires IV",
  short: "AoE IV",
  colorClass: "text-game-aoe4-text",
  tabs: [
    { label: "Accueil", href: "/aoe4", exact: true },
    {
      label: "Méta",
      href: "/aoe4/civilisations",
      links: [
        { href: "/aoe4/civilisations", label: "Tier list" },
        { href: "/aoe4/outils/matchups", label: "Matchups" },
        { href: "/aoe4/classements", label: "Classements" },
        { href: "/aoe4/outils/meilleures-parties", label: "Meilleures parties" },
      ],
    },
    {
      label: "Guides",
      href: "/aoe4/builds",
      links: [
        { href: "/aoe4/builds", label: "Builds" },
        { href: "/aoe4/encyclopedie", label: "Encyclopédie" },
        { href: "/aoe4/outils", label: "Outils" },
      ],
    },
    { label: "E-sport", href: "/aoe4/esport" },
    {
      label: "Moi",
      href: "/aoe4/progression",
      also: ["/aoe4/joueurs", "/aoe4/historique", "/aoe4/recherche"],
      links: [
        { href: "/aoe4/partie-en-cours", label: "Partie en cours" },
        { href: "/aoe4/moi/parties", label: "Mes parties" },
        { href: "/aoe4/moi/statistiques", label: "Statistiques" },
        { href: "/aoe4/progression", label: "Progression" },
        { href: "/aoe4/comptes", label: "Mes comptes" },
      ],
    },
  ],
};

export function Aoe4Subnav() {
  return <GameTabs nav={AOE4_NAV} />;
}
