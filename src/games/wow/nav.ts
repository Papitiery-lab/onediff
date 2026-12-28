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
        { href: "/wow/guides/builds", label: "wowRaidBuilds", desc: "wowBuildsDesc", group: "wowGroupPve" },
        { href: "/wow/mythique-plus/tier-list", label: "wowTier", desc: "wowTierDesc", group: "wowGroupPve" },
        { href: "/wow/routes", label: "wowRoutes", desc: "wowRoutesDesc", group: "wowGroupPve" },
        { href: "/wow/pvp", label: "wowMetaPvp", desc: "wowMetaPvpDesc", group: "wowGroupPvp", soon: !OPEN.blizzard },
        { href: "/wow/pvp/specs", label: "wowTopPvp", desc: "wowTopPvpDesc", group: "wowGroupPvp", soon: !OPEN.blizzard },
        { href: "/wow/pvp/tier-list", label: "wowPvpTier", desc: "wowPvpTierDesc", group: "wowGroupPvp", soon: !OPEN.blizzard },
      ],
    },
    {
      label: "learn",
      href: "/wow/guides",
      icon: "learn",
      links: [
        { href: "/wow/guides", label: "wowGuidesPve", desc: "wowPveDesc" },
        { href: "/wow/guides/butin", label: "wowLoot", desc: "wowLootDesc", soon: !OPEN.blizzard },
        { href: "/wow/talents", label: "wowTalents", desc: "wowTalentsDesc" },
        { href: "/wow/conseils", label: "wowAdvice", desc: "wowAdviceDesc" },
        { href: "/wow/guides/pvp", label: "wowGuidesPvp", desc: "wowPvpDesc", soon: !OPEN.blizzard },
        { href: "/wow/conseils/pvp", label: "wowPvpAdvice", desc: "wowPvpAdviceDesc" },
        { href: "/wow/videos", label: "wowVideos", desc: "wowVideosDesc" },
        { href: "/wow/patchs", label: "wowPatchs", desc: "wowPatchsDesc", since: "2026-12-27" },
        { href: "/wow/quelle-classe", label: "wowSpecMatch", desc: "wowSpecMatchDesc", since: "2026-12-28" },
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
      // "Armory" takes the place of "My profile" (Martin, 23/12): Blizzard gives no list of a player's Forever characters, so the page is
      // a search with the favourites on top. A character or guild found by search is read from the armory.
      label: "wowArmory",
      since: "2026-12-23",
      href: "/wow/forever/personnage",
      icon: "me",
      also: ["/wow/forever/guilde", "/wow/forever/eu", "/wow/forever/us", "/wow/forever/kr", "/wow/forever/tw"],
    },
    // Meta is the numbers only (raid tier list and rankings): the tab is gone while Warcraft Logs has no Forever parses. Creators' tips live in Learn.
    ...(OPEN.wowForeverRaidParses
      ? [
          {
            label: "meta",
            href: "/wow/forever/meta",
            icon: "meta" as const,
            soon: !OPEN.wowForever,
            links: [
              { href: "/wow/forever/meta/tier-list", label: "wowRaidTier", desc: "wowRaidTierDesc", soon: !OPEN.wowForever },
              { href: "/wow/forever/meta/raid", label: "wowRaidRank", desc: "wowRaidRankDesc", soon: !OPEN.wowForever },
            ],
          },
        ]
      : []),
    {
      label: "learn",
      href: "/wow/forever/guides",
      icon: "learn",
      links: [
        { href: "/wow/forever/guides", label: "wowGuidesBoth", desc: "wowGuidesBothDesc", match: ["/wow/forever/guides/pvp"] },
        { href: "/wow/forever/guides/niveau", label: "wowLeveling", desc: "wowLevelingDesc" },
        { href: "/wow/forever/guides/boss", label: "wowBoss", desc: "wowBossDesc" },
        { href: "/wow/forever/guides/donjons", label: "wowDungeons", desc: "wowDungeonsDesc", since: "2026-12-26" },
        { href: "/wow/forever/guides/equipement", label: "wowGear", desc: "wowGearDesc", since: "2026-12-24" },
        { href: "/wow/forever/guides/or-metiers", label: "wowEconomy", desc: "wowEconomyDesc", since: "2026-12-26" },
        { href: "/wow/forever/conseils", label: "wowAdvice", desc: "wowAdviceDesc" },
        { href: "/wow/forever/patchs", label: "wowPatchs", desc: "wowPatchsDesc", since: "2026-12-27" },
        { href: "/wow/forever/quelle-classe", label: "wowSpecMatch", desc: "wowSpecMatchDesc", since: "2026-12-28" },
      ],
    },
    {
      // The auction house is a tool, not a lesson (Martin, 23/12); the tab opens the cards page.
      label: "tools",
      since: "2026-12-23",
      // One tool only: the tab opens it directly (the Tools page with its single card is still there, for the day there are more).
      href: "/wow/forever/hotel-des-ventes",
      also: ["/wow/forever/outils"],
      icon: "tools",
    },
  ],
};
