import type { Db } from "@/core/db";
import { publicNameSql } from "@/core/account/public-name";
import { grantOnce } from "@/core/predictions/store";

/** 1Coins of the daily quiz: 2 per right answer, 10 more for a perfect score (the weekly bonus is 200). */
export const quizCoins = (score: number, total = 10) => score * 2 + (score === total ? 10 : 0);

export type DailyRow = { userId: string; name: string; score: number; ms: number };

/** Saves the day's score once (the first try counts) and pays its 1Coins. Null when this day was already played. */
export async function saveDaily(db: Db, userId: string, day: string, score: number, ms: number): Promise<{ coins: number } | null> {
  const rows = await db.query<{ day: string }>(
    `INSERT INTO quiz_daily (user_id, day, score, ms) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING day`,
    [userId, day, score, Math.max(0, Math.round(ms))],
  );
  if (!rows.length) return null;
  const coins = quizCoins(score);
  if (coins > 0) await grantOnce(db, userId, "quiz", `aoe4:${day}`, coins);
  return { coins };
}

/** The day's ranking: best score, then fastest. */
export async function dailyRanking(db: Db, day: string, limit = 10): Promise<DailyRow[]> {
  const rows = await db.query<{ user_id: string; name: string; score: number; ms: number }>(
    `SELECT q.user_id, ${publicNameSql("u")} AS name, q.score, q.ms FROM quiz_daily q JOIN users u ON u.id = q.user_id
     WHERE q.day = $1 ORDER BY q.score DESC, q.ms ASC, q.created_at ASC LIMIT $2`,
    [day, limit],
  );
  return rows.map((r) => ({ userId: r.user_id, name: r.name, score: Number(r.score), ms: Number(r.ms) }));
}

/** One player's result of the day and rank, or null when not played yet. */
export async function myDaily(db: Db, userId: string, day: string): Promise<(DailyRow & { rank: number }) | null> {
  const rows = await db.query<{ score: number; ms: number; rank: string }>(
    `SELECT score, ms, (SELECT count(*) + 1 FROM quiz_daily o WHERE o.day = q.day AND (o.score > q.score OR (o.score = q.score AND o.ms < q.ms))) AS rank
     FROM quiz_daily q WHERE q.user_id = $1 AND q.day = $2`,
    [userId, day],
  );
  return rows[0] ? { userId, name: "", score: Number(rows[0].score), ms: Number(rows[0].ms), rank: Number(rows[0].rank) } : null;
}
