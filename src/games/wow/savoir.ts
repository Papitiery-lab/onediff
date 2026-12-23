import INDEX from "./data/savoir/index.json";
import { CLASSES, classFromSlug, classSlug, specSlug } from "./classes";
import { FOREVER_CLASSES } from "./forever-classes";

/** What creators teach in their videos, sorted by version, class and specialization (built by scripts/wow-savoir.mjs). Opinions with a link to the video, never measures; no creator names. */
export type SavoirKind = "build" | "plan" | "counter" | "reflex" | "tip";
export type SavoirEntry = {
  /** YouTube video id: the source link. */
  v: string;
  k: SavoirKind;
  t: string;
  s?: string[];
  /** English title and steps, when translated (the video lots are in French). */
  te?: string;
  se?: string[];
  f: string;
  e: string;
  /** Specialization (English name), absent for the whole class. */
  sp?: string;
  l: "low" | "mid" | "high";
  /** Topics: leveling, pvp, raid, dungeon, economy. */
  g?: string[];
  /** Learned on the test realm: may change. */
  ptr?: 1;
  /** Partial or uncertain in the source. */
  u?: 1;
  /** Seen before (1) or after (2) the difficulty cuts of 16 December 2026: the numbers may have changed; 3 = Retail tip of an older patch (12.1), to check in game. */
  p?: 1 | 2 | 3;
};
export type SavoirVersion = "retail" | "forever";
export const KINDS: SavoirKind[] = ["build", "plan", "counter", "reflex", "tip"];

const COUNTS = INDEX as Record<string, { n: number; specs: Record<string, number> }>;

/** Number of tips of a class (null = the ones for everybody) and, per spec, how many. */
export const savoirCount = (version: SavoirVersion, cls: string | null) => COUNTS[`${version}-${cls ? classSlug(cls) : "general"}`] ?? { n: 0, specs: {} };

/** The tips of one class (or the general ones), loaded on demand: one small file per version and class. */
export async function loadSavoir(version: SavoirVersion, cls: string | null): Promise<SavoirEntry[]> {
  const name = cls ? classSlug(cls) : "general";
  if (cls && !(version === "forever" ? FOREVER_CLASSES : CLASSES).includes(cls)) return [];
  if (!COUNTS[`${version}-${name}`]) return [];
  const mod = (await import(`./data/savoir/${version}-${name}.json`)) as { default: SavoirEntry[] };
  return mod.default;
}

export { classFromSlug, specSlug };

export type SavoirTopic = "leveling" | "pvp" | "raid" | "dungeon" | "economy";

/** Every tip of a version about one topic, across classes (the specialization is kept: "Warrior · Fury"). Few files, read on the server. */
export async function loadTopic(version: SavoirVersion, topic: SavoirTopic): Promise<(SavoirEntry & { cls: string | null })[]> {
  const files: (string | null)[] = [null, ...(version === "forever" ? FOREVER_CLASSES : CLASSES)];
  const lists = await Promise.all(files.map(async (c) => (await loadSavoir(version, c)).map((e) => ({ ...e, cls: c }))));
  return lists.flat().filter((e) => e.g?.includes(topic));
}
