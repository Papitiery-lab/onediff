import { cacheLife } from "next/cache";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { frenchName, type Kind } from "../data/catalog";
import { applyPatchFixes } from "@/games/aoe4/data/patch-fixes";

/**
 * Technology tree of one civilization: what each building produces or researches, age by
 * age, from the game data of https://data.aoe4world.com (units, buildings and technologies,
 * all-unified.json, MIT licence). Names go through the names dictionary (French official
 * names, English kept for the other language).
 */

export type TreeKind = "unit" | "technology" | "building";
export type TreeCosts = { food: number; wood: number; gold: number; stone: number; oliveoil?: number; time: number };
export type TreeItem = {
  id: string;
  kind: TreeKind;
  name: string;
  nameEn: string;
  icon: string;
  age: number;
  costs: TreeCosts | null;
  /** Only this civilization (or a handful of variants of it) has it. */
  unique: boolean;
  /** Encyclopedia link. */
  href: string;
};
export type TreeColumn = { building: TreeItem; landmark: boolean; byAge: TreeItem[][] };
export type TechTree = { civ: string; columns: TreeColumn[]; buildings: TreeItem[][] };

type RawVariation = {
  id: string;
  baseId: string;
  name: string;
  age: number;
  civs: string[];
  unique?: boolean;
  classes?: string[];
  displayClasses?: string[];
  costs?: Partial<TreeCosts> & { total?: number };
  producedBy?: string[];
  icon?: string;
};
type RawEntity = { id: string; name: string; variations: RawVariation[] };
export type RawData = { units: RawEntity[]; buildings: RawEntity[]; technologies: RawEntity[] };

const KIND_PATH: Record<TreeKind, Kind> = { unit: "unites", technology: "technologies", building: "batiments" };

// Usual reading order of the main buildings; landmarks and the rest come after.
const ORDER = [
  "town-center", "capital-town-center", "mill", "lumber-camp", "mining-camp", "dock", "barracks", "archery-range",
  "stable", "siege-workshop", "blacksmith", "market", "monastery", "university", "keep",
];

function toItem(kind: TreeKind, e: RawEntity, vars: RawVariation[], civ: string, translate: boolean): TreeItem {
  const first = vars.reduce((a, b) => (b.age < a.age ? b : a));
  const c = first.costs;
  const nameEn = first.name ?? e.name;
  return {
    id: e.id,
    kind,
    name: translate ? frenchName(KIND_PATH[kind], e.id, nameEn) : nameEn,
    nameEn,
    icon: first.icon ?? "",
    age: first.age,
    costs: c && (c.total ?? 0) > 0
      ? { food: c.food ?? 0, wood: c.wood ?? 0, gold: c.gold ?? 0, stone: c.stone ?? 0, oliveoil: c.oliveoil ?? 0, time: c.time ?? 0 }
      : null,
    // Flagged unique by the game, or shared by three civilizations at most (variants of one civ).
    unique: vars.some((v) => v.unique) || new Set(e.variations.flatMap((v) => v.civs)).size <= 3,
    href: `/aoe4/encyclopedie/${KIND_PATH[kind]}/${e.id}`,
  };
}

const isLandmark = (v: RawVariation) => (v.classes ?? []).some((c) => c === "landmark" || c === "wonder");

/** Pure: builds the tree of `civ` (a data.aoe4world code such as "fr"). */
export function buildTree(raw: RawData, civ: string, { translate = true } = {}): TechTree {
  const mine = (e: RawEntity) => e.variations.filter((v) => v.civs.includes(civ));

  const buildingVars = new Map<string, RawVariation[]>();
  const buildingItems = new Map<string, TreeItem>();
  for (const b of raw.buildings) {
    const vars = mine(b);
    if (!vars.length) continue;
    buildingVars.set(b.id, vars);
    buildingItems.set(b.id, toItem("building", b, vars, civ, translate));
  }

  const byBuilding = new Map<string, TreeItem[]>();
  for (const [kind, list] of [["unit", raw.units], ["technology", raw.technologies]] as const) {
    for (const e of list) {
      const vars = mine(e);
      if (!vars.length) continue;
      const item = toItem(kind, e, vars, civ, translate);
      const producers = new Set(vars.flatMap((v) => v.producedBy ?? []));
      for (const p of producers) {
        if (!buildingItems.has(p)) continue;
        const arr = byBuilding.get(p) ?? [];
        arr.push(item);
        byBuilding.set(p, arr);
      }
    }
  }

  const rank = (id: string) => {
    const i = ORDER.indexOf(id);
    return i === -1 ? 100 : i;
  };
  const columns: TreeColumn[] = [...byBuilding.entries()]
    .map(([id, items]) => {
      const byAge: TreeItem[][] = [[], [], [], []];
      for (const it of items) byAge[Math.min(4, Math.max(1, it.age)) - 1].push(it);
      for (const row of byAge) row.sort((a, b) => Number(a.kind === "technology") - Number(b.kind === "technology") || a.name.localeCompare(b.name, "fr"));
      return { building: buildingItems.get(id)!, landmark: buildingVars.get(id)!.some(isLandmark), byAge };
    })
    .sort((a, b) =>
      Number(a.landmark) - Number(b.landmark) ||
      rank(a.building.id) - rank(b.building.id) ||
      a.building.age - b.building.age ||
      a.building.name.localeCompare(b.building.name, "fr"),
    );

  // Every building the civilization can build, by age (landmarks included).
  const buildings: TreeItem[][] = [[], [], [], []];
  for (const it of buildingItems.values()) buildings[Math.min(4, Math.max(1, it.age)) - 1].push(it);
  for (const row of buildings) row.sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return { civ, columns, buildings };
}

const FILES = { units: "units", buildings: "buildings", technologies: "technologies" } as const;

function trim(e: RawEntity): RawEntity {
  return {
    id: e.id,
    name: e.name,
    variations: e.variations.map((v) => ({
      id: v.id, baseId: v.baseId, name: v.name, age: v.age, civs: v.civs, unique: v.unique,
      classes: (v.classes ?? []).filter((c) => c === "landmark" || c === "wonder"),
      costs: v.costs, producedBy: v.producedBy, icon: v.icon,
    })),
  };
}

/** The three data files, trimmed to what the tree needs, cached for days. */
export async function getTreeData(): Promise<RawData> {
  "use cache";
  cacheLife("days");
  const load = async (file: string) => {
    const res = await fetch(`https://data.aoe4world.com/${file}/all-unified.json`, { cache: "no-store", headers: AOE4WORLD_HEADERS });
    if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
    return applyPatchFixes(((await res.json()) as { data: RawEntity[] }).data).map(trim);
  };
  const [units, buildings, technologies] = await Promise.all([load(FILES.units), load(FILES.buildings), load(FILES.technologies)]);
  return { units, buildings, technologies };
}

export async function getTechTree(civ: string): Promise<TechTree> {
  "use cache";
  cacheLife("days");
  return buildTree(await getTreeData(), civ);
}
