import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { isMilitary } from "./army";
import { computeFacts } from "./aoe4";
import type { CostOf } from "./economy";
import { itemKey } from "./game";
import { impactPoints, mvp } from "./mvp";
import { playerDefenses } from "./defense";
import { villagerTimeline } from "./villagers";
import { countsAsVillagerLoss, isCavalryKey, isVillagerKey } from "./unit-kinds";

/**
 * The end-of-game table (as on aoe4world, made easier to read), the curves behind it
 * over time, and one end-of-game status per player.
 */

export const SCORE_PARTS = ["military", "economy", "technology", "society"] as const;
export type ScorePart = (typeof SCORE_PARTS)[number];

export type ScoreRow = {
  profileId: number;
  name: string;
  civ: string;
  team: number;
  won: boolean;
  scores: Record<ScorePart | "total", number>;
  feudalAt: number | null;
  castleAt: number | null;
  imperialAt: number | null;
  kills: number;
  losses: number;
  villagers: number;
  villagersLost: number;
  buildingsLost: number;
  gathered: number;
  apm: number;
  /** Impact points (the MVP measure, mvp.ts). */
  impact: number;
  /** Share of the team's impact points (1 alone). */
  impactShare: number;
};

const isVillager = isVillagerKey;

function villagersLost(p: SummaryPlayer): number {
  return p.buildOrder.filter((b) => b.type === "Unit" && isVillager(itemKey(b.icon))).reduce((n, b) => n + b.destroyed.filter(countsAsVillagerLoss).length, 0);
}

export function scoreboard(summary: GameSummary, costOf?: CostOf): ScoreRow[] {
  const impact = new Map(impactPoints(summary, costOf).map((x) => [x.profileId, x]));
  return summary.players.map((p) => {
    const f = computeFacts(p);
    return {
      profileId: Number(p.profileId),
      name: p.name,
      civ: p.civilization,
      team: Number(p.team),
      won: p.result === "win",
      scores: {
        total: p.scores?.total ?? 0,
        military: p.scores?.military ?? 0,
        economy: p.scores?.economy ?? 0,
        technology: p.scores?.technology ?? 0,
        society: p.scores?.society ?? 0,
      },
      feudalAt: f.feudalAt,
      castleAt: f.castleAt,
      imperialAt: f.imperialAt,
      kills: f.kills,
      losses: p._stats?.sqlost ?? 0,
      villagers: f.villagersBuilt,
      villagersLost: villagersLost(p),
      buildingsLost: p._stats?.blost ?? 0,
      gathered: p.totalResourcesGathered?.total ?? 0,
      apm: f.apm,
      impact: impact.get(Number(p.profileId))?.points ?? 0,
      impactShare: impact.get(Number(p.profileId))?.teamShare ?? 1,
    };
  });
}

/* ------------------------------------------------------------------ curves */

/**
 * Society left out (Martin, 14/12: it only showed the age-ups); "bank" = unspent food, wood, gold and stone,
 * the resources the economy readings judge.
 */
export const CURVES = ["total", "military", "economy", "technology", "army", "bank"] as const;
const BANKED = ["food", "wood", "gold", "stone"] as const;
export type Curve = (typeof CURVES)[number];

export type PlayerCurves = { profileId: number; name: string; team: number; color?: number; apm?: number } & Record<Curve, number[]>;
export type ScoreCurves = { timestamps: number[]; players: PlayerCurves[] };

type Series = { timestamps?: number[] } & Partial<Record<string, number[]>>;

/** Resources sunk in military units alive at each time, from unit costs. */
function armyValueAt(p: SummaryPlayer, times: number[], costOf: CostOf): number[] {
  const lives: { born: number; died: number | null; cost: number }[] = [];
  for (const b of p.buildOrder) {
    if (b.type !== "Unit") continue;
    const key = itemKey(b.icon);
    if (!isMilitary(key)) continue;
    const cost = costOf(key, p.civilization) ?? 0;
    if (!cost) continue;
    const born = [...b.finished].filter((t) => t > 0).sort((a, c) => a - c);
    const died = [...b.destroyed].sort((a, c) => a - c);
    born.forEach((t, i) => lives.push({ born: t, died: died[i] ?? null, cost }));
  }
  return times.map((t) => lives.reduce((n, l) => (l.born <= t && (l.died === null || l.died > t) ? n + l.cost : n), 0));
}

