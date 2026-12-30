import type { Build, ClassInfo, Item, ItemSet, Points } from "./model";
import { CAP_KEYS, SLOT_IDS, cleanExo, cleanSpells, computeBuild } from "./model";
import { cleanForged, cleanPlaces, isDraco, isHand, isRune } from "./mage";
import { cleanMode } from "./modes";

/** What a visitor sees of a public build. `official` marks the builds 1DIFF composed itself (no player behind them). */
export type GalleryBuild = {
  id: string;
  name: string;
  /** Its name in English, when it has one. */
  en?: string;
  cls: string;
  level: number;
  roll: Build["roll"];
  scrolls: boolean;
  slots: Build["slots"];
  points: Points;
  exo?: Build["exo"];
  rune?: Build["rune"];
  draco?: Build["draco"];
  hand?: Build["hand"];
  forged?: Build["forged"];
  mode?: Build["mode"];
  spells?: Build["spells"];
  deck?: Build["deck"];
  author: string;
  official: boolean;
  at: string;
  /** A build seen in a video: the creator and the link (https only). */
  source?: { creator: string; url: string };
  mine?: boolean;
};

/** Public builds a player may keep at once. */
export const MAX_PUBLISHED = 20;
/** Reports from different players that hide a build until a person looks at it. */
export const HIDE_AFTER_REPORTS = 3;

/** A name or a creator label: no control characters or markup, trimmed, bounded. */
export const cleanText = (v: unknown, max: number): string => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max) : "");

export const cleanSource = (v: unknown): GalleryBuild["source"] => {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const creator = cleanText(o.creator, 60);
  const url = typeof o.url === "string" ? o.url.trim().slice(0, 200) : "";
  return creator && /^https:\/\/[^\s]+$/.test(url) ? { creator, url } : undefined;
};

/** The words our own builds are named with, in English. */
const WORDS: Record<string, string> = { Feu: "Fire", Eau: "Water", Terre: "Earth", "Dégâts": "Damage", Critique: "Critical", Retrait: "Removal", Distance: "Ranged", Sacrieur: "Sacrier", PA: "AP", "niv.": "lvl." };
/** The name of a build. Ours are translated; a name a player chose stays as it is. */
export const buildName = (b: { name: string; en?: string; official?: boolean }, lang: "fr" | "en"): string => (lang === "en" && b.en ? b.en : b.official && lang === "en" ? b.name.split(" ").map((w) => WORDS[w] ?? w).join(" ") : b.name);

/** A build received from a player: only known fields, numbers within range. Returns null when it is not a build. */
export function cleanBuild(v: unknown): Omit<GalleryBuild, "id" | "author" | "official" | "at" | "source"> | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const name = cleanText(o.name, 40);
  const level = Number(o.level);
  if (!name || !Number.isInteger(level) || level < 1 || level > 200) return null;
  if (!o.slots || typeof o.slots !== "object") return null;
  const slots: Build["slots"] = {};
  for (const id of SLOT_IDS) {
    const n = (o.slots as Record<string, unknown>)[id];
    if (n == null) continue;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 10_000_000) return null;
    slots[id] = n;
  }
  const pts = (o.points ?? {}) as Record<string, unknown>;
  const points = Object.fromEntries(CAP_KEYS.map((k) => [k, Math.min(999, Math.max(0, Math.floor(Number(pts[k]) || 0)))])) as Points;
  const exo = cleanExo(o.exo);
  const rune = cleanPlaces(o.rune, SLOT_IDS, isRune);
  const draco = cleanPlaces(o.draco, SLOT_IDS, isDraco);
  const hand = cleanPlaces(o.hand, SLOT_IDS, isHand);
  const forged = cleanForged(o.forged);
  const mode = cleanMode(o.mode);
  const spells = cleanSpells(o.spells);
  const deck = cleanSpells(o.deck);
  const roll = o.roll === "avg" || o.roll === "min" ? o.roll : "max";
  return { name, cls: cleanText(o.cls, 40), level, roll, scrolls: o.scrolls !== false, slots, points, ...(exo ? { exo } : {}), ...(rune ? { rune } : {}), ...(draco ? { draco } : {}), ...(hand ? { hand } : {}), ...(forged ? { forged } : {}), ...(mode ? { mode } : {}), ...(spells ? { spells } : {}), ...(deck?.length ? { deck } : {}) };
}

/** Is the build wearable in game as far as our data knows? Returns the reason it is not, or null. */
export function wearable(b: Pick<GalleryBuild, "level" | "roll" | "scrolls" | "slots" | "points" | "cls" | "name" | "exo" | "rune" | "draco" | "hand">, byId: Map<number, Item>, setsById: Map<number, ItemSet>, cls?: ClassInfo): string | null {
  if (Object.keys(b.slots).length === 0) return "empty";
  for (const id of Object.values(b.slots)) if (!byId.has(id as number)) return "unknown-item";
  const c = computeBuild({ id: "g", at: "", note: "", ...b }, byId, setsById, cls);
  return c.warnings[0] ?? null;
}
