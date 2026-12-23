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
  // Same side if same players, whatever the case or the order of a team's members (stored names are already sorted).
  const same = (a: string | null, b: string) => a !== null && a.toLowerCase() === b.toLowerCase();
  if (!same(sides[pick - 1], pickName)) return { status: "void", points: 0 };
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

/**
 * Other ways to earn 1Coins, kept small so that winning bets stays the main source (Martin, 07/12/2026):
 * a weekly bonus anyone can claim once per week (also the way back after losing everything), and a one-time
 * reward the first time a badge tier is reached in any game.
 */
export const WEEKLY_COINS = 200;
export const TIER_COINS: Record<string, number> = { bronze: 5, silver: 10, gold: 20, platinum: 35, diamond: 60, conqueror: 100 };
/** Each extra Conqueror level (II, III…) pays this much. */
export const CONQUEROR_LEVEL_COINS = 25;

/** Week of a date as "2026-W50", weeks starting on Monday (UTC). */
export function weekKey(now: Date): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

const TIER_ORDER = ["bronze", "silver", "gold", "platinum", "diamond", "conqueror"];

/** A new division inside a league (Platine II after Platine I): small, on top of the tier's coins. */
export const DIVISION_COINS = 5;

/** The grants a badge step is worth: every tier up to the one reached, and each Conqueror level beyond the first. Other steps pay nothing. */
export function badgeGrants(game: string, badge: string, step: string): { ref: string; amount: number }[] {
  const m = step.match(/^(bronze|silver|gold|platinum|diamond|conqueror)(?:-(\d+))?$/);
  if (!m) return [];
  const upto = TIER_ORDER.indexOf(m[1]);
  const out = TIER_ORDER.slice(0, upto + 1).map((k) => ({ ref: `${game}:${badge}:${k}`, amount: TIER_COINS[k] }));
  if (m[1] === "conqueror") for (let l = 2; l <= Number(m[2] ?? 1); l++) out.push({ ref: `${game}:${badge}:conqueror-${l}`, amount: CONQUEROR_LEVEL_COINS });
  // Leagues (Martin, 07/12): each division climbed inside the league reached pays a little, once (Platine II, III…).
  else if (badge.startsWith("league:")) for (let d = 2; d <= Number(m[2] ?? 1); d++) out.push({ ref: `${game}:${badge}:${m[1]}:d${d}`, amount: DIVISION_COINS });
  return out;
}