/** Score parts every 20 s (from the summary), plus the army value when unit costs are known. */
export function scoreCurves(summary: GameSummary, costOf?: CostOf): ScoreCurves {
  const longest = summary.players.map((p) => (p.resources as unknown as Series).timestamps ?? []).sort((a, b) => b.length - a.length)[0] ?? [];
  return {
    timestamps: longest,
    players: summary.players.map((p) => {
      const s = p.resources as unknown as Series;
      const pick = (k: string) => longest.map((_, i) => s[k]?.[i] ?? s[k]?.at(-1) ?? 0);
      return {
        profileId: Number(p.profileId),
        name: p.name,
        team: Number(p.team),
        color: typeof p.playerColor === "number" ? p.playerColor : undefined,
        apm: Number(p.apm) || 0,
        total: pick("total"),
        military: pick("military"),
        economy: pick("economy"),
        technology: pick("technology"),
        army: costOf ? armyValueAt(p, longest, costOf) : [],
        bank: (() => {
          const parts = BANKED.map((r) => pick(r));
          return longest.map((_, i) => Math.round(parts.reduce((n, xs) => n + (xs[i] ?? 0), 0)));
        })(),
      };
    }),
  };
}

/* ------------------------------------------------------------------ statuses */

/**
 * End-of-game titles, all strengths, and cumulative (Martin, 06/12): each one goes to the best
 * player of the game on its measure, ties included, whoever already holds others. A player who is
 * best at nothing gets the title where they come closest to the best (their strong point), so every
 * player leaves with at least one title that they earned.
 */
export const STATUSES = [
  "mvp",
  "hero",
  "general",
  "raider",
  "aggressor",
  "butcher",
  "steward",
  "scholar",
  "builder",
  "wall",
  "scout",
  "pioneer",
  "steady",
  "thrifty",
  "defender",
  "survivor",
  "support",
  "cav",
] as const;
export type StatusId = (typeof STATUSES)[number];
/** best: the best of the game on this measure; false: the player's strong point, closest to the best. */
export type EndStatus = { id: StatusId; value: number; best: boolean };

/** Under this length, a game says too little for the titles about steadiness and survival. */
const LONG_ENOUGH = 12 * 60;
/** "Cav enjoyer" (Martin, 13/12): more than this share of the army units produced is cavalry. */
export const CAV_SHARE = 0.9;
/** Under this many army units produced, a cavalry share says nothing. */
const CAV_MIN_UNITS = 15;

/** Share (0 to 1) of cavalry among the army units a player trained, and how many they trained. */
export function cavalryShare(p: SummaryPlayer): { share: number; units: number } {
  let cav = 0;
  let all = 0;
  for (const b of p.buildOrder) {
    if (b.type !== "Unit") continue;
    const key = itemKey(b.icon);
    if (!isMilitary(key)) continue;
    const n = b.finished.filter((t) => t > 0).length;
    all += n;
    if (isCavalryKey(key)) cav += n;
  }
  return { share: all ? cav / all : 0, units: all };
}

/** Under this much early pressure, nobody is called the aggressor. */
const MIN_PRESSURE = 8;

type Measured = Exclude<StatusId, "mvp" | "hero" | "support" | "cav">;

