import type { Db } from "@/core/db";
import { leaderboard } from "./store";

/**
 * Pronostics seasons (Martin, 13/12/2026): points and 1Coins restart on 1 January 2027 (Paris).
 * The final ranking is archived first, so nothing is erased without a trace.
 */
export const SEASON = { id: "2026", endsAt: Date.parse("2026-12-31T23:00:00Z"), next: "2027" } as const;

export type SeasonRow = { rank: number; name: string; points: number; coins: number; won: number; lost: number };

/**
 * Closes a season once its end date has passed: copies the overall ranking to prediction_seasons, then deletes every
 * vote (settled or pending, a pending stake is simply never taken) and the weekly bonuses. Badge coins are kept:
 * they come from badges earned in the games and are paid again anyway. Safe to call again: it does nothing the
 * second time. Returns the number of players archived, or null when the season is not over or is already closed.
 */
export async function closeSeason(db: Db, season: string, endsAt: number, now = Date.now()): Promise<number | null> {
  if (now < endsAt) return null;
  if ((await db.query(`SELECT 1 FROM prediction_season_resets WHERE season = $1`, [season])).length > 0) return null;
  const all = await leaderboard(db, null, 100000, "points");
  for (const [i, s] of all.entries()) {
    await db.query(
      `INSERT INTO prediction_seasons (season, user_id, name, rank, points, coins, won, lost) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING`,
      [season, s.userId, s.name, i + 1, s.points, s.coins, s.won, s.lost],
    );
  }
  await db.query(`DELETE FROM predictions`);
  await db.query(`DELETE FROM coin_grants WHERE kind = 'weekly'`);
  await db.query(`INSERT INTO prediction_season_resets (season, players) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [season, all.length]);
  return all.length;
}

/** The latest closed season and its top players, or null when no season has been closed yet. */
export async function lastSeason(db: Db, limit = 10): Promise<{ season: string; rows: SeasonRow[] } | null> {
  const [last] = await db.query<{ season: string }>(`SELECT season FROM prediction_season_resets ORDER BY closed_at DESC LIMIT 1`);
  if (!last) return null;
  const rows = await db.query<Record<string, string | number>>(
    `SELECT rank, name, points, coins, won, lost FROM prediction_seasons WHERE season = $1 ORDER BY rank LIMIT $2`,
    [last.season, limit],
  );
  return {
    season: last.season,
    rows: rows.map((r) => ({ rank: Number(r.rank), name: String(r.name), points: Number(r.points), coins: Number(r.coins), won: Number(r.won), lost: Number(r.lost) })),
  };
}
