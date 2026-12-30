/**
 * Full gears creators play in Kolizeum, read from what they say in their videos (data/video-builds.json, written by hand from the transcripts).
 * An item the video does not name is never filled in silently: `guess` lists the places worked out from the rest, `loose` those whose exact version stays unknown.
 */
import type { GalleryBuild } from "./gallery";
import { newBuild, type Build, type Exo, type Points, type SlotId } from "./model";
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
  draco?: Build["draco"];
  /** Not given by the videos: all in the main element, less the few an item asks elsewhere (300 Strength, 3 950 Vitality) so that everything can be worn. */
  points: Points;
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

/** The gears as the fights and La Forge wear them. */
export const VIDEO_GEARS: GalleryBuild[] = VIDEO_BUILDS.map((v) => ({
  id: `v-${v.id}`, name: `${v.t[0]} (${v.by})`, en: `${v.t[1]} (${v.by})`, cls: v.cls, level: v.level, roll: "max", scrolls: true,
  slots: v.slots, points: v.points, exo: v.exo, draco: v.draco, mode: { el: [v.el] },
  author: v.by, official: false, at: v.at, source: { creator: v.by, url: `https://www.youtube.com/watch?v=${v.yt}` },
}));
export const gearOfVideo = (v: VideoBuild) => VIDEO_GEARS.find((g) => g.id === `v-${v.id}`)!;

/** The build opened in La Forge or tried on the Poutch: a copy the player changes as they like. */
export function toBuild(v: VideoBuild, className: string, id: string, lang: "fr" | "en", now?: string): Build {
  const { name, en, cls, level, slots, points, exo, draco } = gearOfVideo(v);
  return { ...newBuild(id, now), name: `${className} ${lang === "en" ? en : name}`.trim().slice(0, 60), cls, level, slots: { ...slots }, points, ...(exo && { exo }), ...(draco && { draco }) };
}
