import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { ageupKind, rankGroup } from "@/games/aoe4/analysis/age-benchmark";
import { computeFacts, type GameFacts } from "@/games/aoe4/analysis/aoe4";
import { setupThenStrike } from "@/games/aoe4/analysis/army";
import { compositionsByPhase } from "@/games/aoe4/analysis/compositions";
import { income10Of, type CostOf } from "@/games/aoe4/analysis/economy";
import { MIN_CONFIDENCE } from "@/games/aoe4/analysis/game-digest";
import { detectOpening } from "@/games/aoe4/analysis/insights";
import { townCenterIdle } from "@/games/aoe4/analysis/missed";
import { impactPoints } from "@/games/aoe4/analysis/mvp";
import { playerSplits } from "@/games/aoe4/analysis/player-split";
import { bracketOf, myMarks } from "@/games/aoe4/analysis/rank-marks";
import { oneDiffRating } from "@/games/aoe4/analysis/rating";
import { endStatuses } from "@/games/aoe4/analysis/scoreboard";
import { countedVillagerDeaths } from "@/games/aoe4/analysis/villager-losses";
import type { DataUnit } from "@/games/aoe4/data/counters";
import { habitGame, type HabitGame } from "./habits";

/**
 * What "My progress" keeps of one finished game of one player: the few figures its review, its habits and its style
 * badges read, about 2 KB instead of the 130 KB summary they come from. A finished game never changes, so this is
 * computed once and stored (game-read-store.ts): a release no longer empties it, and opening the page no longer asks
 * aoe4world again for a whole season of summaries (23/12: 9 s on a first visit, most of it the habits block).
 */
export type GameRead = {
  /** The review's facts, with the marks against the winners of the rank and the 1DIFF extras. */
  facts: GameFacts;
  /** The habit measures; null when the game is too short to read them. */
  habit: HabitGame | null;
  /** The opening detected with enough confidence, for the style badges. */
  opening: string | null;
  /** Light army at 7:00 then a real one at 10:00. */
  setup: boolean;
};

/**
 * Bump when a calculation below (or one it calls) changes what it returns: older rows are then ignored and each game is
 * read again on its next visit.
 */
export const READ_VERSION = 1;

/** Null when the player is not in the summary. Pure: the same summary, game and unit data always give the same read. */
export function readGame(summary: GameSummary, g: AccountGame, data: { units?: DataUnit[] | null; costOf?: CostOf }): GameRead | null {
  const player = summary.players.find((p) => Number(p.profileId) === g.account);
  if (!player) return null;
  const { units, costOf } = data;
  const facts = computeFacts(player) as GameFacts;
  // Ranked games are also read against the winners of the same mode and rank (coach axes).
  const bracket = bracketOf(rankGroup(g.me?.rating ?? g.me?.mmr));
  if (bracket) {
    const kind = ageupKind(summary.leaderboard, summary.players.filter((p) => Number(p.team) === Number(player.team)).length);
    facts.rank = { kind, bracket, marks: myMarks(player, summary, income10Of(player, summary.duration), facts.averageBank) };
  }
  const rated = oneDiffRating(summary, g.account, units ? compositionsByPhase(summary, units, g.account) : []);
  const impact = impactPoints(summary, costOf).find((x) => x.profileId === g.account);
  const statuses = (endStatuses(summary, costOf).get(g.account) ?? []).map((x) => x.id);
  const idle = townCenterIdle(player, summary.duration);
  const split = costOf ? playerSplits(summary, costOf).find((x) => x.profileId === g.account) : undefined;
  const villagerDeaths = countedVillagerDeaths(player);
  facts.extra = {
    rating: rated && !rated.short ? rated.score : null,
    impact: impact ? impact.points : null,
    impactShare: impact ? impact.teamShare : null,
    pressure: impact ? impact.villagersKilled + impact.villagersDenied : null,
    teamGame: summary.players.filter((p) => Number(p.team) === Number(player.team)).length > 1,
    mvp: statuses.includes("mvp"),
    aggressor: statuses.includes("aggressor"),
    idle: idle ? Math.round((100 * idle.idle) / idle.window) : null,
    vLost10: summary.duration >= 600 ? villagerDeaths.filter((t) => t <= 600).length : null,
    vLost: impact ? impact.villagersLost : null,
    spent: split && split.total > 0 ? Math.round(100 * (1 - split.unspent / split.total)) : null,
  };
  let habit: HabitGame | null = null;
  try {
    habit = habitGame(summary, g.account, { gameId: g.game.game_id, account: g.account, at: g.game.started_at }, { units, costOf });
  } catch {
    habit = null;
  }
  const opening = detectOpening(player);
  return { facts, habit, opening: opening && opening.confidence >= MIN_CONFIDENCE ? opening.key : null, setup: setupThenStrike(player) };
}

/**
 * Whether a read may be kept for good: the game is over for aoe4world (a result in the games list and in the summary, a
 * length), and a ranked game has the rating its marks are read against (it can come a moment after the game). Anything
 * else is computed again on the next visit: a game still running or a half-filled summary is never stored as final.
 */
export function isFinal(summary: GameSummary, g: AccountGame): boolean {
  const mine = summary.players.find((p) => Number(p.profileId) === g.account);
  const decided = (r: unknown) => r === "win" || r === "loss";
  if (!mine || !decided(mine.result) || !decided(g.me?.result)) return false;
  if (!(summary.duration > 0) || !(g.game.duration > 0)) return false;
  if (g.game.kind?.startsWith("rm_") && typeof (g.me?.rating ?? g.me?.mmr) !== "number") return false;
  return true;
}

/** After this long, a game's summary, result and rating at aoe4world no longer change. */
export const SETTLED_AFTER_MS = 24 * 3600 * 1000;

/**
 * Is this game old enough that what aoe4world says of it is its last word? Then a read without a rating is stored as
 * it is, and a game without a summary is remembered as having none, instead of being asked again at every visit.
 */
export function isSettled(g: AccountGame, now: number): boolean {
  const end = new Date(g.game.started_at).getTime() + (g.game.duration ?? 0) * 1000;
  return Number.isFinite(end) && now - end > SETTLED_AFTER_MS;
}
