/**
 * One switch per key or data source that is not available yet (Martin, 08/12).
 * While a switch is `false`, the pages that depend on it show the "Bientôt" page and their menu entries are greyed out.
 * The code of those pages is kept: set the switch to `true` when the key arrives, nothing else to change.
 */
export const OPEN = {
  /** Riot API key in production: LoL player search and profiles, TFT meta and players. */
  riot: false,
  /** Warcraft Logs key: WoW builds of the best players. */
  warcraftlogs: false,
  /** Blizzard key: WoW loot and PvP (ladder, PvP tier list, PvP guides). */
  blizzard: false,
  /** Data readable for WoW Forever (Blizzard does not publish it yet): Forever meta and guides. */
  wowForever: false,
} as const;
