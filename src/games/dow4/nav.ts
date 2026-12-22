import type { GameNav } from "@/components/common/game-tabs";

/** Dawn of War IV tabs. Labels and descriptions are keys of the "Nav" messages. */
export const DOW4_NAV: GameNav = {
  game: "Dawn of War IV",
  short: "DoW IV",
  colorClass: "text-game-dow4-text",
  tabs: [
    { label: "home", href: "/dow4", exact: true, icon: "home" },
    { label: "meta", href: "/dow4/tier-lists", icon: "meta", links: [{ href: "/dow4/tier-lists", label: "tierList", desc: "dow4TierListDesc" }] },
    {
      label: "learn",
      href: "/dow4/encyclopedie",
      icon: "learn",
      links: [
        { href: "/dow4/encyclopedie", label: "encyclopedia", desc: "dow4EncyclopediaDesc" },
        { href: "/dow4/guides", label: "guides", as: "builds", desc: "dow4GuidesDesc" },
        { href: "/dow4/conseils", label: "dow4TipsLabel", desc: "dow4TipsDesc" },
        { href: "/dow4/videos", label: "videos", desc: "videosDesc" },
      ],
    },
  ],
};
