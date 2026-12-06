import { cacheLife } from "next/cache";
import { getGameSummary } from "./client";
import { getUnits } from "@/games/aoe4/data/counters";
import { digestGame, type GameDigest } from "@/games/aoe4/analysis/game-digest";

/**
 * What a games list shows of one finished game (units, titles, opening, rating), cached for days
 * in the shared cache. A summary weighs about 130 KB and a list shows 20 games: keeping only the
 * digest (about 1 KB) spares reading 2.6 MB on every visit, and aoe4world is asked nothing more
 * (the summary itself stays cached as before for the game page).
 * Throws instead of caching a weaker result when the summary or the unit data can't be read.
 */
export async function getGameDigest(profileId: number, gameId: number): Promise<GameDigest | null> {
  "use cache: remote";
  cacheLife("days");
  const [summary, units] = await Promise.all([getGameSummary(profileId, gameId), getUnits()]);
  return digestGame(summary, profileId, units);
}

/**
 * The digest of a list row, or null after `waitMs` (the summary may be slow or rate-limited).
 * The read keeps running and fills the cache, so the next visit shows it.
 */
export function digestOrNull(profileId: number, gameId: number, waitMs = 3500): Promise<GameDigest | null> {
  return Promise.race([
    getGameDigest(profileId, gameId).catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs)),
  ]);
}
