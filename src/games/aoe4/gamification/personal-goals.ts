// Personal goals: the player picks one (Martin, 14/12: "50 parties de Jeanne d'Arc, tout classement confondu"),
// unlike the weekly goals that the coach draws from the last games. Kind "civ_games": a number of games of
// one civilization since a date, every mode and ladder, on all the player's own accounts added up.

import type { Db } from "@/core/db";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { isGoalSlot, isPickableGoal, parseSlots, PICKS_MAX, type GoalSlot } from "@/games/aoe4/coach/coach";

/** Which games count (Martin, 15/12): every mode, 1v1 only, or team games only. */
export const GOAL_MODES = ["all", "solo", "team"] as const;
export type GoalMode = (typeof GOAL_MODES)[number];
export const parseMode = (raw: unknown): GoalMode => (GOAL_MODES as readonly string[]).includes(String(raw)) ? (String(raw) as GoalMode) : "all";
/** A game kind of aoe4world ("rm_1v1", "qm_3v3", "rm_solo"…) in a goal's mode. */
export const kindInMode = (kind: string | undefined, mode: GoalMode) =>
  mode === "all" ? true : (/1v1$|solo$/.test(kind ?? "")) === (mode === "solo");

/** In « Mon plan »: a civilization the player works on, or the one kept as a backup. */
export const GOAL_ROLES = ["work", "backup"] as const;
export type GoalRole = (typeof GOAL_ROLES)[number];
export const parseRole = (raw: unknown): GoalRole => (String(raw) === "backup" ? "backup" : "work");

export type PersonalGoal = { id: string; civ: string; target: number; since: string; mode: GoalMode; role: GoalRole };

export const GOAL_TARGET_MAX = 1000;
export const GOAL_TARGET_DEFAULT = 50;
/** Games asked of a civilization added from the quiz: enough to judge it (the coaching of 22/12 used 10 to 25). */
export const PLAN_TARGET = 25;
/** At most this many goals at once, so the page stays short. */
export const GOALS_MAX = 5;

export type GoalGame = { gameId: number; at: string; won: boolean | null };

export type GoalProgress = {
  /** Games of the civilization since the start date, newest first, capped at the target (the goal is then done). */
  games: GoalGame[];
  count: number;
  wins: number;
  done: boolean;
  /** Average villagers lost per game, over the goal's games that have a detailed summary; null under 3 of them. */
  villagersLost: number | null;
  /** Villagers lost in each read game, oldest first (for the curve). */
  lostSeries: number[];
};

const LOST_MIN_GAMES = 3;

/** Where a goal stands, from the player's games and the villagers lost read from the summaries (by game id). */
export function goalProgress(goal: PersonalGoal, games: AccountGame[], lostByGame: Map<number, number | null>): GoalProgress {
  const from = new Date(goal.since).getTime();
  const own = games
    .filter((g) => g.me && g.me.civilization === goal.civ && kindInMode(g.game.kind, goal.mode) && new Date(g.game.started_at).getTime() >= from)
    .sort((a, b) => b.game.started_at.localeCompare(a.game.started_at));
  // The goal ends at its target: the games after it are not part of it (the first `target` games count).
  const counted = own.slice(Math.max(0, own.length - goal.target));
  const list: GoalGame[] = counted.map((g) => ({
    gameId: g.game.game_id,
    at: g.game.started_at,
    won: g.me?.result === "win" ? true : g.me?.result === "loss" ? false : null,
  }));
  const lost = counted
    .map((g) => lostByGame.get(g.game.game_id))
    .filter((v): v is number => typeof v === "number")
    .reverse();
  return {
    games: list,
    count: list.length,
    wins: list.filter((g) => g.won === true).length,
    done: list.length >= goal.target,
    villagersLost: lost.length >= LOST_MIN_GAMES ? Math.round((10 * lost.reduce((a, b) => a + b, 0)) / lost.length) / 10 : null,
    lostSeries: lost,
  };
}

/** A target from a form field: a whole number from 1 to GOAL_TARGET_MAX, or null. */
export function parseTarget(raw: unknown): number | null {
  const n = Number(String(raw ?? "").trim());
  return Number.isInteger(n) && n >= 1 && n <= GOAL_TARGET_MAX ? n : null;
}

