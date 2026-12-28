import { cacheLife } from "next/cache";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { resolve } from "./names";
import { applyPatchFixes } from "@/games/aoe4/data/patch-fixes";

// Game data (units, buildings, technologies) from https://data.aoe4world.com,
// generated from the game files by the aoe4world community (MIT licence).
const BASE = "https://data.aoe4world.com";

export const KINDS = {
  unites: { file: "units", label: "Unités", one: "unité", names: "unit" },
  batiments: { file: "buildings", label: "Bâtiments", one: "bâtiment", names: "building" },
  technologies: { file: "technologies", label: "Technologies", one: "technologie", names: "technology" },
} as const;
export type Kind = keyof typeof KINDS;

/** Official French name from the names dictionary, or the English one when it has none. */
export function frenchName(kind: Kind, id: string, english: string): string {
  return resolve(id.replace(/-/g, "_"), { type: KINDS[kind].names })?.fr ?? english;
}
export const isKind = (v: unknown): v is Kind => typeof v === "string" && v in KINDS;

export type Costs = { food: number; wood: number; stone: number; gold: number; oliveoil?: number; total: number; popcap: number; time: number };
export type Weapon = { name: string; type: string; damage: number; speed: number; range?: { min: number; max: number } };
export type Armor = { type: string; value: number };

type Raw = {
  id: string;
  name: string;
  civs: string[];
  unique: boolean;
  displayClasses?: string[];
  minAge: number;
  age: number;
  icon: string;
  description?: string;
  costs?: Costs;
  producedBy?: string[];
  hitpoints?: number;
  weapons?: Weapon[];
  armor?: Armor[];
  movement?: { speed: number };
  sight?: { line?: number };
  shared?: Record<string, Partial<Raw> & { id: string }>;
};

export type IndexItem = Pick<Raw, "id" | "name" | "civs" | "unique" | "minAge" | "icon"> & { category?: string };

export type Stage = {
  id: string;
  name: string;
  age: number;
  icon: string;
  costs?: Costs;
  hitpoints?: number;
  weapons: Weapon[];
  armor: Armor[];
};

export type Entry = IndexItem & {
  /** English name, kept to show it under the French one. */
  englishName?: string;
  description?: string;
  producedBy: string[];
  speed?: number;
  sight?: number;
  stages: Stage[];
};

type FrText = { name?: string; description?: string; displayClasses?: string[] };
type FrLocale = Record<"units" | "buildings" | "technologies", Record<string, FrText>>;

