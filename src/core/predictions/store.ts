import type { Db } from "@/core/db";
import { outcome, type Pick } from "./scoring";

export type Prediction = {
  game: string;
  tournament: string;
  matchKey: string;
  pick: Pick;
  pickName: string;
  sides: [string, string];
  startsAt: string;
  status: "pending" | "won" | "lost" | "void";
  points: number;
};

type Row = {
  game: string; tournament: string; match_key: string; pick: number; pick_name: string; side1: string; side2: string;
  starts_at: string | Date; status: Prediction["status"]; points: number;
};

const toPrediction = (r: Row): Prediction => ({
  game: r.game, tournament: r.tournament, matchKey: r.match_key, pick: r.pick as Pick, pickName: r.pick_name,
  sides: [r.side1, r.side2], startsAt: new Date(r.starts_at).toISOString(), status: r.status, points: Number(r.points),
});

export type NewPrediction = { userId: string; game: string; tournament: string; matchKey: string; pick: Pick; sides: [string, string]; startsAt: string };

/** Records or changes a vote. A settled vote is never touched again; the caller has checked the match is still open. */
export async function placePrediction(db: Db, p: NewPrediction): Promise<void> {
  await db.query(
    `INSERT INTO predictions (user_id, game, tournament, match_key, pick, pick_name, side1, side2, starts_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id, game, tournament, match_key) DO UPDATE
       SET pick = $5, pick_name = $6, side1 = $7, side2 = $8, starts_at = $9, created_at = now()
       WHERE predictions.status = 'pending'`,
    [p.userId, p.game, p.tournament, p.matchKey, p.pick, p.sides[p.pick - 1], p.sides[0], p.sides[1], p.startsAt],
  );
}

export async function removePrediction(db: Db, userId: string, game: string, tournament: string, matchKey: string): Promise<void> {
  await db.query(`DELETE FROM predictions WHERE user_id = $1 AND game = $2 AND tournament = $3 AND match_key = $4 AND status = 'pending'`, [userId, game, tournament, matchKey]);
}

/** Votes of a user in one tournament, by match key. */
export async function picksIn(db: Db, userId: string, game: string, tournament: string): Promise<Map<string, Prediction>> {
  const rows = await db.query<Row>(`SELECT * FROM predictions WHERE user_id = $1 AND game = $2 AND tournament = $3`, [userId, game, tournament]);
  return new Map(rows.map((r) => [r.match_key, toPrediction(r)]));
}

export async function userPredictions(db: Db, userId: string, game: string | null, limit = 40): Promise<Prediction[]> {
  const rows = await db.query<Row>(
    `SELECT * FROM predictions WHERE user_id = $1 AND ($2::text IS NULL OR game = $2) ORDER BY starts_at DESC LIMIT $3`,
    [userId, game, limit],
  );
  return rows.map(toPrediction);
}

/** Tournaments that still have votes waiting for a result. */
export async function pendingTournaments(db: Db, game: string): Promise<string[]> {
  const rows = await db.query<{ tournament: string }>(
    `SELECT tournament FROM predictions WHERE game = $1 AND status = 'pending' AND starts_at < now() GROUP BY tournament ORDER BY min(starts_at) LIMIT 8`,
    [game],
  );
  return rows.map((r) => r.tournament);
}

export type MatchResult = { key: string; winner: 0 | 1 | 2; sides: [string | null, string | null] };

/** Settles the pending votes of a tournament from the results read on its page. Returns how many were settled. */
export async function settleTournament(db: Db, game: string, tournament: string, results: MatchResult[]): Promise<number> {
  const decided = new Map(results.filter((r) => r.winner).map((r) => [r.key, r]));
  if (decided.size === 0) return 0;
  const rows = await db.query<Row & { user_id: string }>(`SELECT * FROM predictions WHERE game = $1 AND tournament = $2 AND status = 'pending'`, [game, tournament]);
  let n = 0;
  for (const r of rows) {
    const res = decided.get(r.match_key);
    if (!res) continue;
    const o = outcome(r.pick as Pick, r.pick_name, res.winner as 1 | 2, res.sides);
    await db.query(
      `UPDATE predictions SET status = $5, points = $6, settled_at = now() WHERE user_id = $1 AND game = $2 AND tournament = $3 AND match_key = $4 AND status = 'pending'`,
      [r.user_id, game, tournament, r.match_key, o.status, o.points],
    );
    n++;
  }
  return n;
}

export type Standing = { userId: string; name: string; points: number; won: number; lost: number };

/** Ranking by points (every game, or one), ties broken by fewer wrong votes then name. */
export async function leaderboard(db: Db, game: string | null, limit = 50): Promise<Standing[]> {
  const rows = await db.query<{ user_id: string; name: string; points: string; won: string; lost: string }>(
    `SELECT p.user_id, u.name, sum(p.points) AS points,
            count(*) FILTER (WHERE p.status = 'won') AS won, count(*) FILTER (WHERE p.status = 'lost') AS lost
     FROM predictions p JOIN users u ON u.id = p.user_id
     WHERE ($1::text IS NULL OR p.game = $1) AND p.status IN ('won', 'lost')
     GROUP BY p.user_id, u.name
     ORDER BY sum(p.points) DESC, count(*) FILTER (WHERE p.status = 'lost') ASC, u.name ASC
     LIMIT $2`,
    [game, limit],
  );
  return rows.map((r) => ({ userId: r.user_id, name: r.name, points: Number(r.points), won: Number(r.won), lost: Number(r.lost) }));
}

/** One user's totals and rank, for the "my place" block. */
export async function standingOf(db: Db, userId: string, game: string | null): Promise<(Standing & { rank: number }) | null> {
  const all = await leaderboard(db, game, 10000);
  const i = all.findIndex((s) => s.userId === userId);
  return i < 0 ? null : { ...all[i], rank: i + 1 };
}
