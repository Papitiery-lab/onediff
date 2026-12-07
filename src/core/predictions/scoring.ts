import { metalLadder, stepLabel, tierFor, type Locale, type TierProgress } from "@/core/gamification/tiers";

/**
 * Pronostics scoring (Martin, 07/12/2026): vote for the winner of an e-sport match before it starts,
 * win points when right, nothing else. No money. Points add up across every game on one ranking, and
 * the total gives a Bronze → Conquérant badge on the shared tier engine.
 */
export const POINTS_PER_WIN = 10;

/** Total points per tier: Bronze after the first right vote, then Silver 100 (10 right votes)… */
export const PREDICTION_LADDER = metalLadder([10, 100, 300, 700, 1500, 3000], 1500);

export type PredictionBadge = TierProgress & { name: string | null };

export function predictionBadge(points: number, locale: Locale = "fr"): PredictionBadge {
  const p = tierFor(PREDICTION_LADDER, points);
  return { ...p, name: p.tier ? stepLabel(PREDICTION_LADDER, p.tier.key, p.level, locale) : null };
}

export type Pick = 1 | 2;

/** A vote is open until the match starts, while both sides are known and no game has been played. */
export function votingState(m: { date: string | null; opponents: [string | null, string | null]; winner: 0 | 1 | 2; games: { winner: 0 | 1 | 2 }[] }, now: number): "open" | "closed" | "unknown" {
  if (!m.opponents[0] || !m.opponents[1] || !m.date) return "unknown";
  if (m.winner || m.games.some((g) => g.winner)) return "closed";
  return now < startTime(m.date) ? "open" : "closed";
}

/** Start of a match as a timestamp; a date without an hour starts at 00:00 UTC. */
export const startTime = (date: string) => Date.parse(date.length === 10 ? `${date}T00:00:00Z` : date);

/** Outcome of a vote once the match has a winner. A changed draw (another player on that side) voids it. */
export function outcome(pick: Pick, pickName: string, winner: 1 | 2, sides: [string | null, string | null]): { status: "won" | "lost" | "void"; points: number } {
  if (sides[pick - 1] !== pickName) return { status: "void", points: 0 };
  return pick === winner ? { status: "won", points: POINTS_PER_WIN } : { status: "lost", points: 0 };
}

/**
 * 1Coins (Martin, 07/12/2026): a fictional currency, never real money. Everyone starts with 1000, bets any amount
 * on a pick before the match starts, and the winners share the pool of all stakes on that match in proportion
 * to what they staked (parimutuel). Nobody on the winning side, or a voided draw: stakes are refunded.
 * A player who loses everything is always back to 100 coins, so nobody is locked out.
 */
export const START_COINS = 1000;
export const MIN_COINS = 100;
export const COIN = "1Coins";

/** Payouts of one match: each valid bet's coins back (winners' share of the pool, refunds, or 0). */
export function payouts(bets: { id: string; stake: number; status: "won" | "lost" | "void" }[]): Map<string, number> {
  const out = new Map<string, number>();
  const valid = bets.filter((b) => b.status !== "void");
  const pool = valid.reduce((n, b) => n + b.stake, 0);
  const winners = valid.filter((b) => b.status === "won").reduce((n, b) => n + b.stake, 0);
  for (const b of bets) {
    if (b.status === "void" || (winners === 0 && b.status === "lost")) out.set(b.id, b.stake);
    else if (b.status === "lost") out.set(b.id, 0);
    else out.set(b.id, winners === 0 ? b.stake : Math.floor((b.stake * pool) / winners));
  }
  return out;
}
