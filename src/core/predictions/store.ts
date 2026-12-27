import type { Db } from "@/core/db";
import { publicNameSql } from "@/core/account/public-name";
import { badgeGrants, CONQUEROR_LEVEL_COINS, MIN_COINS, TIER_COINS, outcome, payouts, START_COINS, WEEKLY_COINS, weekKey, type Pick } from "./scoring";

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
  stake: number;
  payout: number;
};

type Row = {
  game: string; tournament: string; match_key: string; pick: number; pick_name: string; side1: string; side2: string;
  starts_at: string | Date; status: Prediction["status"]; points: number; stake: number; payout: number;
};

const toPrediction = (r: Row): Prediction => ({
  game: r.game, tournament: r.tournament, matchKey: r.match_key, pick: r.pick as Pick, pickName: r.pick_name,
  sides: [r.side1, r.side2], startsAt: new Date(r.starts_at).toISOString(), status: r.status, points: Number(r.points), stake: Number(r.stake), payout: Number(r.payout),
});

export type NewPrediction = { userId: string; game: string; tournament: string; matchKey: string; pick: Pick; sides: [string, string]; startsAt: string; stake: number };

/**
 * Sum of the grants of a user as an SQL expression. A badge grant is priced from its ref (the last part is the tier:
 * "gold", "conqueror-3") at today's rates, so changing the rates in scoring.ts also fixes what was paid before.
 */
const tierCase = `CASE substring(ref from '[^:]+$') ${Object.entries(TIER_COINS).map(([k, v]) => `WHEN '${k}' THEN ${v}`).join(" ")} ELSE ${CONQUEROR_LEVEL_COINS} END`;
const grantsOf = (user: string) => `(SELECT coalesce(sum(CASE WHEN kind = 'badge' THEN ${tierCase} ELSE amount END), 0) FROM coin_grants WHERE user_id = ${user})`;

/** Coins of a player: start + settled bet results + grants (weekly bonus, badges), never below the 100 safety floor, minus the stakes still waiting. */
export async function wallet(db: Db, userId: string): Promise<{ balance: number; pending: number; available: number; grants: number; bets: number }> {
  const [r] = await db.query<{ net: string; pending: string; grants: string }>(
    `SELECT coalesce(sum(payout - stake) FILTER (WHERE status <> 'pending'), 0) AS net,
            coalesce(sum(stake) FILTER (WHERE status = 'pending'), 0) AS pending,
            ${grantsOf("$1")} AS grants
     FROM predictions WHERE user_id = $1`,
    [userId],
  );
  const balance = Math.max(START_COINS + Number(r.net) + Number(r.grants), MIN_COINS);
  const pending = Number(r.pending);
  return { balance, pending, available: Math.max(balance - pending, 0), grants: Number(r.grants), bets: Number(r.net) };
}

/** Pays a grant once; false when it was already paid. */
export async function grantOnce(db: Db, userId: string, kind: "weekly" | "badge" | "quiz", ref: string, amount: number): Promise<boolean> {
  const rows = await db.query<{ ref: string }>(
    `INSERT INTO coin_grants (user_id, kind, ref, amount) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING ref`,
    [userId, kind, ref, amount],
  );
  return rows.length > 0;
}

/** Weekly bonus: once per week. Returns the coins given, or null when this week's is already claimed. */
export async function claimWeekly(db: Db, userId: string, now = new Date()): Promise<number | null> {
  return (await grantOnce(db, userId, "weekly", weekKey(now), WEEKLY_COINS)) ? WEEKLY_COINS : null;
}

export async function weeklyClaimed(db: Db, userId: string, now = new Date()): Promise<boolean> {
  const rows = await db.query(`SELECT 1 FROM coin_grants WHERE user_id = $1 AND kind = 'weekly' AND ref = $2`, [userId, weekKey(now)]);
  return rows.length > 0;
}

/** Pays the coins of every badge tier the player holds and has not been paid for yet. Returns the new coins. */
export async function claimBadgeCoins(db: Db, userId: string): Promise<number> {
  const rows = await db.query<{ game: string; badge: string; step: string }>(`SELECT game, badge, step FROM user_badges WHERE user_id = $1 AND lost_at IS NULL`, [userId]);
  let total = 0;
  for (const r of rows) for (const g of badgeGrants(r.game, r.badge, r.step)) if (await grantOnce(db, userId, "badge", g.ref, g.amount)) total += g.amount;
  return total;
}

