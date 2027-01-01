import { cacheLife } from "next/cache";
import { summaryOrMissing } from "./client";
import { FRESH_MISSING_LIFE, noteGameStart, startedRecently } from "./fresh-games";
import { getUnitCosts, getUnits } from "@/games/aoe4/data/counters";
import { unitCosts } from "@/games/aoe4/analysis/economy";
import { digestGame, type GameDigest } from "@/games/aoe4/analysis/game-digest";

/**
 * What a games list shows of one finished game (units, titles, opening, rating), cached for days
 * in the shared cache. A summary weighs about 130 KB and a list shows 20 games: keeping only the
 * digest (about 1 KB) spares reading 2.6 MB on every visit, and aoe4world is asked nothing more
 * (the summary itself stays cached as before for the game page).
 * Null (cached for hours) when aoe4world has no summary; throws instead of caching a weaker result
 * when the summary or the unit data can't be read.
 */
export async function getGameDigest(profileId: number, gameId: number): Promise<GameDigest | null> {
  "use cache";
  cacheLife("days");
  // The full cost table too: the MVP of a list must be the one the game's analysis names.
  const [summary, units, costs] = await Promise.all([summaryOrMissing(profileId, gameId), getUnits(), getUnitCosts()]);
  // No summary on aoe4world: an empty row, kept for hours like the missing summary itself.
  if (!summary) {
    // A game just played gets its summary a little later: that empty answer is kept two minutes, not hours.
    if (startedRecently(gameId, Date.now())) cacheLife(FRESH_MISSING_LIFE);
    else cacheLife("hours");
    return null;
  }
  return digestGame(summary, profileId, units, unitCosts(costs));
}

/**
 * The digest of a list row, or null after `waitMs` (the summary may be slow or rate-limited).
 * The read keeps running and fills the cache, so the next visit shows it.
 */
export function digestOrNull(profileId: number, game: number | { game_id: number; started_at: string; ongoing?: boolean }, waitMs = 3500): Promise<GameDigest | null> {
  const gameId = typeof game === "number" ? game : game.game_id;
  if (typeof game !== "number") {
    // A game still being played has no summary: asking would only store "none" for it.
    if (game.ongoing) return Promise.resolve(null);
    noteGameStart(game);
  }
  return Promise.race([
    getGameDigest(profileId, gameId).catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs)),
  ]);
}
