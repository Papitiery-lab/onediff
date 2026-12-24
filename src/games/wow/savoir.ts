import INDEX from "./data/savoir/index.json";
import PENDING from "./data/savoir/pending-retail.json";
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
  /** Date of the video (YYYY-MM-DD), kept on Forever tips: shown when the tip carries numbers or depends on a patch. */
  d?: string;
  /** Mythic+ dungeon the tip is about (Raider.io slug), for the tips written about a dungeon rather than a class. */
  dg?: string;
};
export type SavoirVersion = "retail" | "forever";
export const KINDS: SavoirKind[] = ["build", "plan", "counter", "reflex", "tip"];

type Count = { n: number; specs: Record<string, number> };
const COUNTS = INDEX as Record<string, Count & { en?: Count }>;
/** A tip that can be shown in English: its title and every step are translated (the video lots are in French, so an untranslated one would show French). Pure. */
export const englishReady = (e: Pick<SavoirEntry, "te" | "s" | "se">): boolean => Boolean(e.te) && (e.s?.length ?? 0) === (e.se?.length ?? 0);

/** Number of tips of a class (null = the ones for everybody) and, per spec, how many. */
/**
 * Retail tips learned on the test realm (patch 12.2, season 3): not in the game yet, so NOT shown. When 12.2 is out, turn this on:
 * they then join their class page and the dungeon list, with the "test" badge (set it back off, or drop the flag and badge, once the
 * tips are confirmed). One switch, nothing else to touch.
 */
export const PENDING_RELEASE = false;
type Pending = SavoirEntry & { c: string | null };
const pendingFor = (cls: string | null): SavoirEntry[] => (PENDING_RELEASE ? (PENDING as Pending[]).filter((e) => e.c === cls).map((e) => ({ ...e, ptr: 1 as const })) : []);

export const savoirCount = (version: SavoirVersion, cls: string | null, lang: "fr" | "en" = "fr") => {
  const raw = COUNTS[`${version}-${cls ? classSlug(cls) : "general"}`];
  const base = (lang === "en" ? raw?.en : raw) ?? { n: 0, specs: {} };
  const extra = (version === "retail" ? pendingFor(cls) : []).filter((e) => lang === "fr" || englishReady(e));
  if (extra.length === 0) return base;
  const specs = { ...base.specs };
  for (const e of extra) specs[e.sp ?? "_"] = (specs[e.sp ?? "_"] ?? 0) + 1;
  return { n: base.n + extra.length, specs };
};

/** The tips of one class (or the general ones), loaded on demand: one small file per version and class. */
export async function loadSavoir(version: SavoirVersion, cls: string | null, lang: "fr" | "en" = "fr"): Promise<SavoirEntry[]> {
  const rows = await loadAll(version, cls);
  return lang === "en" ? rows.filter(englishReady) : rows;
}

async function loadAll(version: SavoirVersion, cls: string | null): Promise<SavoirEntry[]> {
  const name = cls ? classSlug(cls) : "general";
  if (cls && !(version === "forever" ? FOREVER_CLASSES : CLASSES).includes(cls)) return [];
  const extra = version === "retail" ? pendingFor(cls) : [];
  if (!COUNTS[`${version}-${name}`]) return extra;
  const mod = (await import(`./data/savoir/${version}-${name}.json`)) as { default: SavoirEntry[] };
  return extra.length ? [...mod.default, ...extra] : mod.default;
}

export { classFromSlug, specSlug };

export type SavoirTopic = "leveling" | "pvp" | "raid" | "dungeon" | "economy" | "gear";

/** Every tip of a version about one topic, across classes (the specialization is kept: "Warrior · Fury"). Few files, read on the server. */
export async function loadTopic(version: SavoirVersion, topic: SavoirTopic, lang: "fr" | "en" = "fr"): Promise<(SavoirEntry & { cls: string | null })[]> {
  const files: (string | null)[] = [null, ...(version === "forever" ? FOREVER_CLASSES : CLASSES)];
  const lists = await Promise.all(files.map(async (c) => (await loadSavoir(version, c, lang)).map((e) => ({ ...e, cls: c }))));
  return lists.flat().filter((e) => e.g?.includes(topic));
}

/** The Retail tips written about a Mythic+ dungeon (by Raider.io slug). Few, read on the server. */
export async function loadDungeonTips(): Promise<Map<string, SavoirEntry[]>> {
  const out = new Map<string, SavoirEntry[]>();
  for (const e of await loadSavoir("retail", null)) {
    if (!e.dg) continue;
    out.set(e.dg, [...(out.get(e.dg) ?? []), e]);
  }
  return out;
}
