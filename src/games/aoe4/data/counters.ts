import { tl, lz } from "@/i18n/analysis-lang";
import { cacheLife } from "next/cache";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { DATA_CIVS } from "./civs";
import { dataKey, iconKey } from "./names";
import { applyPatchFixes } from "@/games/aoe4/data/patch-fixes";

/**
 * Counter matrix for Age of Empires IV land units, from the game data published by
 * https://data.aoe4world.com (units/all-unified.json).
 *
 * Unit keys follow itemKey() in analysis/game.ts: the data.aoe4world id with "-" → "_"
 * ("man-at-arms" → "man_at_arms"), no age or civilization suffix. Icon keys that differ from
 * the data id ("volva", "horse_archer" for the Jin) go through the names dictionary (names.ts).
 *
 * Model (simple and explainable, not a fight simulator):
 * - damage per hit = weapon damage + bonus damage against the target's classes − the target's
 *   armour of the same type (melee or ranged), at least 1; the unit uses its best melee or
 *   ranged weapon against that target (torches and siege weapons are left out);
 * - for equal resources, a group's strength is dps × hit points ÷ cost² (Lanchester's square law);
 * - edge of A over B = strength of A against B ÷ strength of B against A (> 1: A wins the trade);
 * - ranged units get free volleys and can kite: ×3 against melee infantry, ×1.2 against melee
 *   cavalry, which closes the gap fast (a rule of thumb, tuned so the classic counters come out);
 * - a candidate's score is the geometric mean of its edge over every enemy unit, weighted by how
 *   many of each were produced.
 * Range, speed, micro and upgrades are ignored.
 */

export type DataModifier = {
  property: string;
  target: { class?: string[][] };
  effect: string;
  value: number;
};
export type DataWeapon = { id?: string; attribName?: string; type: string; damage: number; speed: number; burst?: { count?: number }; modifiers?: DataModifier[] };

/**
 * Charge weapons (the lance of iron pagodas, keshiks, cataphracts, mounted samurai…): one hit when the
 * charge lands, listed by data.aoe4world with a 0.5 s "speed". Taken as a normal weapon, it made these
 * units hit 4 to 5 times harder than they do (Martin, 13/12: French knights lost every fight to Jin
 * cavalry). Fights use the sustained weapon only; the army battle adds the charge on its own.
 */
export const isChargeWeapon = (w: { id?: string; attribName?: string }) => /charge/i.test(w.attribName ?? "") || /charge/i.test(w.id ?? "");

/** Thrown or braced weapons used now and then, not as the unit's normal attack (Donso javelin, Earl's Guard dagger, spearwall…). */
const OCCASIONAL = /spearwall|_brace_|throw/i;
const THROWN = /^(javelin|dagger|throwing-axe)$/;

/**
 * The weapons a unit fights with, as the simulators and matchups use them (audit of 13/12):
 * - no charge weapon (isChargeWeapon);
 * - no braced or occasional thrown weapon (spearwall, the Donso's javelin, the Earl's Guard dagger, the
 *   Riddari's throwing axe…), and no secondary ranged weapon faster than 0.8 s on a melee unit
 *   (levy samurai bow): data.aoe4world lists them like normal weapons, so they doubled the damage;
 * - one weapon per type, the first listed: the others are tech upgrades (Ulfberht sword, kilij,
 *   rhomphaia…), and the simulators assume no unique technology, like the blacksmith alone.
 */
export function combatWeapons<W extends { id?: string; attribName?: string; type: string; speed: number }>(weapons: W[] | undefined): W[] {
  const usable = (weapons ?? []).filter((w) => COMBAT.has(w.type) && w.speed > 0 && !isChargeWeapon(w));
  const meleeFirst = usable[0]?.type === "melee";
  const out: W[] = [];
  for (const w of usable) {
    if (out.some((o) => o.type === w.type)) continue;
    // A unit's only weapon stays, even thrown (the Serjeant fights with its axes).
    if (w !== usable[0] && (OCCASIONAL.test(w.attribName ?? "") || OCCASIONAL.test(w.id ?? ""))) continue;
    if (meleeFirst && w.type === "ranged" && (THROWN.test(w.id ?? "") || w.speed < 0.8)) continue;
    out.push(w);
  }
  return out;
}

/** Projectiles per attack (Zhuge Nu 3 bolts, Akinji 2.25 arrows…): damage counts once per projectile. */
export const burstOf = (w: { burst?: { count?: number } }) => Math.max(1, w.burst?.count ?? 1);
export type DataVariation = {
  id: string;
  baseId: string;
  name: string;
  age: number;
  civs: string[];
  classes: string[];
  costs?: { total: number };
  hitpoints?: number;
  weapons?: DataWeapon[];
  armor?: { type: string; value: number }[];
  producedBy?: string[];
};
export type DataUnit = { id: string; name: string; variations: DataVariation[] };

/** Opposing composition: unit key → number produced. */
export type Composition = Record<string, number>;

