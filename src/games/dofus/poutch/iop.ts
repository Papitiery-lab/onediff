import type { Extra, Hit } from "../spell-damage";

/**
 * Spells of the Iop that remember what was done before them. Read in the game data (conditions and masks of each spell): the marks they leave are lines of the spell (see iopExtras in
 * scripts/dofus-spell-decode.mjs), what the marks do is in duel-marks.ts.
 */
export const JUDGEMENT = 13117;
export const STORM = 13121;
export const FURY = 13156;

/** Their bonus lasts as long as the spell is cast again, whole; then it goes down one step a turn. */
const CLIMBS = new Set([FURY]);
export const climbs = (spell: number) => CLIMBS.has(spell);

/** Tempête de Puissance, on the enemy left for another after two casts: by the least damage of the spell itself, at each of its ranks, then on a critical hit. */
const SECOND: Record<number, [number, number]> = { 17: [24, 27], 22: [32, 35], 27: [38, 42], 20: [29, 33], 26: [38, 42], 32: [46, 50] };
/** What the enemy left for another takes. `step`: how many casts in a row it took, 2 at most. */
export const leftBehind = (hits: Hit[], step: number): Hit[] => hits.map((h) => { const more = step > 1 ? SECOND[h.min] : undefined; return more ? { ...h, min: more[0], max: more[1] } : h; });
/** The shield of Épée du Jugement is worth twice as much on a target already condemned. */
export const twice = (l: Extra[]) => l.map((e) => (e.kind === "sl" ? { ...e, min: e.min * 2, max: e.max * 2 } : e));
