import { cacheLife } from "next/cache";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { getFrench, KINDS, type Armor, type Costs, type Kind } from "./catalog";
import { resolve } from "./names";
import { applyPatchFixes } from "@/games/aoe4/data/patch-fixes";

// Encyclopedia catalogue: every unit, building and technology from https://data.aoe4world.com
// (MIT licence), with the official French names of the game, sorted into groups (role of a
// unit, function of a building, building where a technology is researched).
const BASE = "https://data.aoe4world.com";

export type Modifier = { property: string; target?: { class?: string[][]; id?: string[] }; effect: string; value: number };
export type FullWeapon = {
  name: string;
  type: string;
  damage: number;
  speed: number;
  range?: { min: number; max: number };
  modifiers?: Modifier[];
};
export type Effect = { property: string; select?: { class?: string[][]; id?: string[] }; effect: string; value: number };

/** One version of an element (an age, or a civilization's own variant), all fields merged. */
export type Variation = {
  id: string;
  baseId: string;
  name: string;
  age: number;
  civs: string[];
  classes: string[];
  displayClasses: string[];
  icon: string;
  description?: string;
  unique?: boolean;
  costs?: Costs;
  producedBy?: string[];
  hitpoints?: number;
  weapons?: FullWeapon[];
  armor?: Armor[];
  movement?: { speed: number };
  sight?: { line?: number };
  effects?: Effect[];
};

export type RawElement = Omit<Variation, "baseId"> & {
  baseId?: string;
  minAge: number;
  shared?: Record<string, Partial<Variation>>;
  variations?: (Partial<Variation> & { id: string; civs: string[] })[];
};

/**
 * data.aoe4world "optimized" files keep the fields common to a version in `shared[id]`, and only
 * the differences of each civilization in `variations`. This puts them back together.
 */
export function expand(r: RawElement): Variation[] {
  const { shared, variations, minAge, ...base } = r;
  if (!variations?.length) return [{ ...base, baseId: r.baseId ?? r.id, age: r.age ?? minAge } as Variation];
  return variations.map((v) => ({
    ...base,
    ...(shared?.[v.id] ?? {}),
    ...v,
    baseId: r.id,
    age: v.age ?? shared?.[v.id]?.age ?? r.age ?? minAge,
  })) as Variation[];
}

// ---------------------------------------------------------------------------------------------
// Groups

export type Group = { id: string; label: string; hint?: string };

export const UNIT_ROLES: Group[] = [
  { id: "infanterie-melee", label: "Infanterie de mêlée", hint: "Lanciers, hommes d'armes et leurs variantes" },
  { id: "infanterie-distance", label: "Infanterie à distance", hint: "Archers, arbalétriers, armes à poudre" },
  { id: "cavalerie-melee", label: "Cavalerie de mêlée", hint: "Éclaireurs, cavaliers, chevaliers, éléphants" },
  { id: "cavalerie-distance", label: "Cavalerie à distance", hint: "Archers montés et chameaux archers" },
  { id: "siege", label: "Siège", hint: "Béliers, mangonneaux, trébuchets, canons" },
  { id: "religieux", label: "Religieux", hint: "Moines, imams, chamans et soigneurs" },
  { id: "navires", label: "Navires" },
  { id: "economie", label: "Économie", hint: "Villageois, marchands et bétail" },
  { id: "heros", label: "Héros et chefs" },
  { id: "autres", label: "Autres", hint: "Renforts, armées appelées, unités spéciales" },
];

export function unitRole(classes: string[]): string {
  const s = new Set(classes);
  if (s.has("ship") || s.has("naval_unit") || s.has("naval")) return "navires";
  if (s.has("siege")) return "siege";
  if (s.has("worker") || s.has("villager") || s.has("trade") || s.has("trader")) return "economie";
  if (s.has("religious") || s.has("monk")) return "religieux";
  if (s.has("hero") || s.has("leader")) return "heros";
  const ranged = s.has("ranged");
  if (s.has("cavalry")) return ranged ? "cavalerie-distance" : "cavalerie-melee";
  if (s.has("infantry")) return ranged ? "infanterie-distance" : "infanterie-melee";
  return "autres";
}

