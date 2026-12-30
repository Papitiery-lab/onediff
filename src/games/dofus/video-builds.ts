/**
 * Full gears creators play in Kolizeum, read from what they say in their videos (data/video-builds.json, written by hand from the transcripts).
 * An item the video does not name is never filled in silently: `guess` lists the places worked out from the rest, `loose` those whose exact version stays unknown.
 */
import { itemName, type Catalog } from "./catalog-lite";
import { dracosFor } from "./mage";
import { CAP_KEYS, capitalAt, capitalCost, computeBuild, costOf, emptyPoints, newBuild, pointsFor, type Build, type CapKey, type Exo, type SlotId } from "./model";
import raw from "./data/video-builds.json";

export type Two = [fr: string, en: string];
export type VideoBuild = {
  id: string;
  cls: string;
  el: "str" | "int" | "cha" | "agi";
  by: string;
  yt: string;
  at: string;
  /** Played in 3v3. */
  team: 0 | 1;
  /** Played in the game version of PLAYED_IN. */
  cur?: 1;
  level: number;
  slots: Partial<Record<SlotId, number>>;
  t: Two;
  d: Two;
  tips: Two[];
  /** The figures the creator announces, never recomputed. */
  said: Record<string, number>;
  exo?: Partial<Record<SlotId, Exo>>;
  /** Where each dracorune goes (">cha"): the element it leaves is the one of the item. */
  draco?: Partial<Record<SlotId, string>>;
  guess?: SlotId[];
  loose?: Partial<Record<SlotId, Two>>;
  swap?: [SlotId, number][];
};

export const VIDEO_BUILDS = raw as unknown as VideoBuild[];
export const PLAYED_IN = "3.8";
export const MOST_PER_CLASS = 3;
/** The order of the list: what is worn from head to feet, then the hands, the mount and the Dofus. */
export const SHOWN: SlotId[] = ["hat", "cloak", "amulet", "ring1", "ring2", "belt", "boots", "weapon", "shield", "pet", "mount", "d1", "d2", "d3", "d4", "d5", "d6"];

/** Still the version of the game it was played in. */
export const upToDate = (v: VideoBuild, version: string) => !!v.cur && version.startsWith(`${PLAYED_IN}.`);

/** `n` points in one characteristic first, everything left in the main element. */
function spread(cat: Catalog, v: VideoBuild, first: CapKey, n: number): Build["points"] {
  const cls = cat.classBySlug.get(v.cls);
  const total = capitalAt(v.level);
  const points = { ...emptyPoints(), [first]: n };
  points[v.el] += pointsFor(costOf(cls, v.el), total - capitalCost(costOf(cls, first), n));
  return points;
}

/**
 * The build as La Forge and the Poutch open it. The videos do not give the characteristic points: they go in the main element,
 * less the few an item asks elsewhere (300 Strength, 3 950 Vitality) so that everything can be worn.
 */
export function toBuild(v: VideoBuild, cat: Catalog, id: string, lang: "fr" | "en", now?: string): Build {
  const cls = cat.classBySlug.get(v.cls);
  const draco: NonNullable<Build["draco"]> = {};
  for (const [slot, to] of Object.entries(v.draco ?? {}) as [SlotId, string][]) {
    const item = cat.itemById.get(v.slots[slot] as number);
    const d = item && dracosFor(item, item.f).find((x) => !x.startsWith("ivory:") && x.endsWith(to));
    if (d) draco[slot] = d;
  }
  const build: Build = {
    ...newBuild(id, now),
    name: `${cls ? itemName(cls, lang) : ""} ${v.t[lang === "en" ? 1 : 0]} (${v.by})`.trim().slice(0, 60),
    cls: v.cls,
    level: v.level,
    slots: { ...v.slots },
    points: spread(cat, v, v.el, 0),
    ...(v.exo && { exo: { ...v.exo } }),
    ...(Object.keys(draco).length > 0 && { draco }),
  };
  const worn = (points: Build["points"]) => computeBuild({ ...build, points }, cat.itemById, cat.setById, cls).warnings.length === 0;
  if (worn(build.points)) return build;
  for (let n = 50; n <= 300; n += 50)
    for (const k of CAP_KEYS) {
      if (k === v.el) continue;
      const points = spread(cat, v, k, k === "vit" ? n * 3 : n);
      if (worn(points)) return { ...build, points };
    }
  return build;
}