/** Records or changes a vote and its stake. A settled vote is never touched again; the caller has checked the match is still open. */
export async function placePrediction(db: Db, p: NewPrediction): Promise<"ok" | "insufficient"> {
  const stake = Math.max(0, Math.floor(p.stake));
  const [old] = await db.query<{ stake: number }>(
    `SELECT stake FROM predictions WHERE user_id = $1 AND game = $2 AND tournament = $3 AND match_key = $4 AND status = 'pending'`,
    [p.userId, p.game, p.tournament, p.matchKey],
  );
  const w = await wallet(db, p.userId);
  if (stake > w.available + Number(old?.stake ?? 0)) return "insufficient";
  await db.query(
    `INSERT INTO predictions (user_id, game, tournament, match_key, pick, pick_name, side1, side2, starts_at, stake)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (user_id, game, tournament, match_key) DO UPDATE
       SET pick = $5, pick_name = $6, side1 = $7, side2 = $8, starts_at = $9, stake = $10, created_at = now()
       WHERE predictions.status = 'pending'`,
    [p.userId, p.game, p.tournament, p.matchKey, p.pick, p.sides[p.pick - 1], p.sides[0], p.sides[1], p.startsAt, stake],
  );
  return "ok";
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

/** Keys of the matches of a game whose votes are still waiting for a result and whose start has passed. */
export async function pendingKeys(db: Db, game: string): Promise<string[]> {
  const rows = await db.query<{ match_key: string }>(`SELECT DISTINCT match_key FROM predictions WHERE game = $1 AND status = 'pending' AND starts_at < now() LIMIT 100`, [game]);
  return rows.map((r) => r.match_key);
}

export type MatchResult = { key: string; winner: 0 | 1 | 2; sides: [string | null, string | null] };

/** Settles the pending votes of a tournament from the results read on its page. Returns how many were settled. */
export async function settleTournament(db: Db, game: string, tournament: string, results: MatchResult[]): Promise<number> {
  const decided = new Map(results.filter((r) => r.winner).map((r) => [r.key, r]));
  if (decided.size === 0) return 0;
  const rows = await db.query<Row & { user_id: string }>(`SELECT * FROM predictions WHERE game = $1 AND tournament = $2 AND status = 'pending'`, [game, tournament]);
  const byMatch = new Map<string, (Row & { user_id: string })[]>();
  for (const r of rows) if (decided.has(r.match_key)) byMatch.set(r.match_key, [...(byMatch.get(r.match_key) ?? []), r]);
  let n = 0;
  for (const [key, list] of byMatch) {
    const res = decided.get(key)!;
    const outs = list.map((r) => ({ r, o: outcome(r.pick as Pick, r.pick_name, res.winner as 1 | 2, res.sides) }));
    const pay = payouts(outs.map(({ r, o }) => ({ id: r.user_id, stake: Number(r.stake), status: o.status })));
    for (const { r, o } of outs) {
      await db.query(
        `UPDATE predictions SET status = $5, points = $6, payout = $7, settled_at = now() WHERE user_id = $1 AND game = $2 AND tournament = $3 AND match_key = $4 AND status = 'pending'`,
        [r.user_id, game, tournament, key, o.status, o.points, pay.get(r.user_id) ?? 0],
      );
      n++;
    }
  }
  return n;
}

export type Standing = { userId: string; name: string; points: number; won: number; lost: number; coins: number };
export type Ranking = "points" | "coins";

/** Ranking by points or by 1Coins (every game, or one), ties broken by fewer wrong votes then name. */
export async function leaderboard(db: Db, game: string | null, limit = 50, by: Ranking = "points"): Promise<Standing[]> {
  // Everyone who has voted appears, even before their first match is settled (0 points, their 1Coins at the start amount).
  const rows = await db.query<{ user_id: string; name: string; points: string; won: string; lost: string; net: string }>(
    `SELECT p.user_id, ${publicNameSql("u")} AS name, coalesce(sum(p.points) FILTER (WHERE p.status IN ('won', 'lost')), 0) AS points,
            coalesce(sum(p.payout - p.stake) FILTER (WHERE p.status IN ('won', 'lost')), 0) + ${grantsOf("p.user_id")} AS net,
            count(*) FILTER (WHERE p.status = 'won') AS won, count(*) FILTER (WHERE p.status = 'lost') AS lost
     FROM predictions p JOIN users u ON u.id = p.user_id
     WHERE ($1::text IS NULL OR p.game = $1)
     GROUP BY p.user_id, u.id, u.name, u.username
     ORDER BY ${by === "coins" ? `coalesce(sum(p.payout - p.stake) FILTER (WHERE p.status IN ('won', 'lost')), 0) + ${grantsOf("p.user_id")}` : "coalesce(sum(p.points) FILTER (WHERE p.status IN ('won', 'lost')), 0)"} DESC,
              coalesce(sum(p.points) FILTER (WHERE p.status IN ('won', 'lost')), 0) DESC, count(*) FILTER (WHERE p.status = 'lost') ASC, u.name ASC
     LIMIT $2`,
    [game, limit],
  );
  return rows.map((r) => ({
    userId: r.user_id, name: r.name, points: Number(r.points), won: Number(r.won), lost: Number(r.lost),
    coins: Math.max(START_COINS + Number(r.net), MIN_COINS),
  }));
}

/** One user's totals and rank, for the "my place" block. */
export async function standingOf(db: Db, userId: string, game: string | null, by: Ranking = "points"): Promise<(Standing & { rank: number }) | null> {
  return standingIn(await leaderboard(db, game, 10000, by), userId);
}

/** The same place, read from a ranking already loaded (the page loads it once for the table and for "my place"). */
export function standingIn(all: Standing[], userId: string): (Standing & { rank: number }) | null {
  const i = all.findIndex((s) => s.userId === userId);
  return i < 0 ? null : { ...all[i], rank: i + 1 };
}
