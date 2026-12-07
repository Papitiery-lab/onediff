import type { GameNav } from "@/components/common/game-tabs";

/** TFT tabs. Labels and descriptions are keys of the "Nav" messages. Méta and Moi wait for the Riot key. */
export const TFT_NAV: GameNav = {
  game: "Teamfight Tactics",
  short: "TFT",
  colorClass: "text-game-tft-text",
  tabs: [
    { label: "home", href: "/tft", exact: true, icon: "home" },
    { label: "meta", href: "/tft/meta", icon: "meta" },
    {
      label: "guides",
      href: "/tft/champions",
      icon: "guides",
      links: [
        { href: "/tft/champions", label: "champions", desc: "tftChampionsDesc" },
        { href: "/tft/traits", label: "traits", desc: "tftTraitsDesc" },
        { href: "/tft/objets", label: "items", desc: "tftItemsDesc" },
        { href: "/tft/augments", label: "augments", desc: "tftAugmentsDesc" },
      ],
    },
    { label: "esport", href: "/tft/esport", icon: "esport" },
    { label: "videos", href: "/tft/videos", icon: "videos" },
    { label: "me", href: "/tft/joueurs", icon: "me" },
  ],
};