/** A start date from a form field (YYYY-MM-DD), as midnight in Paris, or null. Not more than a year back nor in the future. */
export function parseSince(raw: unknown, now = new Date()): string | null {
  const s = String(raw ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00+01:00`);
  if (Number.isNaN(d.getTime())) return null;
  const year = 366 * 24 * 3600 * 1000;
  if (d.getTime() > now.getTime() + 24 * 3600 * 1000 || d.getTime() < now.getTime() - year) return null;
  return d.toISOString();
}

type Row = { id: string; civ: string; target: number; since: string | Date; mode?: string | null; role?: string | null };
const toGoal = (r: Row): PersonalGoal => ({ id: r.id, civ: r.civ, target: Number(r.target), since: new Date(r.since).toISOString(), mode: parseMode(r.mode), role: parseRole(r.role) });

export async function listGoals(db: Db, userId: string): Promise<PersonalGoal[]> {
  const rows = await db.query<Row>(
    `SELECT id, civ, target, since, mode, role FROM user_goals WHERE user_id = $1 AND game = 'aoe4' ORDER BY created_at`,
    [userId],
  );
  return rows.map(toGoal);
}

export async function addGoal(db: Db, userId: string, goal: Omit<PersonalGoal, "id" | "role"> & { role?: GoalRole }): Promise<boolean> {
  const [{ n }] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM user_goals WHERE user_id = $1 AND game = 'aoe4'`, [userId]);
  if (Number(n) >= GOALS_MAX) return false;
  await db.query(`INSERT INTO user_goals (user_id, game, kind, civ, target, since, mode, role) VALUES ($1, 'aoe4', 'civ_games', $2, $3, $4, $5, $6)`, [
    userId,
    goal.civ,
    goal.target,
    goal.since,
    goal.mode,
    goal.role ?? "work",
  ]);
  return true;
}

export async function removeGoal(db: Db, userId: string, id: string): Promise<void> {
  await db.query(`DELETE FROM user_goals WHERE user_id = $1 AND id::text = $2`, [userId, id]);
}

/** The 3 weekly cards as the player set them (Martin, 15/12): a goal, "auto" or "none"; nothing saved = all "auto". */
export async function getGoalPicks(db: Db, userId: string): Promise<GoalSlot[]> {
  const rows = await db.query<{ keys: string }>(`SELECT keys FROM user_goal_picks WHERE user_id = $1 AND game = 'aoe4'`, [userId]);
  return parseSlots(rows[0]?.keys.split(",") ?? []);
}

/** Saves the 3 cards; all "auto" means back to the automatic goals. */
export async function saveGoalPicks(db: Db, userId: string, slots: GoalSlot[]): Promise<void> {
  const clean = parseSlots(slots);
  if (clean.every((s) => s === "auto")) {
    await db.query(`DELETE FROM user_goal_picks WHERE user_id = $1 AND game = 'aoe4'`, [userId]);
    return;
  }
  await db.query(
    `INSERT INTO user_goal_picks (user_id, game, keys) VALUES ($1, 'aoe4', $2)
     ON CONFLICT (user_id, game) DO UPDATE SET keys = EXCLUDED.keys, updated_at = now()`,
    [userId, clean.join(",")],
  );
}

/** Puts one card's choice (index 0 to 2); the same goal on another card moves here, that card goes back to "auto". */
export function setSlot(slots: GoalSlot[], index: number, value: unknown): GoalSlot[] {
  const out = parseSlots(slots);
  if (!Number.isInteger(index) || index < 0 || index >= PICKS_MAX || !isGoalSlot(value)) return out;
  return out.map((s, i) => (i === index ? value : s === value && isPickableGoal(value) ? "auto" : s));
}

/**
 * The civilizations a quiz result sends to the plan: the first two to work on, the third as a backup. A civilization
 * already in the plan is left as it is, and the plan never grows past GOALS_MAX. Returns how many were added.
 */
export async function addPlanCivs(db: Db, userId: string, civs: string[], since: string): Promise<number> {
  const have = new Set((await listGoals(db, userId)).map((g) => g.civ));
  let added = 0;
  for (const [i, civ] of civs.slice(0, 3).entries()) {
    if (have.has(civ)) continue;
    if (!(await addGoal(db, userId, { civ, target: PLAN_TARGET, since, mode: "all", role: i < 2 ? "work" : "backup" }))) break;
    have.add(civ);
    added++;
  }
  return added;
}
