import type { Db } from "@/core/db";
import { RANKS } from "../tierlist/stats";

// Riot only tells the CURRENT rank, never past seasons. So each time a profile is opened, the rank is saved once a day:
// the history grows from the first visit on (LoL and TFT share this table).

export const HISTORY_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS rank_history (
    game text NOT NULL,
    puuid text NOT NULL,
    queue text NOT NULL,
    tier text NOT NULL,
    division text NOT NULL,
    lp integer NOT NULL,
    wins integer NOT NULL,
    losses integer NOT NULL,
    day date NOT NULL DEFAULT current_date,
    PRIMARY KEY (game, puuid, queue, day)
  )`,
];

const ready = new WeakMap<Db, Promise<void>>();
function ensure(db: Db): Promise<void> {
  let p = ready.get(db);
  if (!p) {
    p = (async () => {
      for (const s of HISTORY_SCHEMA) await db.query(s);
    })();
    p.catch(() => ready.delete(db));
    ready.set(db, p);
  }
  return p;
}

export type RankSnapshot = { queue: string; tier: string; division: string; lp: number; wins: number; losses: number; day: string };
type Entry = { queueType: string; tier: string; rank: string; leaguePoints: number; wins: number; losses: number };

/** Saves today's rank of each ranked queue (one line per account, queue and day: the last visit of the day wins). */
export async function recordRanks(db: Db, game: "lol" | "tft", puuid: string, entries: Entry[]): Promise<void> {
  await ensure(db);
  for (const e of entries) {
    await db.query(
      `INSERT INTO rank_history (game, puuid, queue, tier, division, lp, wins, losses) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (game, puuid, queue, day) DO UPDATE SET tier = EXCLUDED.tier, division = EXCLUDED.division, lp = EXCLUDED.lp,
         wins = EXCLUDED.wins, losses = EXCLUDED.losses`,
      [game, puuid, e.queueType, e.tier, e.rank, e.leaguePoints, e.wins, e.losses],
    );
  }
}

export async function rankHistory(db: Db, game: "lol" | "tft", puuid: string): Promise<RankSnapshot[]> {
  await ensure(db);
  const rows = await db.query<{ queue: string; tier: string; division: string; lp: number; wins: number; losses: number; day: string | Date }>(
    `SELECT queue, tier, division, lp, wins, losses, day FROM rank_history WHERE game = $1 AND puuid = $2 ORDER BY day DESC LIMIT 400`,
    [game, puuid],
  );
  return rows.map((r) => ({ ...r, lp: Number(r.lp), wins: Number(r.wins), losses: Number(r.losses), day: new Date(r.day).toISOString().slice(0, 10) }));
}

const DIV: Record<string, number> = { IV: 0, III: 1, II: 2, I: 3 };
/** A number that grows with the rank, to find the best one reached. */
export const rankScore = (s: { tier: string; division: string; lp: number }) => {
  const t = RANKS.indexOf(s.tier.toUpperCase() as (typeof RANKS)[number]);
  return Math.max(t, 0) * 1000 + (t >= 7 ? 0 : (DIV[s.division] ?? 0) * 100) + s.lp / 10;
};

/** Best snapshot of a queue, and the last one of each month (newest first). */
export function summarize(rows: RankSnapshot[], queue: string) {
  const own = rows.filter((r) => r.queue === queue);
  const peak = own.reduce<RankSnapshot | null>((b, r) => (!b || rankScore(r) > rankScore(b) ? r : b), null);
  const months = new Map<string, RankSnapshot>();
  for (const r of own) if (!months.has(r.day.slice(0, 7))) months.set(r.day.slice(0, 7), r);
  return { peak, months: [...months.values()], first: own[own.length - 1]?.day ?? null };
}
