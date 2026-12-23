import { cacheLife } from "next/cache";
import { getDb } from "@/core/db";
import { AOE4WORLD_HEADERS } from "@/games/aoe4/aoe4world/user-agent";
import { customGames, type CustomGame, type RelicHistory } from "./custom-games";
import { listCustomGames, saveCustomGames } from "./store";

const URL = "https://aoe-api.worldsedgelink.com/community/leaderboard/getRecentMatchHistory?title=age4&profile_ids=";
/** The block is a bonus under the history: it never holds the page long. */
const TIMEOUT_MS = 4000;

/** One read per player every few minutes. A failure is kept too (empty, a few minutes): a silent service must not be asked again on every visit. */
async function recentCustomGames(profileId: number): Promise<CustomGame[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${URL}${encodeURIComponent(`[${profileId}]`)}`, {
      headers: { "User-Agent": AOE4WORLD_HEADERS["User-Agent"], Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return [];
    return customGames((await res.json()) as RelicHistory);
  } catch {
    return [];
  }
}

/**
 * A player's custom games, newest first: the ones the service lists now, saved, plus the ones saved on earlier visits.
 * Empty when the service and the database are both silent: the caller shows nothing.
 */
export async function getCustomGames(profileId: number): Promise<CustomGame[]> {
  const fresh = await recentCustomGames(profileId).catch(() => [] as CustomGame[]);
  try {
    const db = await getDb();
    if (!db) return fresh;
    if (fresh.length) await saveCustomGames(db, fresh);
    return await listCustomGames(db, profileId);
  } catch {
    return fresh;
  }
}
