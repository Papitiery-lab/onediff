import learnsets from "./data/learnsets.json";
import { ITEMS, MOVES, NATURES, speciesById, toId, type Species, type Stat } from "./dex";
import { emptyPoints, MAX_PER_STAT, MAX_POINTS } from "./showdown";
import type { MonMeta } from "./stats/smogon";

/** The usual set of a Pokémon: what most players run, from the monthly ranked statistics, or a sensible default. */
export type Preset = { item: string; ability: string; nature: string; points: Record<Stat, number>; moves: string[]; from: "meta" | "default" };

const ORDER: Stat[] = ["hp", "atk", "def", "spa", "spd", "spe"];

/** "Adamant:2/32/0/0/0/32" → nature and points. */
export function parseSpread(spread: string): { nature: string; points: Record<Stat, number> } | null {
  const [nature, pts] = spread.split(":");
  const n = pts?.split("/").map(Number);
  if (!(nature in NATURES) || !n || n.length !== 6 || n.some((x) => !Number.isFinite(x))) return null;
  const points = emptyPoints();
  ORDER.forEach((k, i) => (points[k] = Math.max(0, Math.min(MAX_PER_STAT, n[i]))));
  return { nature, points };
}

const damaging = (id: string) => MOVES[id] && MOVES[id].cat !== "Status";

export function defaultPreset(sp: Species): Preset {
  const [, atk, , spa] = sp.stats;
  const physical = atk >= spa;
  const points = emptyPoints();
  points[physical ? "atk" : "spa"] = MAX_PER_STAT;
  points.spe = MAX_PER_STAT;
  points.hp = MAX_POINTS - 2 * MAX_PER_STAT;
  const pool = ((learnsets as Record<string, string[]>)[sp.id] ?? []).filter(damaging);
  const score = (id: string) => MOVES[id].bp * (sp.types.includes(MOVES[id].type) ? 1.5 : 1) * ((MOVES[id].cat === "Physical") === physical ? 1 : 0.6) * (MOVES[id].varBp ? 0.3 : 1);
  const moves = [...pool].sort((a, b) => score(b) - score(a)).filter((id, i, all) => all.findIndex((x) => MOVES[x].type === MOVES[id].type) === i).slice(0, 4);
  return { item: "", ability: sp.abilities[0], nature: physical ? "Adamant" : "Modest", points, moves, from: "default" };
}

/** The most used item, ability, spread and attacks of the ranked ladder. Falls back to the default for what is missing. */
export function presetFromMeta(sp: Species, m: MonMeta | undefined, opts: { support?: boolean } = {}): Preset {
  const base = defaultPreset(sp);
  if (!m) return base;
  const item = m.items.map(([n]) => toId(n)).find((id) => ITEMS[id]) ?? "";
  const ability = m.abilities.map(([n]) => n).find((n) => sp.abilities.includes(n)) ?? base.ability;
  const spread = m.spreads.map(([n]) => parseSpread(n)).find(Boolean);
  // The calculator wants attacks only; a battle wants the real set, Trick Room, Protect and Fake Out included.
  const moves = m.moves.map(([n]) => toId(n)).filter(opts.support ? (id) => !!MOVES[id] : damaging).slice(0, 4);
  const filled = [...moves, ...base.moves.filter((x) => !moves.includes(x))].slice(0, 4);
  return { item, ability, nature: spread?.nature ?? base.nature, points: spread?.points ?? base.points, moves: filled, from: "meta" };
}

export const presetFor = (id: string, m: MonMeta | undefined): Preset | null => {
  const sp = speciesById(id);
  return sp ? presetFromMeta(sp, m) : null;
};
