import { noteGameStart } from "@/games/aoe4/aoe4world/fresh-games";
import { getDb } from "@/core/db";
import { timed } from "@/core/site/perf";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { summaryState } from "@/games/aoe4/aoe4world/client";
import { unitCosts } from "@/games/aoe4/analysis/economy";
import { getUnitCosts, getUnits } from "@/games/aoe4/data/counters";
import { isFinal, isSettled, READ_VERSION, readGame, type GameRead } from "./game-read";
import { NO_READ, readKey, saveNoRead, saveRead, storedReads } from "./game-read-store";

/** Reads being computed right now, so the three blocks of the page that want the same game share one computation. */
const running = new Map<string, Promise<GameRead | null>>();

const unitData = async () => {
  const [units, costs] = await Promise.all([getUnits().catch(() => null), getUnitCosts().catch(() => null)]);
  return { units, costOf: costs ? unitCosts(costs) : undefined };
};

/**
 * What a game gave a moment ago when it could not be stored (still being played, rating not out yet, aoe4world busy):
 * kept in memory for a few minutes so the next visits do not ask and wait again. Stored reads never come here.
 */
const RECENT_MS = 10 * 60 * 1000;
const RECENT_MAX = 3000;
const recent = new Map<string, { read: GameRead | null; until: number }>();
function remember(key: string, read: GameRead | null, now: number) {
  if (recent.size >= RECENT_MAX) for (const [k, v] of recent) if (v.until <= now || recent.size >= RECENT_MAX) recent.delete(k);
  recent.set(key, { read, until: now + RECENT_MS });
}

/**
 * Computes a game's read from its aoe4world summary and stores it. Null when aoe4world has no summary (or is busy).
 * Stored for good: a finished and complete game (isFinal), and a game old enough that nothing will change (isSettled),
 * with its read or, when there is none, as "no read".
 */
function compute(g: AccountGame, data: ReturnType<typeof unitData>): Promise<GameRead | null> {
  const key = readKey(g.account, g.game.game_id);
  const known = running.get(key);
  if (known) return known;
  const work = (async () => {
    noteGameStart(g.game);
    const [result, d] = await Promise.all([summaryState(g.account, g.game.game_id), data]);
    const now = Date.now();
    const settled = isSettled(g, now);
    const db = () => getDb().catch(() => null);
    if (result === "busy") return remember(key, null, now), null;
    if (result === "missing") {
      const store = settled ? await db() : null;
      if (store) await saveNoRead(store, g.account, g.game.game_id, READ_VERSION).catch(() => undefined);
      else remember(key, null, now);
      return null;
    }
    const read = readGame(result, g, d);
    // Computed without the unit data, a read has no rating and would stay so for good: never stored.
    const storable = !!d.units && !!d.costOf && (settled || (read !== null && isFinal(result, g)));
    const store = storable ? await db() : null;
    if (store) await (read ? saveRead(store, g.account, g.game.game_id, READ_VERSION, read) : saveNoRead(store, g.account, g.game.game_id, READ_VERSION)).catch(() => remember(key, read, now));
    else remember(key, read, now);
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
export function gameReads(games: AccountGame[], waitMs = 1500): Promise<{ reads: Map<number, GameRead>; complete: boolean }> {
  return timed("progress.gameReads", () => gameReadsRaw(games, waitMs), (r) => `games=${games.length} read=${r.reads.size} ${r.complete ? "complete" : "partial"}`);
}

async function gameReadsRaw(games: AccountGame[], waitMs: number): Promise<{ reads: Map<number, GameRead>; complete: boolean }> {
  const reads = new Map<number, GameRead>();
  if (games.length === 0) return { reads, complete: true };
  const db = await getDb().catch(() => null);
  const stored = db
    ? await storedReads(db, games.map((g) => ({ profileId: g.account, gameId: g.game.game_id })), READ_VERSION).catch(() => new Map<string, GameRead | typeof NO_READ>())
    : new Map<string, GameRead | typeof NO_READ>();
  const missing: AccountGame[] = [];
  // False when a game that may still get a read has none in this answer.
  let complete = true;
  const now = Date.now();
  for (const g of games) {
    const key = readKey(g.account, g.game.game_id);
    const hit = stored.get(key);
    const lately = hit === undefined ? recent.get(key) : undefined;
    if (hit === NO_READ) continue;
    if (hit) reads.set(g.game.game_id, hit);
    else if (lately && lately.until > now) {
      if (lately.read) reads.set(g.game.game_id, lately.read);
      else complete = false;
    } else missing.push(g);
  }
  if (missing.length === 0) return { reads, complete };
  const data = unitData();
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs));
  const got = await Promise.all(missing.map((g) => Promise.race([compute(g, data), late])));
  got.forEach((read, i) => read && reads.set(missing[i].game.game_id, read));
  return { reads, complete: complete && got.every((r) => r !== null) };
}
