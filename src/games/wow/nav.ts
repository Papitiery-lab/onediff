import type { GameNav } from "@/components/common/game-tabs";

/** WoW (Retail) tabs. Labels are keys of the "Nav" messages. Home, Meta (PvE and PvP), Guides (PvE and PvP), Esport, Me. */
export const WOW_NAV: GameNav = {
  game: "World of Warcraft",
  short: "WoW",
  colorClass: "text-game-wow-text",
  tabs: [
    { label: "home", href: "/wow", exact: true, icon: "home" },
    {
      label: "meta",
      href: "/wow/mythique-plus",
      icon: "meta",
      also: ["/wow/pvp"],
      links: [
        { href: "/wow/mythique-plus", label: "wowMetaPve", desc: "wowMetaPveDesc" },
        { href: "/wow/mythique-plus/tier-list", label: "wowTier", desc: "wowTierDesc" },
        { href: "/wow/pvp", label: "wowMetaPvp", desc: "wowMetaPvpDesc" },
        { href: "/wow/pvp/tier-list", label: "wowPvpTier", desc: "wowPvpTierDesc" },
        { href: "/wow/routes", label: "wowRoutes", desc: "wowRoutesDesc" },
      ],
    },
    {
      label: "guides",
      href: "/wow/guides",
      icon: "guides",
      links: [
        { href: "/wow/guides", label: "wowPve", desc: "wowPveDesc" },
        { href: "/wow/guides/builds", label: "wowBuilds", desc: "wowBuildsDesc" },
        { href: "/wow/guides/butin", label: "wowLoot", desc: "wowLootDesc" },
        { href: "/wow/talents", label: "wowTalents", desc: "wowTalentsDesc" },
        { href: "/wow/guides/pvp", label: "wowPvp", desc: "wowPvpDesc" },
      ],
    },
    { label: "esport", href: "/wow/esport", icon: "esport" },
    {
      label: "me",
      href: "/wow/personnage",
      icon: "me",
      also: ["/wow/personnage/", "/wow/guilde"],
      links: [
        { href: "/wow/personnage", label: "wowMe", desc: "wowMeDesc" },
        { href: "/wow/guilde", label: "wowGuilds", desc: "wowGuildsDesc" },
      ],
    },
  ],
};

/** WoW Forever: its own game and menu, same shape. Parts without data yet say so. */
export const WOW_FOREVER_NAV: GameNav = {
  game: "WoW Forever",
  short: "Forever",
  colorClass: "text-game-wow-text",
  tabs: [
    { label: "home", href: "/wow/forever", exact: true, icon: "home" },
    {
      label: "meta",
      href: "/wow/forever/meta",
      icon: "meta",
      links: [
        { href: "/wow/forever/meta", label: "wowMetaPve", desc: "wowForeverSoonDesc" },
        { href: "/wow/forever/meta/pvp", label: "wowMetaPvp", desc: "wowForeverSoonDesc" },
      ],
    },
    {
      label: "guides",
      href: "/wow/forever/guides",
      icon: "guides",
      links: [
        { href: "/wow/forever/guides", label: "wowPve", desc: "wowForeverGuidesDesc" },
        { href: "/wow/forever/guides/quetes", label: "wowForeverQuests", desc: "wowForeverQuestsDesc" },
        { href: "/wow/forever/guides/metiers", label: "wowForeverProfs", desc: "wowForeverProfsDesc" },
        { href: "/wow/forever/guides/pvp", label: "wowPvp", desc: "wowForeverSoonDesc" },
      ],
    },
    { label: "me", href: "/wow/forever/personnage", icon: "me", also: ["/wow/forever/eu", "/wow/forever/us", "/wow/forever/kr", "/wow/forever/tw"] },
  ],
};
