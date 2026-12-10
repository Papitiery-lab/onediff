/**
 * One switch per key or data source that is not available yet (Martin, 08/12).
 * While a switch is `false`, the pages that depend on it show the "Bientôt" page and their menu entries are greyed out.
 * The code of those pages is kept: set the switch to `true` when the key arrives, nothing else to change.
 */
export const OPEN = {
  /** Riot API key (personal key, 10/12): LoL player search and profiles. */
  riot: true,
  /** TFT meta and players: the key works, but the TFT data code is not written yet. */
  tft: false,
  /** TFT player profiles and game analysis (tft-league-v1, tft-match-v1): written 11/12. */
  tftPlayers: true,
  /** Warcraft Logs key: WoW builds of the best players. */
  warcraftlogs: false,
  /** Blizzard key: WoW loot and PvP (ladder, PvP tier list, PvP guides). */
  blizzard: true,
  /** Data readable for WoW Forever (Blizzard does not publish it yet): Forever meta and guides. */
  wowForever: false,
} as const;
