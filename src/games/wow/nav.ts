import type { GameNav } from "@/components/common/game-tabs";

/** WoW (Retail) tabs. Labels are keys of the "Nav" messages. Videos are added by the videos thread. */
export const WOW_NAV: GameNav = {
  game: "World of Warcraft",
  short: "WoW",
  colorClass: "text-game-wow-text",
  tabs: [
    { label: "home", href: "/wow", exact: true, icon: "home" },
    { label: "meta", href: "/wow/mythique-plus", icon: "meta" },
    { label: "guides", href: "/wow/guides", icon: "guides" },
    { label: "esport", href: "/wow/esport", icon: "esport" },
    { label: "me", href: "/wow/personnage", icon: "me", also: ["/wow/personnage/"] },
  ],
};