/** Official French texts of the game (names, descriptions, classes), by data id. */
export async function getFrench(): Promise<FrLocale> {
  "use cache: remote";
  cacheLife("days");
  const res = await fetch(`${BASE}/locales/fr.json`, { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) return { units: {}, buildings: {}, technologies: {} };
  const j = (await res.json()) as FrLocale;
  // The game writes "corps-à-corps"; the French spelling has no hyphens.
  const fix = <T extends string | undefined>(text: T) => text?.replace(/corps-à-corps/gi, (m) => m.replaceAll("-", " ")) as T;
  const trim = (o: Record<string, FrText> = {}) =>
    Object.fromEntries(
      Object.entries(o).map(([k, v]) => [k, { name: fix(v.name), description: fix(v.description), displayClasses: v.displayClasses?.map(fix) }]),
    );
  return { units: trim(j.units), buildings: trim(j.buildings), technologies: trim(j.technologies) };
}

/** Applies the French texts to an entry: name, description, class and every age variant. */
function frenchize(kind: Kind, e: Entry, fr: FrLocale): Entry {
  const t = fr[KINDS[kind].file];
  const main = t[e.id];
  return {
    ...e,
    name: main?.name ?? e.name,
    englishName: e.name,
    description: main?.description ?? e.description,
    category: main?.displayClasses?.[0] ?? e.category,
    producedBy: e.producedBy.map((b) => fr.buildings[b]?.name ?? fr.units[b]?.name ?? b.replace(/-/g, " ")),
    stages: e.stages.map((s) => ({ ...s, name: t[s.id]?.name ?? s.name })),
  };
}

async function raw(kind: Kind): Promise<Raw[]> {
  // The source files are 1–2 MB; only the trimmed results below are cached.
  const res = await fetch(`${BASE}/${KINDS[kind].file}/all-optimized.json`, { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
  return applyPatchFixes(((await res.json()) as { data: Raw[] }).data);
}

export async function getIndex(kind: Kind): Promise<IndexItem[]> {
  "use cache: remote";
  cacheLife("days");
  const fr = (await getFrench().catch(() => null))?.[KINDS[kind].file] ?? {};
  return (await raw(kind))
    .map((r) => ({
      id: r.id,
      name: r.name,
      civs: r.civs,
      unique: r.unique,
      minAge: r.minAge,
      icon: r.icon,
      category: fr[r.id]?.displayClasses?.[0] ?? r.displayClasses?.[0],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function toEntry(r: Raw): Entry {
  const stageIds = Object.keys(r.shared ?? {}).sort();
  const stages: Stage[] = (stageIds.length ? stageIds : [r.id]).map((sid) => {
    const s = { ...r, ...(r.shared?.[sid] ?? {}) };
    return {
      id: sid,
      name: s.name,
      age: s.age ?? r.minAge,
      icon: s.icon,
      costs: s.costs,
      hitpoints: s.hitpoints,
      weapons: s.weapons ?? [],
      armor: s.armor ?? [],
    };
  });
  return {
    id: r.id,
    name: r.name,
    civs: r.civs,
    unique: r.unique,
    minAge: r.minAge,
    icon: r.icon,
    category: r.displayClasses?.[0],
    description: r.description,
    producedBy: r.producedBy ?? [],
    speed: r.movement?.speed,
    sight: r.sight?.line,
    stages,
  };
}

export async function getEntry(kind: Kind, id: string, lang: "fr" | "en" = "fr"): Promise<Entry | null> {
  "use cache: remote";
  cacheLife("days");
  const r = (await raw(kind)).find((x) => x.id === id);
  if (!r) return null;
  if (lang === "en") return toEntry(r);
  const fr = await getFrench().catch(() => null);
  return fr ? frenchize(kind, toEntry(r), fr) : toEntry(r);
}

export const AGE_NAMES = ["", "Âge sombre", "Âge féodal", "Âge des châteaux", "Âge impérial"];
export { ageName } from "./ages";

/** A building a villager of the civilization can place, for the hotkey trainer (18/12). */
export type BuildItem = { id: string; name: string; icon: string; landmark: boolean; minAge: number; group: number };

/** Houses and economy first, then military, defence, then research and religion: close to the game's menus. */
function buildGroup(classes: string[]): number {
  const c = classes.join(" ");
  if (/Population|Economy|Food/i.test(c)) return 0;
  if (/Military/i.test(c)) return 1;
  if (/Defensive/i.test(c)) return 2;
  return 3;
}

/**
 * Everything a villager of `civ` (data code, e.g. "en") can build, in the page's language, landmarks last.
 * One small cached list per civilization and language.
 */
export async function getVillagerBuildings(civ: string, lang: "fr" | "en" = "fr"): Promise<BuildItem[]> {
  "use cache: remote";
  cacheLife("days");
  const fr = lang === "fr" ? ((await getFrench().catch(() => null))?.buildings ?? {}) : {};
  const seen = new Set<string>();
  const out: BuildItem[] = [];
  for (const r of await raw("batiments")) {
    // The capital town center is the starting one: it is never built.
    if (!r.civs.includes(civ) || !(r.producedBy ?? []).includes("villager") || seen.has(r.id) || r.id === "capital-town-center") continue;
    seen.add(r.id);
    const landmark = (r.displayClasses ?? []).some((c) => /landmark|wonder/i.test(c));
    out.push({ id: r.id, name: fr[r.id]?.name ?? r.name, icon: r.icon, landmark, minAge: r.minAge, group: buildGroup(r.displayClasses ?? []) });
  }
  return out.sort((a, b) => Number(a.landmark) - Number(b.landmark) || a.group - b.group || a.minAge - b.minAge || a.name.localeCompare(b.name));
}

/** A picture a build author can drop into a step (Martin, 23/12): its name in the page's language and its path under data.aoe4world's images. */
export type BuildIcon = { name: string; path: string; group: "resources" | "units" | "buildings" | "landmarks" | "technologies" };

// Resources, animals and ages have no picture on data.aoe4world: these are aoe4guides' own (allowed with the source cited).
const BASE_ICONS: [string, string, string][] = [
  ["resource/resource_food", "Nourriture", "Food"], ["resource/resource_wood", "Bois", "Wood"], ["resource/resource_gold", "Or", "Gold"],
  ["resource/resource_stone", "Pierre", "Stone"], ["resource/oliveoil", "Huile d'olive", "Olive oil"], ["resource/sheep", "Moutons", "Sheep"],
  ["resource/deer", "Cerfs", "Deer"], ["resource/boar", "Sanglier", "Boar"], ["resource/berrybush", "Baies", "Berries"], ["resource/fish", "Poisson", "Fish"],
  ["resource/wolf", "Loups", "Wolves"], ["resource/relics", "Reliques", "Relics"], ["resource/bounty", "Prime", "Bounty"], ["resource/rally", "Ralliement", "Rally point"],
  ["resource/repair", "Réparer", "Repair"], ["resource/time", "Temps", "Time"], ["age/age_1", "Âge sombre", "Dark Age"], ["age/age_2", "Âge féodal", "Feudal Age"],
  ["age/age_3", "Âge des châteaux", "Castle Age"], ["age/age_4", "Âge impérial", "Imperial Age"],
];

/** Units, buildings and technologies of `civ` (data code, e.g. "en"), each name once. One small cached list per civilization and language. */
export async function getBuildIcons(civ: string, lang: "fr" | "en" = "fr"): Promise<BuildIcon[]> {
  "use cache: remote";
  cacheLife("days");
  const fr = lang === "fr" ? await getFrench().catch(() => null) : null;
  const out: BuildIcon[] = BASE_ICONS.map(([file, nameFr, nameEn]) => ({ name: lang === "fr" ? nameFr : nameEn, path: `guides/${file}.webp`, group: "resources" as const }));
  const ORDER = ["resources", "units", "buildings", "landmarks", "technologies"];
  for (const [kind, group] of [["unites", "units"], ["batiments", "buildings"], ["technologies", "technologies"]] as const) {
    const names = fr?.[KINDS[kind].file] ?? {};
    const seen = new Set<string>();
    for (const r of await raw(kind)) {
      const path = r.icon?.split("/images/")[1];
      const name = (names[r.id]?.name ?? r.name).replace(/[{}]/g, "").trim();
      if (!r.civs.includes(civ) || !path || !name || seen.has(name)) continue;
      seen.add(name);
      const landmark = kind === "batiments" && (r.displayClasses ?? []).some((c) => /landmark|wonder/i.test(c));
      out.push({ name, path, group: landmark ? "landmarks" : group });
    }
  }
  // The resources keep the order written above (the four resources first).
  return out.sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group) || (a.group === "resources" ? 0 : a.name.localeCompare(b.name, lang)));
}
