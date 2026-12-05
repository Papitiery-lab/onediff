import { GameTabs, type GameNav } from "@/components/common/game-tabs";

/** LoL: the tabs that have pages so far (Méta and E-sport come later). */
export const LOL_NAV: GameNav = {
  game: "League of Legends",
  short: "LoL",
  colorClass: "text-game-lol-text",
  tabs: [
    { label: "Accueil", href: "/lol", exact: true },
    {
      label: "Guides",
      href: "/lol/champions",
      links: [
        { href: "/lol/champions", label: "Champions" },
        { href: "/lol/objets", label: "Objets" },
        { href: "/lol/runes", label: "Runes" },
      ],
    },
    { label: "Moi", href: "/lol/joueurs" },
  ],
};

export function LolSubnav() {
  return <GameTabs nav={LOL_NAV} />;
}
