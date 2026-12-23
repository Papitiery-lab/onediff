import { getDb } from "@/core/db";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { summaryOrMissing } from "@/games/aoe4/aoe4world/client";
import { unitCosts } from "@/games/aoe4/analysis/economy";
import { getUnitCosts, getUnits } from "@/games/aoe4/data/counters";
import { isFinal, READ_VERSION, readGame, type GameRead } from "./game-read";
import { readKey, saveRead, storedReads } from "./game-read-store";

/** Reads being computed right now, so the three blocks of the page that want the same game share one computation. */
const running = new Map<string, Promise<GameRead | null>>();

const unitData = async () => {
  const [units, costs] = await Promise.all([getUnits().catch(() => null), getUnitCosts().catch(() => null)]);
  return { units, costOf: costs ? unitCosts(costs) : undefined };
};

/** Computes a game's read from its aoe4world summary and stores it. Null when aoe4world has no summary (or is busy). */
function compute(g: AccountGame, data: ReturnType<typeof unitData>): Promise<GameRead | null> {
  const key = readKey(g.account, g.game.game_id);
  const known = running.get(key);
  if (known) return known;
  const work = (async () => {
    const [summary, d] = await Promise.all([summaryOrMissing(g.account, g.game.game_id), data]);
    if (!summary) return null;
    const read = readGame(summary, g, d);
    // Stored only when the game is over and complete (isFinal), and computed with the unit data: a read without it has
    // no rating, and would stay so for good.
    if (read && d.units && d.costOf && isFinal(summary, g)) {
      const db = await getDb().catch(() => null);
      if (db) await saveRead(db, g.account, g.game.game_id, READ_VERSION, read).catch(() => undefined);
    }
    return read;
  })()
    .catch(() => null)
    .finally(() => running.delete(key));
  running.set(key, work);
  return work;
}

/**
 * The reads of a list of games, by game id. Stored ones come from the database in one query; the others are computed
 * from their aoe4world summary, waited for `waitMs` at most all together: a game not ready by then is absent from the
 * answer, and its computation goes on and stores it for the next visit. `complete` is false when one is absent.
 */
export async function gameReads(games: AccountGame[], waitMs = 1500): Promise<{ reads: Map<number, GameRead>; complete: boolean }> {
  const reads = new Map<number, GameRead>();
  if (games.length === 0) return { reads, complete: true };
  const db = await getDb().catch(() => null);
  const stored = db
    ? await storedReads(db, games.map((g) => ({ profileId: g.account, gameId: g.game.game_id })), READ_VERSION).catch(() => new Map<string, GameRead>())
    : new Map<string, GameRead>();
  const missing: AccountGame[] = [];
  for (const g of games) {
    const hit = stored.get(readKey(g.account, g.game.game_id));
    if (hit) reads.set(g.game.game_id, hit);
    else missing.push(g);
  }
  if (missing.length === 0) return { reads, complete: true };
  const data = unitData();
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs));
  const got = await Promise.all(missing.map((g) => Promise.race([compute(g, data), late])));
  got.forEach((read, i) => read && reads.set(missing[i].game.game_id, read));
  return { reads, complete: got.every((r) => r !== null) };
}
