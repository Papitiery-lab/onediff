import { cacheLife } from "next/cache";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { DATA_CIVS } from "../data/civs";
import { frenchName } from "../data/catalog";
import { applyPatchFixes } from "@/games/aoe4/data/patch-fixes";

/**
 * Land units for the tools (combat simulator, production calculator), from the game data of
 * https://data.aoe4world.com (units/all-unified.json, MIT licence).
 *
 * The file has one variation per civilization and age; identical ones are merged so the
 * cached result stays small.
 */

export type ToolModifier = { classes: string[][]; value: number };
export type ToolWeapon = { type: "melee" | "ranged"; damage: number; speed: number; range: number; modifiers: ToolModifier[] };
export type ToolCosts = { food: number; wood: number; gold: number; stone: number; oliveoil: number; silver?: number; total: number; time: number; popcap: number };

export type ToolUnit = {
  /** data.aoe4world variation id, e.g. "spearman-2". */
  id: string;
  baseId: string;
  /** French name when the game has one. */
  name: string;
  /** The game's English name. */
  nameEn?: string;
  age: number;
  civs: string[];
  classes: string[];
  hitpoints: number;
  armor: { melee: number; ranged: number };
  weapons: ToolWeapon[];
  /** Tiles per second. */
  speed: number;
  costs: ToolCosts;
  producedBy: string[];
  icon: string;
  /** Combat unit (has a melee or ranged weapon), as opposed to a worker or a trader. */
  combat: boolean;
};

type RawWeapon = {
  type: string;
  damage: number;
  speed: number;
  range?: { max: number };
  modifiers?: { property: string; target: { class?: string[][] }; effect: string; value: number }[];
};
type RawVariation = {
  id: string;
  baseId: string;
  name: string;
  age: number;
  civs: string[];
  classes: string[];
  costs?: Partial<ToolCosts>;
  hitpoints?: number;
  weapons?: RawWeapon[];
  armor?: { type: string; value: number }[];
  movement?: { speed: number };
  producedBy?: string[];
  icon?: string;
};

const COMBAT = new Set(["melee", "ranged"]);

export function toToolUnit(v: RawVariation): ToolUnit | null {
  if (!v.classes.includes("land_military") && !v.classes.includes("worker")) return null;
  if (v.classes.includes("siege") || !v.hitpoints || !v.costs?.total) return null;
  const weapons: ToolWeapon[] = (v.weapons ?? [])
    .filter((w) => COMBAT.has(w.type) && w.speed > 0)
    .map((w) => ({
      type: w.type as "melee" | "ranged",
      damage: w.damage,
      speed: w.speed,
      range: w.range?.max ?? 0,
      modifiers: (w.modifiers ?? [])
        .filter((m) => m.effect === "change" && m.property === `${w.type}Attack` && m.target.class?.length)
        .map((m) => ({ classes: m.target.class!, value: m.value })),
    }));
  const armorOf = (t: string) => v.armor?.find((a) => a.type === t)?.value ?? 0;
  const c = v.costs;
  return {
    id: v.id,
    baseId: v.baseId,
    name: frenchName("unites", v.baseId, v.name),
    nameEn: v.name,
    age: v.age,
    civs: v.civs,
    classes: v.classes,
    hitpoints: v.hitpoints,
    armor: { melee: armorOf("melee"), ranged: armorOf("ranged") },
    weapons,
    speed: v.movement?.speed ?? 1,
    costs: {
      food: c.food ?? 0, wood: c.wood ?? 0, gold: c.gold ?? 0, stone: c.stone ?? 0, oliveoil: c.oliveoil ?? 0, silver: c.silver ?? 0,
      total: c.total ?? 0, time: c.time ?? 0, popcap: c.popcap ?? 1,
    },
    producedBy: v.producedBy ?? [],
    icon: v.icon ?? "",
    combat: weapons.length > 0 && v.classes.includes("land_military"),
  };
}

/** Merges variations that only differ by civilization (same id and same numbers). */
export function mergeVariations(units: ToolUnit[]): ToolUnit[] {
  const byStats = new Map<string, ToolUnit>();
  for (const u of units) {
    const { civs, ...rest } = u;
    const key = JSON.stringify(rest);
    const seen = byStats.get(key);
    if (seen) seen.civs = [...new Set([...seen.civs, ...civs])];
    else byStats.set(key, { ...u, civs: [...civs] });
  }
  return [...byStats.values()];
}

export async function getToolUnits(): Promise<ToolUnit[]> {
  "use cache: remote";
  cacheLife("days");
  const res = await fetch("https://data.aoe4world.com/units/all-unified.json", { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
  const data = applyPatchFixes(((await res.json()) as { data: { id: string; variations: RawVariation[] }[] }).data);
  return mergeVariations(data.flatMap((u) => u.variations.map(toToolUnit).filter((x): x is ToolUnit => x !== null)));
}

/** data.aoe4world civ code from a code or an aoe4world slug. */
export const toCivCode = (civ?: string) =>
  civ ? (civ in DATA_CIVS ? civ : Object.keys(DATA_CIVS).find((k) => DATA_CIVS[k] === civ)) : undefined;

/**
 * Units a civilization can field at an age: the strongest variation of each base unit
 * available by then (a spearman in Castle age is the veteran one).
 */
export function unitsFor(units: ToolUnit[], civ: string, age: number, { combatOnly = true } = {}): ToolUnit[] {
  const best = new Map<string, ToolUnit>();
  for (const u of units) {
    if (u.age > age || !u.civs.includes(civ) || (combatOnly && !u.combat)) continue;
    const seen = best.get(u.baseId);
    if (!seen || u.age > seen.age) best.set(u.baseId, u);
  }
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

/**
 * The unit of `options` closest to `target` (a unit of another civ or age): same base unit if
 * there is one, else the one sharing the most classes (a royal knight becomes a lancer for the
 * Chinese, a longbowman an archer).
 */
export function closestUnit(options: ToolUnit[], target: ToolUnit | undefined): ToolUnit | undefined {
  if (!target) return undefined;
  const same = options.find((u) => u.baseId === target.baseId);
  if (same) return same;
  const want = new Set(target.classes);
  const ranged = target.weapons.some((w) => w.type === "ranged");
  let best: ToolUnit | undefined;
  let bestScore = -1;
  for (const u of options) {
    const shared = u.classes.filter((c) => want.has(c)).length;
    const score = shared / (want.size + u.classes.length - shared) + (u.weapons.some((w) => w.type === "ranged") === ranged ? 0.5 : 0);
    if (score > bestScore) [best, bestScore] = [u, score];
  }
  return best;
}