export function endStatuses(summary: GameSummary, costOf?: CostOf): Map<number, EndStatus[]> {
  const rows = scoreboard(summary, costOf);
  const out = new Map<number, EndStatus[]>(rows.map((r) => [r.profileId, []]));
  if (rows.length < 2) return out;
  const impact = new Map(impactPoints(summary, costOf).map((x) => [x.profileId, x]));
  const players = new Map(summary.players.map((p) => [Number(p.profileId), p]));
  const facts = new Map(summary.players.map((p) => [Number(p.profileId), computeFacts(p)]));
  const long = summary.duration >= LONG_ENOUGH;

  const best = mvp(summary, costOf);
  if (best) out.get(best.profileId)?.push({ id: "mvp", value: best.points, best: true });

  // Hero in defeat (Martin, 11/12): the best impact of a losing player when it beats every player of the winning side.
  const won = new Set(summary.players.filter((p) => p.result === "win").map((p) => Number(p.profileId)));
  const lost = new Set(summary.players.filter((p) => p.result === "loss").map((p) => Number(p.profileId)));
  if (won.size && lost.size) {
    const all = [...impact.values()];
    const topWon = Math.max(...all.filter((x) => won.has(x.profileId)).map((x) => x.points));
    const topLost = all.filter((x) => lost.has(x.profileId)).sort((a, b) => b.points - a.points)[0];
    if (topLost && topLost.points > topWon) out.get(topLost.profileId)?.push({ id: "hero", value: topLost.points, best: true });
  }

  // What each title measures, higher is better; null when the player is not in the running.
  // Measures where lower is better are negated, and the shown value is given back by `shown`.
  const firstOf = (t: number | null) => (t === null ? null : -t);
  const measure: Record<Measured, (r: ScoreRow) => number | null> = {
    general: (r) => r.scores.military || null,
    raider: (r) => impact.get(r.profileId)?.villagersKilled || null,
    // Feudal-age pressure (Martin, 11/12): raids, buildings and army killed before 14:00, villagers kept from coming out.
    aggressor: (r) => {
      const v = impact.get(r.profileId)?.pressure ?? 0;
      return v >= MIN_PRESSURE ? v : null;
    },
    butcher: (r) => r.kills || null,
    steward: (r) => r.gathered || null,
    scholar: (r) => r.scores.technology || null,
    builder: (r) => r.scores.society || null,
    wall: (r) => (r.kills >= 10 && r.kills >= r.losses ? r.kills / Math.max(1, r.losses) : null),
    scout: (r) => firstOf(r.feudalAt),
    pioneer: (r) => firstOf(r.castleAt),
    // Fewest villagers missing against town centers that never stop.
    steady: (r) => {
      const v = villagerTimeline(players.get(r.profileId)!, summary.duration);
      return long && v.trained >= 20 ? -v.missing : null;
    },
    // Lowest bank, weighted by the phase of the game (bank.ts).
    thrifty: (r) => {
      const b = facts.get(r.profileId)?.averageBank;
      return long && b !== null && b !== undefined ? -b : null;
    },
    // Towers and keeps, then stone walls.
    defender: (r) => {
      const d = playerDefenses(players.get(r.profileId)!).built;
      const v = d.tower.length + 2 * d.keep.length + d.stone.length / 10;
      return v >= 2 ? v : null;
    },
    // Fewest villagers lost in a long game.
    survivor: (r) => (long ? -r.villagersLost : null),
  };
  const shown: Partial<Record<Measured, (v: number) => number>> = {
    scout: (v) => -v,
    pioneer: (v) => -v,
    steady: (v) => -v,
    thrifty: (v) => -v,
    survivor: (v) => -v,
  };
  const value = (k: Measured, v: number) => Math.round((shown[k]?.(v) ?? v) * 10) / 10;
  const kinds = Object.keys(measure) as Measured[];
  const scores = new Map(kinds.map((k) => [k, rows.map((r) => ({ r, v: measure[k](r) })).filter((x): x is { r: ScoreRow; v: number } => x.v !== null)]));

  for (const k of kinds) {
    const list = scores.get(k)!;
    if (list.length < 2) continue;
    const top = Math.max(...list.map((x) => x.v));
    // Nobody stands out when everyone is tied (all 0 villagers lost, for example).
    if (list.every((x) => x.v === top)) continue;
    for (const x of list) if (x.v === top) out.get(x.r.profileId)!.push({ id: k, value: value(k, x.v), best: true });
  }

  // Cav enjoyer: a threshold title, not a ranking (only cavalry, above 90 % of the army trained).
  for (const r of rows) {
    const c = cavalryShare(players.get(r.profileId)!);
    if (c.units >= CAV_MIN_UNITS && c.share > CAV_SHARE) out.get(r.profileId)!.push({ id: "cav", value: Math.round(c.share * 100), best: true });
  }

  // Strong point for the others: the title where they come closest to the best (0 = the worst, 1 = the best).
  for (const r of rows) {
    if (out.get(r.profileId)!.length) continue;
    let pick: { k: Measured; closeness: number; v: number } | null = null;
    for (const k of kinds) {
      const list = scores.get(k)!;
      const me = list.find((x) => x.r === r);
      if (!me || list.length < 2) continue;
      const vs = list.map((x) => x.v);
      const hi = Math.max(...vs);
      const lo = Math.min(...vs);
      if (hi === lo) continue;
      const closeness = (me.v - lo) / (hi - lo);
      if (!pick || closeness > pick.closeness) pick = { k, closeness, v: me.v };
    }
    out.get(r.profileId)!.push(pick ? { id: pick.k, value: value(pick.k, pick.v), best: false } : { id: "support", value: r.gathered, best: false });
  }
  return out;
}