export type CounterInput = {
  /** Enemy units, weighted by number produced. Villagers and unknown keys are ignored. */
  enemy: Composition;
  /** Your civilization, as a data.aoe4world code ("fr") or an aoe4world slug ("french"). */
  civ: string;
  /** Current age, 1 to 4. */
  age: number;
  /** Opponent civilization (code or slug), to use their exact unit stats. Optional. */
  enemyCiv?: string;
  /** Number of suggestions. Default 5. */
  limit?: number;
};

export type CounterMatch = { enemy: string; enemyName: string; edge: number };

export type CounterSuggestion = {
  key: string;
  name: string;
  /** > 1: wins the trade against this composition for the same resources; 2 = twice as efficient. */
  score: number;
  /** Short French explanation: bonus damage, armour. */
  reason: string;
  /** Edge against each enemy unit, strongest first. */
  against: CounterMatch[];
};

const SLUG_TO_CODE: Record<string, string> = Object.fromEntries(Object.entries(DATA_CIVS).map(([code, slug]) => [slug, code]));

export const unitKey = (dataId: string) => dataId.replace(/-/g, "_");
const civCode = (civ?: string) => (civ ? (SLUG_TO_CODE[civ] ?? civ) : undefined);

const COMBAT = new Set(["melee", "ranged"]);

// Technical classes such as "find_non_siege_land_military" must not be split into "siege".
const TECHNICAL = /^(find_|included_by_|annihilation)|(^|_)non_/;

/** Class tokens: "infantry_light" also counts as "infantry" and "light". */
function tokens(v: DataVariation): Set<string> {
  const t = new Set<string>();
  for (const c of v.classes) {
    if (TECHNICAL.test(c)) continue;
    t.add(c);
    for (const p of c.split("_")) t.add(p);
  }
  return t;
}

const isCombatUnit = (v: DataVariation) =>
  v.classes.includes("land_military") &&
  !v.classes.includes("siege") &&
  (v.hitpoints ?? 0) > 0 &&
  (v.costs?.total ?? 0) > 0 &&
  (v.weapons ?? []).some((w) => COMBAT.has(w.type));

type Hit = { dps: number; bonus: number; weapon: string };

/** Best melee or ranged damage per second of `a` against `b`. */
function hit(a: DataVariation, b: DataVariation, bTokens: Set<string>): Hit {
  let best: Hit = { dps: 0, bonus: 0, weapon: "melee" };
  for (const w of combatWeapons(a.weapons)) {
    let bonus = 0;
    for (const m of w.modifiers ?? []) {
      if (m.effect !== "change" || m.property !== `${w.type}Attack`) continue;
      const groups = m.target.class ?? [];
      if (groups.some((g) => g.every((c) => bTokens.has(c)))) bonus += m.value;
    }
    const armor = (b.armor ?? []).find((x) => x.type === w.type)?.value ?? 0;
    const dps = (burstOf(w) * Math.max(1, w.damage + bonus - armor)) / w.speed;
    if (dps > best.dps) best = { dps, bonus, weapon: w.type };
  }
  return best;
}

const strength = (dps: number, v: DataVariation) => (dps * v.hitpoints!) / v.costs!.total ** 2;

const isRanged = (h: Hit) => h.weapon === "ranged";
/** Free volleys and kiting of a ranged unit against a melee one. */
function rangeFactor(hitA: Hit, hitB: Hit, b: DataVariation): number {
  if (!isRanged(hitA) || isRanged(hitB)) return 1;
  return b.classes.includes("cavalry") ? 1.2 : 3;
}

/** Edge of `a` over `b` for the same resources (> 1: `a` wins). */
export function edge(a: DataVariation, b: DataVariation): { edge: number; hitA: Hit; hitB: Hit } {
  const hitA = hit(a, b, tokens(b));
  const hitB = hit(b, a, tokens(a));
  const sA = strength(hitA.dps, a) * rangeFactor(hitA, hitB, b);
  const sB = strength(hitB.dps, b) * rangeFactor(hitB, hitA, a);
  return { edge: sB > 0 ? sA / sB : 10, hitA, hitB };
}

/** Strongest variation of each unit available by `age` (to `civ`, or to anyone when no civ). */
export function availableUnits(units: DataUnit[], age: number, civ?: string): Map<string, DataVariation> {
  const code = civCode(civ);
  const out = new Map<string, DataVariation>();
  for (const u of units) {
    let pick: DataVariation | undefined;
    for (const v of u.variations) {
      if (v.age > age || (code && !v.civs.includes(code))) continue;
      if (!pick || v.age > pick.age) pick = v;
    }
    if (pick) out.set(unitKey(u.id), pick);
  }
  return out;
}

const ARMOR_FR: Record<string, string> = lz(() => ({ melee: tl("au corps à corps", "in melee"), ranged: tl("à distance", "at range") }));

