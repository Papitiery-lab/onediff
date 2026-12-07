import { cacheLife } from "next/cache";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { frenchName } from "../data/catalog";
import type { Resource } from "./production";
import { applyPatchFixes } from "@/games/aoe4/data/patch-fixes";

/**
 * Villager gather rates per minute, from the civilization, the food source, the distance to the
 * drop-off and the economic technologies researched.
 *
 * - Base rates while gathering (resources per second) come from the game, as listed on the
 *   Age of Empires wiki (Resource (Age of Empires IV)): 0.75 for farms, sheep, wood, gold and
 *   stone, 0.825 for deer, 0.69 for berries (0.8625 for Abbasids, Ayyubids and Delhi), 0.63 for
 *   Knights Templar wood.
 * - Technology effects (multipliers, carry capacity, villager speed) come from
 *   data.aoe4world.com (technologies/all-unified.json).
 * - Walking to the drop-off is modelled simply: a villager fills its load (10 by default), walks
 *   there and back at its speed (1.125 tiles/s), then starts again. Efficiency = gathering time
 *   ÷ (gathering time + walking time). It is how a wheelbarrow helps.
 */

export type FoodSource = "farm" | "sheep" | "berry" | "hunt" | "boar";
export const FOOD_SOURCES: { id: FoodSource; label: string; labelEn: string }[] = [
  { id: "farm", label: "Fermes", labelEn: "Farms" },
  { id: "sheep", label: "Moutons", labelEn: "Sheep" },
  { id: "berry", label: "Baies", labelEn: "Berries" },
  { id: "hunt", label: "Chasse (cerfs)", labelEn: "Hunt (deer)" },
  // Boars gather like any hunt (same rate and upgrades); each one holds more food.
  { id: "boar", label: "Sangliers", labelEn: "Boars" },
];

export const DISTANCES = [
  { id: "pres", label: "Juste à côté (2 cases)", labelEn: "Right next to it (2 tiles)", tiles: 2 },
  { id: "moyen", label: "Un peu loin (5 cases)", labelEn: "A bit far (5 tiles)", tiles: 5 },
  { id: "loin", label: "Loin (8 cases)", labelEn: "Far (8 tiles)", tiles: 8 },
] as const;
export type DistanceId = (typeof DISTANCES)[number]["id"];

type RateKey = "food" | "farm" | "berry" | "hunt" | "wood" | "gold" | "stone";
export type EcoTech = {
  id: string;
  name: string;
  age: number;
  civs: string[];
  /** Gather rate multipliers by kind of resource. */
  mult: Partial<Record<RateKey, number>>;
  /** Extra carry capacity. */
  carry: number;
  /** Villager speed multiplier. */
  speed: number;
};

const BASE_CARRY = 10;
const BASE_SPEED = 1.125;

const BASE: Record<Exclude<RateKey, "food">, number> = { farm: 0.75, berry: 0.69, hunt: 0.825, wood: 0.75, gold: 0.75, stone: 0.75 };
const SHEEP = 0.75;
const BERRY_CIVS = new Set(["ab", "ay", "de"]);

/** Raw gather rate per second while working, before technologies. */
export function baseRate(resource: Resource, civ: string, food: FoodSource): number {
  if (resource === "food") {
    if (food === "sheep") return SHEEP;
    if (food === "berry") return BERRY_CIVS.has(civ) ? 0.8625 : BASE.berry;
    return BASE[food === "boar" ? "hunt" : food];
  }
  if (resource === "wood") return civ === "kt" ? 0.63 : BASE.wood;
  // Byproducts (see gatherRates): they ride on another resource, so their own base is never used.
  if (resource === "oliveoil") return BASE.farm;
  if (resource === "silver") return BASE.gold;
  return BASE[resource];
}

export type RateDetail = {
  /** Resources per villager per minute, walking included. */
  perMinute: number;
  /** Rate while gathering, per second, technologies included. */
  working: number;
  /** Share of the time spent gathering (the rest is walking). */
  efficiency: number;
};

/** Share of the Food gathered at an Olive Grove that comes as Olive Oil (Byzantines). */
export const OLIVE_OIL_SHARE = 0.15;
/** Share of the gold (or stone) mined that comes as Silver (Macedonian Dynasty). */
export const SILVER_SHARE = 0.4;
const scaled = (r: RateDetail, k: number): RateDetail => ({ ...r, perMinute: r.perMinute * k, working: r.working * k });