export const BUILDING_GROUPS: Group[] = [
  { id: "monuments-1", label: "Monuments de départ", hint: "Présents dès le début de la partie" },
  { id: "monuments-2", label: "Monuments de l'âge féodal", hint: "Construits à l'âge sombre pour passer à l'âge féodal" },
  { id: "monuments-3", label: "Monuments de l'âge des châteaux", hint: "Construits à l'âge féodal pour passer à l'âge des châteaux" },
  { id: "monuments-4", label: "Monuments de l'âge impérial", hint: "Construits à l'âge des châteaux pour passer à l'âge impérial" },
  { id: "merveilles", label: "Merveilles" },
  { id: "militaires", label: "Militaires" },
  { id: "defense", label: "Défense" },
  { id: "economie", label: "Économie" },
  { id: "religion", label: "Religion" },
  { id: "autres", label: "Autres" },
];

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4 };

export function buildingGroup(v: Pick<Variation, "classes" | "displayClasses" | "age">): string {
  const s = new Set(v.classes);
  const display = v.displayClasses[0] ?? "";
  if (display === "Wonder") return "merveilles";
  if (s.has("landmark")) {
    // "Age II - Military Landmark" is built in the Dark Age to reach the Feudal Age.
    const m = /^Age (IV|III|II|I)\b/.exec(display);
    const age = m ? ROMAN[m[1]] : Math.max(1, v.age);
    return `monuments-${age}`;
  }
  if (s.has("defensive_structure") || s.has("wall") || s.has("gate") || s.has("tower")) return "defense";
  if (s.has("military_production_building") || s.has("military_only_production") || s.has("military")) return "militaires";
  if (s.has("monastery") || s.has("religious") || /Religious/.test(display)) return "religion";
  if (s.has("economy_building") || s.has("resource_drop_off") || s.has("house") || s.has("mill") || s.has("trade_post"))
    return "economie";
  return "autres";
}

/** Technologies are grouped by the building where they are researched. */
export const TECH_OTHER: Group = { id: "autres", label: "Autres", hint: "Bonus, choix de héros et effets sans bâtiment" };
export const TECH_CIV_BUILDINGS: Group = {
  id: "batiments-de-civ",
  label: "Monuments et bâtiments de civilisation",
  hint: "Technologies propres à une civilisation, recherchées dans ses monuments ou bâtiments uniques",
};

// ---------------------------------------------------------------------------------------------
// Catalogue

export type CatalogItem = {
  id: string;
  /** English name. */
  en: string;
  /** Official French name (or the English one when the game has none). */
  fr: string;
  icon: string;
  civs: string[];
  unique: boolean;
  minAge: number;
  /** French class shown under the name ("Infanterie légère de mêlée"). */
  category?: string;
  /** Same class label in English (the game's own wording). */
  categoryEn?: string;
  group: string;
};

/** A technology with what it applies to and where it is researched, for the unit sheets. */
export type TechInfo = CatalogItem & {
  versions: { civs: string[]; age: number; costs?: Costs; producedBy: string[] }[];
  targets: { ids: string[]; classes: string[][] };
  descriptionFr?: string;
  description?: string;
};

type FrLocale = Awaited<ReturnType<typeof getFrench>>;

