import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { isMilitary } from "./army";
import { computeFacts } from "./aoe4";
import type { CostOf } from "./economy";
import { itemKey } from "./game";
import { impactPoints, mvp } from "./mvp";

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
};

const isVillager = (key: string) => /^(mounted_)?villager$/.test(key);

function villagersLost(p: SummaryPlayer): number {
  return p.buildOrder.filter((b) => b.type === "Unit" && isVillager(itemKey(b.icon))).reduce((n, b) => n + b.destroyed.length, 0);
}

export function scoreboard(summary: GameSummary): ScoreRow[] {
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
    };
  });
}

/* ------------------------------------------------------------------ curves */

export const CURVES = ["total", "military", "economy", "technology", "society", "army"] as const;
export type Curve = (typeof CURVES)[number];

export type PlayerCurves = { profileId: number; name: string; team: number } & Record<Curve, number[]>;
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
        total: pick("total"),
        military: pick("military"),
        economy: pick("economy"),
        technology: pick("technology"),
        society: pick("society"),
        army: costOf ? armyValueAt(p, longest, costOf) : [],
      };
    }),
  };
}

/* ------------------------------------------------------------------ statuses */

/** End-of-game statuses, one per player, every one of them a strength. */
export const STATUSES = ["mvp", "general", "raider", "butcher", "steward", "scholar", "builder", "wall", "pioneer", "support"] as const;
export type StatusId = (typeof STATUSES)[number];
export type EndStatus = { id: StatusId; value: number };

export function endStatuses(summary: GameSummary): Map<number, EndStatus> {
  const rows = scoreboard(summary);
  const impact = new Map(impactPoints(summary).map((x) => [x.profileId, x]));
  const out = new Map<number, EndStatus>();
  if (rows.length < 2) return out;

  const best = mvp(summary);
  if (best) out.set(best.profileId, { id: "mvp", value: best.points });

  const firstCastle = Math.min(...rows.map((r) => r.castleAt ?? Infinity));
  // What each status measures; higher is better. Shares of the game's best decide who gets which.
  const measure: Record<Exclude<StatusId, "mvp" | "support">, (r: ScoreRow) => number> = {
    general: (r) => r.scores.military,
    raider: (r) => impact.get(r.profileId)?.villagersKilled ?? 0,
    butcher: (r) => r.kills,
    steward: (r) => r.gathered,
    scholar: (r) => r.scores.technology,
    builder: (r) => r.scores.society,
    wall: (r) => (r.kills >= 10 && r.kills >= r.losses ? r.kills / Math.max(1, r.losses) : 0),
    pioneer: (r) => (r.castleAt !== null && r.castleAt === firstCastle ? 1 : 0),
  };
  const kinds = Object.keys(measure) as (keyof typeof measure)[];
  const top = Object.fromEntries(kinds.map((k) => [k, Math.max(0, ...rows.map(measure[k]))])) as Record<(typeof kinds)[number], number>;

  const used = new Set<StatusId>(["mvp"]);
  for (;;) {
    let pick: { row: ScoreRow; kind: (typeof kinds)[number]; share: number } | null = null;
    for (const row of rows) {
      if (out.has(row.profileId)) continue;
      for (const kind of kinds) {
        if (used.has(kind) || top[kind] <= 0) continue;
        const share = measure[kind](row) / top[kind];
        if (share > 0 && (!pick || share > pick.share)) pick = { row, kind, share };
      }
    }
    if (!pick) break;
    used.add(pick.kind);
    const value = pick.kind === "pioneer" ? (pick.row.castleAt ?? 0) : measure[pick.kind](pick.row);
    out.set(pick.row.profileId, { id: pick.kind, value: Math.round(value * 10) / 10 });
  }
  for (const r of rows) if (!out.has(r.profileId)) out.set(r.profileId, { id: "support", value: r.gathered });
  return out;
}