export function gatherRates(
  civ: string,
  techs: EcoTech[],
  { food = "farm", distance = "pres" }: { food?: FoodSource; distance?: DistanceId } = {},
): Record<Resource, RateDetail> {
  const carry = BASE_CARRY + techs.reduce((s, t) => s + t.carry, 0);
  const speed = BASE_SPEED * techs.reduce((s, t) => s * t.speed, 1);
  const tiles = DISTANCES.find((d) => d.id === distance)?.tiles ?? 2;
  const mult = (k: RateKey) => techs.reduce((s, t) => s * (t.mult[k] ?? 1), 1);
  const out = {} as Record<Resource, RateDetail>;
  for (const r of ["food", "wood", "gold", "stone"] as const) {
    let m = 1;
    if (r === "food") m = mult("food") * (food === "farm" ? mult("farm") : food === "berry" ? mult("berry") : food === "hunt" || food === "boar" ? mult("hunt") : 1);
    else m = mult(r);
    const working = baseRate(r, civ, food) * m;
    // Farms sit next to a mill or a town center: half the walk.
    const walk = ((r === "food" && food === "farm" ? Math.min(tiles, 2) / 2 : tiles) * 2) / speed;
    const fill = carry / working;
    const efficiency = fill / (fill + walk);
    out[r] = { perMinute: working * efficiency * 60, working, efficiency };
  }
  // Civilization resources are byproducts of a villager at work (checked in the game data, patch 17.1):
  // Byzantine villagers at an Olive Grove gather Olive Oil equal to 15 % of the Food they gather;
  // Macedonian villagers on gold or stone also mine Silver equal to 40 % of what they extract.
  out.oliveoil = scaled(out.food, OLIVE_OIL_SHARE);
  out.silver = scaled(out.gold, SILVER_SHARE);
  return out;
}

const PROPS: Record<string, RateKey> = {
  foodGatherRate: "food",
  farmGatherRate: "farm",
  berryGatherRate: "berry",
  huntGatherRate: "hunt",
  woodGatherRate: "wood",
  goldGatherRate: "gold",
  stoneGatherRate: "stone",
};

type RawEffect = { property: string; select?: { id?: string[] }; effect: string; value: number };
type RawTech = { id: string; name: string; variations: { age: number; civs: string[]; effects?: RawEffect[] }[] };

/** Turns data.aoe4world technologies into villager economy upgrades (pure, for tests). */
export function toEcoTechs(data: RawTech[]): EcoTech[] {
  const out: EcoTech[] = [];
  for (const t of data) {
    const byAge = new Map<number, EcoTech>();
    for (const v of t.variations) {
      const tech: EcoTech = { id: t.id, name: t.name, age: v.age, civs: [], mult: {}, carry: 0, speed: 1 };
      let useful = false;
      for (const e of v.effects ?? []) {
        if (!e.select?.id?.includes("villager")) continue;
        const key = PROPS[e.property];
        if (key && e.effect === "multiply") {
          tech.mult[key] = (tech.mult[key] ?? 1) * e.value;
          useful = true;
        } else if (e.property === "carryCapacity" && e.effect === "change" && e.value <= 20) {
          tech.carry += e.value;
          useful = true;
        } else if (e.property === "moveSpeed" && e.effect === "multiply") {
          tech.speed *= e.value;
        }
      }
      if (!useful) continue;
      const seen = byAge.get(v.age);
      if (seen) seen.civs.push(...v.civs);
      else byAge.set(v.age, { ...tech, civs: [...v.civs] });
    }
    out.push(...byAge.values());
  }
  return out;
}

export async function getEcoTechs(): Promise<EcoTech[]> {
  "use cache: remote";
  cacheLife("days");
  const res = await fetch("https://data.aoe4world.com/technologies/all-unified.json", { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
  const data = applyPatchFixes(((await res.json()) as { data: RawTech[] }).data);
  return toEcoTechs(data).map((t) => ({ ...t, name: frenchName("technologies", t.id, t.name) }));
}

/** Economy upgrades a civilization can research by an age, oldest first. */
export const ecoTechsFor = (techs: EcoTech[], civ: string, age: number) =>
  techs.filter((t) => t.civs.includes(civ) && t.age <= age).sort((a, b) => a.age - b.age || a.name.localeCompare(b.name, "fr"));

/** Income per minute from villagers on each resource. */
export const income = (villagers: Record<Resource, number>, rates: Record<Resource, RateDetail>) =>
  Object.fromEntries(Object.entries(villagers).map(([r, n]) => [r, n * rates[r as Resource].perMinute])) as Record<Resource, number>;