async function rawFile(kind: Kind): Promise<RawElement[]> {
  // The source files are 1–2 MB: only trimmed results are cached.
  const res = await fetch(`${BASE}/${KINDS[kind].file}/all-optimized.json`, { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
  return applyPatchFixes(((await res.json()) as { data: RawElement[] }).data);
}

/** French name: the game's own French texts, then the names dictionary, then English. */
function frName(kind: Kind, id: string, en: string, fr: FrLocale | null): string {
  return fr?.[KINDS[kind].file][id]?.name ?? resolve(id.replace(/-/g, "_"), { type: KINDS[kind].names })?.fr ?? en;
}

/** The game's data sometimes holds a placeholder, "(translation not found) (undefined)": never show it. */
const real = (s?: string) => (s && !/translation not found/i.test(s) ? s : undefined);

const firstOf = <T,>(xs: T[], f: (x: T) => string | undefined) => {
  for (const x of xs) {
    const v = f(x);
    if (v) return v;
  }
};

function baseItem(kind: Kind, r: RawElement, fr: FrLocale | null): Omit<CatalogItem, "group"> {
  const vs = expand(r);
  const t = fr?.[KINDS[kind].file][r.id];
  return {
    id: r.id,
    en: r.name,
    fr: frName(kind, r.id, r.name, fr),
    icon: r.icon ?? vs[0]?.icon,
    civs: r.civs,
    unique: !!r.unique,
    minAge: r.minAge,
    category: real(t?.displayClasses?.[0]) ?? firstOf(vs, (v) => real(v.displayClasses?.[0])),
    categoryEn: firstOf(vs, (v) => real(v.displayClasses?.[0])),
  };
}

export async function getCatalog(kind: "unites" | "batiments"): Promise<CatalogItem[]> {
  "use cache: remote";
  cacheLife("days");
  const fr = await getFrench().catch(() => null);
  const raw = await rawFile(kind);
  return raw
    .map((r) => {
      const vs = expand(r);
      const v = vs[0];
      const group =
        kind === "unites"
          ? unitRole([...new Set(vs.flatMap((x) => x.classes ?? []))])
          : buildingGroup({ classes: v.classes ?? [], displayClasses: v.displayClasses ?? [], age: r.minAge });
      return { ...baseItem(kind, r, fr), group };
    })
    .sort((a, b) => a.fr.localeCompare(b.fr, "fr"));
}

/** All technologies, with their targets and the building that researches them. */
export async function getTechnologies(): Promise<{ items: TechInfo[]; groups: Group[] }> {
  "use cache: remote";
  cacheLife("days");
  const fr = await getFrench().catch(() => null);
  const [raw, buildings] = await Promise.all([rawFile("technologies"), getCatalog("batiments")]);
  const building = new Map(buildings.map((b) => [b.id, b]));
  const items: TechInfo[] = raw.map((r) => {
    const vs = expand(r);
    const producers = vs.flatMap((v) => v.producedBy ?? []);
    const main = mostCommon(producers);
    const b = main ? building.get(main) : undefined;
    const group = !main ? TECH_OTHER.id : !b || b.unique || b.group.startsWith("monuments") ? TECH_CIV_BUILDINGS.id : main;
    const ids = new Set<string>();
    const classes: string[][] = [];
    for (const v of vs)
      for (const e of v.effects ?? []) {
        for (const id of e.select?.id ?? []) ids.add(id);
        for (const g of e.select?.class ?? []) if (!classes.some((c) => c.join() === g.join())) classes.push(g);
      }
    return {
      ...baseItem("technologies", r, fr),
      group,
      descriptionFr: fr?.technologies[r.id]?.description,
      description: firstOf(vs, (v) => v.description),
      versions: vs.map((v) => ({ civs: v.civs, age: v.age, costs: v.costs, producedBy: v.producedBy ?? [] })),
      targets: { ids: [...ids], classes },
    };
  });
  // One group per shared building, biggest first, then civilization buildings, then the rest.
  const counts = new Map<string, number>();
  for (const t of items) counts.set(t.group, (counts.get(t.group) ?? 0) + 1);
  const groups: Group[] = [...counts.keys()]
    .filter((g) => g !== TECH_OTHER.id && g !== TECH_CIV_BUILDINGS.id)
    .sort((a, b) => counts.get(b)! - counts.get(a)!)
    .map((id) => ({ id, label: building.get(id)?.fr ?? id }));
  groups.push(TECH_CIV_BUILDINGS, TECH_OTHER);
  return { items: items.sort((a, b) => a.fr.localeCompare(b.fr, "fr")), groups };
}

function mostCommon(xs: string[]): string | undefined {
  const c = new Map<string, number>();
  for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export async function getList(kind: Kind): Promise<{ items: CatalogItem[]; groups: Group[] }> {
  if (kind === "unites") return { items: await getCatalog("unites"), groups: UNIT_ROLES };
  if (kind === "batiments") return { items: await getCatalog("batiments"), groups: BUILDING_GROUPS };
  return getTechnologies();
}

/** One element with all its versions, for its sheet. */
export async function getElement(kind: Kind, id: string): Promise<(RawElement & { versions: Variation[] }) | null> {
  "use cache: remote";
  cacheLife("days");
  const r = (await rawFile(kind)).find((x) => x.id === id);
  if (!r) return null;
  return { ...r, shared: undefined, variations: undefined, versions: expand(r) };
}

// ---------------------------------------------------------------------------------------------
// Unit sheet helpers

/** Class tokens: "infantry_light" also counts as "infantry" and "light". */
export function classTokens(classes: string[]): Set<string> {
  const t = new Set<string>();
  for (const c of classes) {
    if (/^(find_|included_by_|annihilation)|(^|_)non_/.test(c)) continue;
    t.add(c);
    for (const p of c.split("_")) t.add(p);
  }
  return t;
}

/** Does a technology apply to this unit (by its id or one of its class groups)? */
export function techApplies(t: Pick<TechInfo, "targets">, unitId: string, classes: string[]): boolean {
  if (t.targets.ids.includes(unitId)) return true;
  const tokens = classTokens(classes);
  return t.targets.classes.some((g) => g.length > 0 && g.every((c) => tokens.has(c)));
}

const CLASS_FR: Record<string, string> = {
  cavalry: "cavalerie",
  infantry: "infanterie",
  light: "légère",
  heavy: "lourde",
  melee: "de mêlée",
  ranged: "à distance",
  siege: "engins de siège",
  building: "bâtiments",
  ship: "navires",
  naval: "navires",
  worker: "villageois",
  villager: "villageois",
  elephant: "éléphants",
  war: "de guerre",
  camel: "chameaux",
  religious: "religieux",
  monk: "moines",
  archer: "archers",
  spearman: "lanciers",
  gunpowder: "à poudre",
  scout: "éclaireurs",
  crossbowman: "arbalétriers",
  massive: "massifs",
  fireship: "brûlots",
  huntable: "chassables",
  unit: "",
  gaia: "",
  military: "militaires",
  wall: "murs",
  ram: "béliers",
  springald: "springalds",
  mangonel: "mangonneaux",
  trebuchet: "trébuchets",
  landmark: "monuments",
  hero: "héros",
  horse: "chevaux",
  animal: "animaux",
  human: "humains",
  land: "terrestres",
};

/** French label of a class group: ["cavalry"] → "cavalerie", ["war", "elephant"] → "éléphants de guerre". */
export function classGroupLabel(group: string[], lang: "fr" | "en" = "fr"): string {
  if (lang === "en") return group.flatMap((c) => c.split("_")).join(" ").replace(/-/g, " ");
  const words = group
    .flatMap((c) => c.split("_"))
    .map((w) => CLASS_FR[w] ?? w.replace(/-/g, " "))
    .filter(Boolean);
  // Nouns before adjectives, as in French.
  const nouns = words.filter((w) => !["légère", "lourde", "de mêlée", "à distance", "de guerre", "à poudre", "militaires", "terrestres", "massifs", "chassables"].includes(w));
  const adjectives = words.filter((w) => !nouns.includes(w));
  return [...nouns, ...adjectives].join(" ");
}

/** Accent- and case-insensitive text for search. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