function reasonFor(c: DataVariation, main: { v: DataVariation; hitC: Hit; hitE: Hit }): string {
  const parts: string[] = [];
  if (main.hitC.bonus > 0) parts.push(tl(`+${main.hitC.bonus} dégâts bonus contre ${main.v.name}`, `+${main.hitC.bonus} bonus damage against ${main.v.name}`));
  const armor = (c.armor ?? []).find((a) => a.type === main.hitE.weapon)?.value ?? 0;
  if (armor > 0) parts.push(tl(`armure ${ARMOR_FR[main.hitE.weapon] ?? main.hitE.weapon} ${armor} face à ses attaques`, `${ARMOR_FR[main.hitE.weapon] ?? main.hitE.weapon} ${armor} armor against its attacks`));
  if (!parts.length) parts.push(tl(`meilleur rapport dégâts, PV et coût face à ${main.v.name}`, `best damage, HP and cost ratio against ${main.v.name}`));
  return parts.join(", ");
}

/**
 * Best units to counter an enemy composition, from your civilization at your age.
 * Pure: give it the data.aoe4world units (see getUnits()).
 */
export function counterUnits(units: DataUnit[], input: CounterInput): CounterSuggestion[] {
  const { enemy, civ, age, enemyCiv, limit = 5 } = input;
  const mine = availableUnits(units, age, civ);
  const theirs = availableUnits(units, age, enemyCiv);
  const anyone = enemyCiv ? availableUnits(units, age) : theirs;

  const foes: { key: string; v: DataVariation; weight: number }[] = [];
  for (const [rawKey, count] of Object.entries(enemy)) {
    const key = dataKey(rawKey, enemyCiv);
    const v = theirs.get(key) ?? anyone.get(key);
    if (v && count > 0 && isCombatUnit(v)) foes.push({ key: rawKey, v, weight: count });
  }
  const total = foes.reduce((s, f) => s + f.weight, 0);
  if (!total) return [];

  const suggestions: CounterSuggestion[] = [];
  for (const [key, c] of mine) {
    if (!isCombatUnit(c)) continue;
    let logSum = 0;
    let main: { v: DataVariation; hitC: Hit; hitE: Hit; w: number } | undefined;
    const against: CounterMatch[] = [];
    for (const f of foes) {
      const r = edge(c, f.v);
      logSum += f.weight * Math.log(r.edge);
      against.push({ enemy: f.key, enemyName: f.v.name, edge: round(r.edge) });
      if (!main || f.weight > main.w) main = { v: f.v, hitC: r.hitA, hitE: r.hitB, w: f.weight };
    }
    suggestions.push({
      key: iconKey(key, civ),
      name: c.name,
      score: round(Math.exp(logSum / total)),
      reason: reasonFor(c, main!),
      against: against.sort((a, b) => b.edge - a.edge),
    });
  }
  return suggestions.sort((a, b) => b.score - a.score).slice(0, limit);
}

const round = (n: number) => Math.round(n * 100) / 100;

type Trimmed = DataUnit[];

/** data.aoe4world units, trimmed to what counterUnits() needs, cached for days. */
export async function getUnits(): Promise<Trimmed> {
  "use cache: remote";
  cacheLife("days");
  const res = await fetch("https://data.aoe4world.com/units/all-unified.json", { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
  const data = applyPatchFixes(((await res.json()) as { data: DataUnit[] }).data);
  return data
    .map((u) => ({
      id: u.id,
      name: u.name,
      variations: u.variations.filter(isCombatUnit).map((v) => ({
        id: v.id, baseId: v.baseId, name: v.name, age: v.age, civs: v.civs, classes: v.classes,
        costs: v.costs && { total: v.costs.total }, hitpoints: v.hitpoints, armor: v.armor,
        weapons: combatWeapons(v.weapons).map((w) => ({
          type: w.type, damage: w.damage, speed: w.speed, burst: w.burst,
          modifiers: w.modifiers?.map((m) => ({ property: m.property, target: m.target, effect: m.effect, value: m.value })),
        })),
      })),
    }))
    .filter((u) => u.variations.length > 0);
}

/**
 * Costs of EVERY unit (villagers, monks, siege, boats, scouts…), not only the land fighters getUnits() keeps.
 * The resource split needs them: with the trimmed list, any unit missing here counted as "buildings, techs" (Martin, 10/12).
 */
export async function getUnitCosts(): Promise<DataUnit[]> {
  "use cache: remote";
  cacheLife("days");
  const res = await fetch("https://data.aoe4world.com/units/all-unified.json", { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
  const data = applyPatchFixes(((await res.json()) as { data: DataUnit[] }).data);
  return data
    .map((u) => ({
      id: u.id,
      name: u.name,
      variations: u.variations
        .filter((v) => (v.costs?.total ?? 0) > 0)
        .map((v) => ({ id: v.id, baseId: v.baseId, name: v.name, age: v.age, civs: v.civs, classes: v.classes, costs: { total: v.costs!.total } })),
    }))
    .filter((u) => u.variations.length > 0);
}
