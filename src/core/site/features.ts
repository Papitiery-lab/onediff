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
  /** Warcraft Logs key: WoW builds of the best players. Open as soon as the server has the key (WCL_CLIENT_ID + WCL_CLIENT_SECRET). Server side only. */
  get warcraftlogs(): boolean {
    return Boolean(process.env.WCL_CLIENT_ID && process.env.WCL_CLIENT_SECRET);
  },
  /** Blizzard key: WoW loot and PvP (ladder, PvP tier list, PvP guides). */
  blizzard: true,
  /** Data readable for WoW Forever (Blizzard does not publish it yet): Forever meta and guides. */
  wowForever: true,
  /**
   * Warcraft Logs parses of WoW Forever raids (Forever raid rankings and raid tier list). Closed on 26/12 while every query came back empty (Warcraft Logs filled
   * only the default partition); reopened the same day once the query reads all partitions and Onyxia showed real parses.
   */
  wowForeverRaidParses: true,
} as const;

/**
 * Games put on pause (Martin, 22/12): hidden from menus, home, search, sitemap and videos, and their addresses show a clean
 * "paused" page. Nothing is deleted: code, data and linked accounts stay. To bring a game back, remove its id from this list
 * (and put its entry back in the sitemap through `PAUSED_PATHS` being empty for it, which follows automatically).
 * See the project memory note "jeux-en-pause" for what each game still needs (APIs, game logs) and how to reopen it.
 */
export const PAUSED_GAMES = ["hots", "sc2", "tft", "dow4"] as const;
export type PausedGame = (typeof PAUSED_GAMES)[number];
/**
 * Switch to cut the whole Dofus PvP section at once (e.g. if Ankama asks): set it to true and every /dofus address shows the clean
 * "paused" page. Builds and fights stay saved on the players' accounts. Nothing else to touch.
 */
export const DOFUS_OFF = false;
export const isPausedGame = (id: string): boolean => (PAUSED_GAMES as readonly string[]).includes(id) || (DOFUS_OFF && id === "dofus");

/** The paused game an address belongs to (with or without the /en prefix), or null. */
export function pausedGameAt(path: string): PausedGame | null {
  const segs = path.split("/").filter(Boolean);
  const first = segs[0] === "en" ? segs[1] : segs[0];
  return first && isPausedGame(first) ? (first as PausedGame) : null;
}

/**
 * The Dofus PvP section (Martin, 26/12): shown in the rail and on the home page (28/12; a visitor who opens it gets the sign-in page), but kept out of the search, the sitemap and search engines while
 * this is false, so it is reachable by its address only (/dofus). Set it to true once Ankama has answered and Martin gives the go.
 */
export const DOFUS_LISTED = false;

/**
 * Ankama's pictures in the Dofus section: icons of the spells, summons, the Poutch, heads of the classes (src/games/dofus/ankama-art.ts), credited to
 * Ankama Games on every Dofus page (Martin, 29/12/2026). false takes them all off, 1DIFF's own drawings take their place.
 */
export const DOFUS_ANKAMA_ART: boolean = true;

/**
 * The summons and traps drawn by 1DIFF (src/games/dofus/components/creature-art.tsx), on the Poutch and the Kolizeum. OFF for now (Martin, 30/12/2026):
 * Ankama's pictures take their place. Turn it on if Ankama refuses its pictures: the board then shows our drawings, and nothing else changes.
 */
export const DOFUS_OWN_DRAWINGS: boolean = false;

/**
 * Ankama's full pictures of the characters, from Ankama's own image server, credited under the character. Off: on 27/12/2026 that
 * server refused to show them on another site (403 as soon as the request comes from one), and we do not work around it.
 * Turn it on once Ankama has agreed; false removes every one of them and leaves the character 1DIFF drew.
 */
export const DOFUS_ANKAMA_CHARACTERS: boolean = false;

/**
 * The real Dofus characters, standing and animated (rest, blow, hit), rendered from the game's own files and shown with the credit
 * "property of Ankama Games" (Martin, 30/12: put them online, and go back to our own drawings if Ankama says no). The pictures are NOT in the
 * public repository: they are served from `NEXT_PUBLIC_DOFUS_FIGURES_URL` (default: https://media.onediff.app/dofus-personnages, a Cloudflare R2 bucket).
 * One file missing, or this set to false, and the character 1DIFF drew takes its place. Extracting them is against Ankama's terms (13.2): the day
 * Ankama asks for them to go, set this to false and delete the files.
 */
export const DOFUS_REAL_FIGURES: boolean = true;

/**
 * The gallery of Dofus builds, put away on 30/12 (Martin): none of its builds was good enough. Its page sends to La Forge, and nobody can publish there.
 * The builds of the players stay in the database, and each player can still withdraw theirs from "Mes builds". `true` brings it all back.
 */
export const DOFUS_GALLERY: boolean = false;
