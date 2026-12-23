import type { Db } from "@/core/db";
import { leaderboard } from "./store";

/**
 * Pronostics seasons (Martin, 13/12/2026, then 23/12/2026): the first season ("2026") ends on 1 January 2027 (Paris);
 * after it, a season lasts one quarter (2027-T1 ends on 1 April, T2 on 1 July, T3 on 1 October, T4 on 1 January 2028…).
 * At the end of each one points and 1Coins restart; the final ranking is archived first, so nothing is erased without a trace.
 */
export type Season = { id: string; endsAt: number };
export const FIRST_SEASON: Season = { id: "2026", endsAt: Date.parse("2026-12-31T23:00:00Z") };

const PARIS = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" });
const parisParts = (t: number) => {
  const p = Object.fromEntries(PARIS.formatToParts(t).map((x) => [x.type, Number(x.value)]));
  return { year: p.year, month: p.month - 1, day: p.day, hour: p.hour };
};

/** The instant (UTC ms) when Paris reaches midnight on the 1st of this month (month 0-11, may overflow into the next year). */
export function parisMonthStart(year: number, month: number): number {
  const base = Date.UTC(year, month, 1);
  for (const offsetHours of [1, 2]) {
    const t = base - offsetHours * 3_600_000;
    const p = parisParts(t);
    if (p.day === 1 && p.hour === 0) return t;
  }
  return base - 3_600_000;
}

const quarter = (year: number, q: number): Season => ({ id: `${year}-T${q + 1}`, endsAt: parisMonthStart(year, (q + 1) * 3) });

/** The season running at this moment. */
export function seasonAt(now = Date.now()): Season {
  if (now < FIRST_SEASON.endsAt) return FIRST_SEASON;
  const p = parisParts(now);
  return quarter(p.year, Math.floor(p.month / 3));
}

/** Every season whose end has passed, oldest first (the cron closes the ones not closed yet). */
export function endedSeasons(now = Date.now()): Season[] {
  const out: Season[] = now >= FIRST_SEASON.endsAt ? [FIRST_SEASON] : [];
  for (let year = 2027; year <= parisParts(now).year; year++)
    for (let q = 0; q < 4; q++) {
      const s = quarter(year, q);
      if (s.endsAt <= now) out.push(s);
    }
  return out;
}

/** 1Coins paid at the end of a season to the top 10 (only players with points): 1st 300, 2nd 200, 3rd 150, 4th to 10th 75. Kept after the reset. */
export const seasonReward = (rank: number): number => (rank === 1 ? 300 : rank === 2 ? 200 : rank === 3 ? 150 : rank <= 10 ? 75 : 0);

export type SeasonRow = { rank: number; name: string; points: number; coins: number; won: number; lost: number };

/**
 * Closes a season once its end date has passed: copies the overall ranking to prediction_seasons, pays the top 10 their 1Coins (kind 'season', kept), then deletes every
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
  for (const [i, s] of all.entries()) {
    const reward = s.points > 0 ? seasonReward(i + 1) : 0;
    if (reward > 0) await db.query(`INSERT INTO coin_grants (user_id, kind, ref, amount) VALUES ($1, 'season', $2, $3) ON CONFLICT DO NOTHING`, [s.userId, season, reward]);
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
