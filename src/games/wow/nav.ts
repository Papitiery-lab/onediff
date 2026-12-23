import { OPEN } from "@/core/site/features";
import type { GameNav } from "@/components/common/game-tabs";

/** WoW (Retail) tabs. Labels are keys of the "Nav" messages. Home, My profile, Meta (PvE and PvP), Learn (PvE and PvP), Competition: same words and order as the other games (14/12). */
export const WOW_NAV: GameNav = {
  game: "World of Warcraft",
  short: "WoW",
  colorClass: "text-game-wow-text",
  tabs: [
    { label: "home", href: "/wow", exact: true, icon: "home" },
    {
      label: "myProfile",
      href: "/wow/personnage",
      icon: "me",
      also: ["/wow/guilde"],
      // A character found by search, from a top build or from the e-sport is someone else's sheet: it stays under the page it came from, never "Me".
      except: ["/wow/personnage"],
      links: [
        { href: "/wow/personnage", label: "wowMe", desc: "wowMeDesc" },
        { href: "/wow/guilde", label: "wowGuilds", desc: "wowGuildsDesc" },
      ],
    },
    {
      label: "meta",
      href: "/wow/mythique-plus",
      icon: "meta",
      also: ["/wow/pvp", "/wow/classe"],
      links: [
        { href: "/wow/mythique-plus", label: "wowMetaPve", desc: "wowMetaPveDesc", group: "wowGroupPve" },
        { href: "/wow/mythique-plus/builds", label: "wowTop", desc: "wowTopDesc", group: "wowGroupPve" },
        { href: "/wow/mythique-plus/tier-list", label: "wowTier", desc: "wowTierDesc", group: "wowGroupPve" },
        { href: "/wow/routes", label: "wowRoutes", desc: "wowRoutesDesc", group: "wowGroupPve" },
        { href: "/wow/pvp", label: "wowMetaPvp", desc: "wowMetaPvpDesc", group: "wowGroupPvp", soon: !OPEN.blizzard },
        { href: "/wow/pvp/specs", label: "wowTopPvp", desc: "wowTopPvpDesc", group: "wowGroupPvp", soon: !OPEN.blizzard },
        { href: "/wow/pvp/tier-list", label: "wowPvpTier", desc: "wowPvpTierDesc", group: "wowGroupPvp", soon: !OPEN.blizzard },
        { href: "/wow/conseils/pvp", label: "wowPvpAdvice", desc: "wowPvpAdviceDesc", group: "wowGroupPvp" },
      ],
    },
    {
      label: "learn",
      href: "/wow/guides",
      icon: "learn",
      links: [
        { href: "/wow/guides", label: "wowPve", desc: "wowPveDesc" },
        { href: "/wow/guides/builds", label: "wowBuilds", desc: "wowBuildsDesc", soon: !OPEN.warcraftlogs },
        { href: "/wow/guides/butin", label: "wowLoot", desc: "wowLootDesc", soon: !OPEN.blizzard },
        { href: "/wow/talents", label: "wowTalents", desc: "wowTalentsDesc" },
        { href: "/wow/conseils", label: "wowAdvice", desc: "wowAdviceDesc" },
        { href: "/wow/guides/pvp", label: "wowPvp", desc: "wowPvpDesc", soon: !OPEN.blizzard },
      ],
    },
    { label: "competition", href: "/wow/esport", icon: "competition" },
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
      label: "myProfile",
      href: "/wow/forever/personnage",
      icon: "me",
      also: ["/wow/forever/eu", "/wow/forever/us", "/wow/forever/kr", "/wow/forever/tw", "/wow/forever/guilde"],
      // Another player's sheet or guild stays where it was found, never "Me".
      except: ["/wow/forever/eu", "/wow/forever/us", "/wow/forever/kr", "/wow/forever/tw"],
      links: [
        { href: "/wow/forever/personnage", label: "wowMe", desc: "wowMeDesc" },
        { href: "/wow/forever/guilde", label: "wowGuilds", desc: "wowGuildsDesc" },
      ],
    },
    {
      label: "meta",
      href: "/wow/forever/meta",
      icon: "meta",
      soon: !OPEN.wowForever,
      links: [
        { href: "/wow/forever/meta", label: "wowMetaPve", desc: "wowForeverMetaDesc", soon: !OPEN.wowForever },
        { href: "/wow/forever/meta/tier-list", label: "wowRaidTier", desc: "wowRaidTierDesc", soon: !OPEN.wowForever },
        { href: "/wow/forever/meta/raid", label: "wowRaidRank", desc: "wowRaidRankDesc", soon: !OPEN.wowForever },
        { href: "/wow/forever/meta/pvp", label: "wowMetaPvp", desc: "wowForeverMetaDesc", soon: !OPEN.wowForever },
      ],
    },
    {
      label: "learn",
      href: "/wow/forever/guides",
      icon: "learn",
      links: [
        { href: "/wow/forever/guides", label: "wowPve", desc: "wowForeverGuidesDesc" },
        { href: "/wow/forever/conseils", label: "wowAdvice", desc: "wowAdviceDesc" },
        { href: "/wow/forever/guides/niveau", label: "wowLeveling", desc: "wowLevelingDesc" },
        { href: "/wow/forever/guides/boss", label: "wowBoss", desc: "wowBossDesc" },
        { href: "/wow/forever/guides/pvp", label: "wowPvp", desc: "wowForeverGuidesDesc" },
      ],
    },
    {
      // The auction house is a tool, not a lesson (Martin, 23/12). One entry only: the tab leads straight to it.
      label: "tools",
      since: "2026-12-23",
      href: "/wow/forever/hotel-des-ventes",
      icon: "tools",
      links: [{ href: "/wow/forever/hotel-des-ventes", label: "wowAh", desc: "wowAhDesc" }],
    },
  ],
};
