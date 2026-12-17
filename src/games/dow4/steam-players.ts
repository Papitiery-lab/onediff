import { cacheLife } from "next/cache";

/** Steam's app id of Warhammer 40,000: Dawn of War IV. */
export const DOW4_STEAM_APP = 2272360;
/** The launch peak reported by the press (3 December 2026), shown beside the live count. */
export const DOW4_LAUNCH_PEAK = 71000;

const URL = `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${DOW4_STEAM_APP}`;

/**
 * The number of players in the game right now, from Steam's public endpoint (no key needed).
 * Cached for ten minutes; null when Steam does not answer, so the page simply leaves the figure out.
 */
export async function dow4PlayersNow(): Promise<number | null> {
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
  try {
    const res = await fetch(URL, { signal: AbortSignal.timeout(6000), headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const n = ((await res.json()) as { response?: { player_count?: number; result?: number } }).response;
    return n?.result === 1 && typeof n.player_count === "number" ? n.player_count : null;
  } catch {
    return null;
  }
}
