/** How a build is played: the elements it hits with (read from its stats, or chosen by the player) and its style (chosen by the player). */
export const ELEMENT_KEYS = ["str", "int", "cha", "agi"] as const;
export type ElementKey = (typeof ELEMENT_KEYS)[number];
export const STYLES = ["summons", "removal", "push", "tank"] as const;
export type Style = (typeof STYLES)[number];
/** `el` only when the player corrected what the stats say. */
export type PlayMode = { el?: ElementKey[]; st?: Style[] };
export const SPREADS = ["mono", "bi", "multi"] as const;
export type Spread = (typeof SPREADS)[number];
export type ModeTag = Spread | ElementKey | Style;

const DMG: Record<ElementKey, string> = { str: "dmgEarth", int: "dmgFire", cha: "dmgWater", agi: "dmgAir" };
/** An element counts when it holds at least this share of the best one. A 1DIFF convention, which the player can correct. */
const SHARE = 0.6;
/** Under this value no element stands out: scrolls alone give 100 everywhere. */
const FLOOR = 150;

/** Elements a build hits with, strongest first. Empty when nothing stands out yet. */
export function elementsOf(stats: Record<string, number>): ElementKey[] {
  // 10 points of a characteristic and 1 flat damage weigh about the same on a common spell.
  const score = (k: ElementKey) => Math.max(0, stats[k] ?? 0) + 10 * Math.max(0, stats[DMG[k]] ?? 0);
  const best = Math.max(...ELEMENT_KEYS.map(score));
  return best < FLOOR ? [] : ELEMENT_KEYS.filter((k) => score(k) >= best * SHARE).sort((a, b) => score(b) - score(a));
}
export const spreadOf = (el: ElementKey[]): Spread | null => (el.length === 0 ? null : el.length === 1 ? "mono" : el.length === 2 ? "bi" : "multi");

export function modeOf(mode: PlayMode | undefined, stats: Record<string, number>): { el: ElementKey[]; spread: Spread | null; st: Style[] } {
  const el = mode?.el?.length ? mode.el : elementsOf(stats);
  return { el, spread: spreadOf(el), st: mode?.st ?? [] };
}
/** Does a build carry every asked tag? */
export const hasTags = (m: ReturnType<typeof modeOf>, tags: ModeTag[]) => tags.every((x) => x === m.spread || m.el.includes(x as ElementKey) || m.st.includes(x as Style));

/** A mode read from outside (share link, public build): known values only, each once. */
export function cleanMode(v: unknown): PlayMode | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const el = Array.isArray(o.el) ? ELEMENT_KEYS.filter((k) => (o.el as unknown[]).includes(k)) : [];
  const st = Array.isArray(o.st) ? STYLES.filter((k) => (o.st as unknown[]).includes(k)) : [];
  return el.length || st.length ? { ...(el.length ? { el } : {}), ...(st.length ? { st } : {}) } : undefined;
}
