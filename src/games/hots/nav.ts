import type { GameNav } from "@/components/common/game-tabs";

/** Heroes of the Storm tabs. Labels and descriptions are keys of the "Nav" messages. Méta waits for a stats source. */
export const HOTS_NAV: GameNav = {
  game: "Heroes of the Storm",
  short: "HotS",
  colorClass: "text-game-hots-text",
  tabs: [
    { label: "home", href: "/hots", exact: true, icon: "home" },
    {
      label: "learn",
      href: "/hots/heros",
      icon: "learn",
      links: [
        { href: "/hots/heros", label: "hotsHeroes", desc: "hotsHeroesDesc" },
        { href: "/hots/cartes", label: "hotsMaps", desc: "hotsMapsDesc" },
        { href: "/hots/videos", label: "videos", desc: "videosDesc" },
      ],
    },
    { label: "competition", href: "/hots/esport", icon: "competition" },
  ],
};
