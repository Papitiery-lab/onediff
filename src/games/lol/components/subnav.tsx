import { GameTabs, type GameNav } from "@/components/common/game-tabs";

/** LoL: the tabs that have pages so far. */
export const LOL_NAV: GameNav = {
  game: "League of Legends",
  short: "LoL",
  colorClass: "text-game-lol-text",
  tabs: [
    { label: "Accueil", href: "/lol", exact: true },
    {
      label: "Méta",
      href: "/lol/tier-list",
      links: [
        { href: "/lol/tier-list", label: "Tier list" },
        { href: "/lol/patchs", label: "Patchs" },
      ],
    },
    {
      label: "Guides",
      href: "/lol/champions",
      links: [
        { href: "/lol/champions", label: "Champions" },
        { href: "/lol/objets", label: "Objets" },
        { href: "/lol/runes", label: "Runes" },
      ],
    },
    { label: "E-sport", href: "/lol/esport" },
    { label: "Moi", href: "/lol/joueurs" },
  ],
};

export function LolSubnav() {
  return <GameTabs nav={LOL_NAV} />;
}
