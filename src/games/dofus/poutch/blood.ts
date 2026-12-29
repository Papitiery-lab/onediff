import type { Extra, Hit } from "../spell-damage";
import type { SimSpell } from "./spells";

/**
 * The Sacrieur: its pain (Souffrance), the life it gives up, and the spells that change with both. Read in the game data (conditions and masks of each spell); what they do in a fight is in
 * duel-blood.ts. TO CHECK IN THE GAME: the life given up is a share of the life left, and does not erode; damage made of life ignores the characteristics of the caster, not the resistances of the
 * target.
 */
/** The class, by its name on the site. */
export const SACRIER = "sacrieur";
export const MUTILATION = 12737;
export const BERSERK = 12743;
export const SACRIFICE = 12739;
export const CROWN = 12761;
export const PILLORY = 14011;
export const RITUAL = 14000;
const PULL = 12735;
const SWAP = 12736;
const BONDS = 12754;
const INFUSION = 12758;
const RUSH = 12763;
/** Its damage comes from the life it still has: it gives some up once it has struck. */
export const CHASTISE = 12760;
/** Its two creatures share its pain. */
export const SWORDS = [434, 5192];

/** From no pain to the tenth level: % more damage dealt, and as much less suffered. */
export const PAIN = [0, 1, 3, 5, 9, 14, 19, 23, 26, 28, 30];
/** One level for each tenth of its life lost, even begun. */
export const painOf = (hp: number, max: number) => Math.min(10, Math.max(0, Math.ceil((10 * (max - hp)) / Math.max(1, max))));
/** From this level on, several spells are stronger. */
export const DEEP = 6;

/** Spells whose text says "if", all of it played. */
export const BLED = new Set([12725, 12734, PULL, SWAP, INFUSION, MUTILATION, RUSH, CROWN, PILLORY, 12738, BONDS, 12752, 12755, SACRIFICE, 12764, 12747, 12751, 12759, CHASTISE, BERSERK, RITUAL, 12741]);

/** Four cells more of range for these, and longer moves for two of them. */
const FURTHER = new Set([PULL, SWAP, BONDS]);
const STRIDES: Record<number, number> = { [PULL]: 13, [BONDS]: 8 };
/** The shield of Coagulation, in % of its life, by stage of Mutilation. */
const CLOT = [0, 5, 15, 25];
const ME = { shape: 80, p1: 1, p2: 0 };
const shield = (n: number, more: Partial<Extra> = {}): Extra => ({ kind: "sm", min: n, max: n, turns: 1, wait: 0, when: "now", to: 1, zone: ME, each: false, ...more });

/** What the caster is worth when it casts. `stage`: of its Mutilation, 0 without; `raging`: under Berserk. */
export type Flesh = { pain: number; hp: number; eroded: number; stage: number; raging: boolean };
/** Cast again, these two only end. */
export const ends = (s: SimSpell, f: Flesh) => (s.id === MUTILATION && f.stage > 0) || (s.id === BERSERK && f.raging);
/** The share of its life left that a spell takes from its caster. */
export const costOf = (s: SimSpell) => s.extras.find((e) => e.kind === "lose")?.min ?? 0;

/** The spell as it lands now. */
export function steeped(s: SimSpell, f: Flesh): SimSpell {
  if (ends(s, f)) return { ...s, buffs: [], extras: s.id === MUTILATION ? [shield(CLOT[Math.min(3, f.stage)])] : [] };
  const life = s.extras.filter((e) => e.kind === "life" || e.kind === "eroded");
  let next = s;
  if (life.length) {
    const more = life.map((e): Hit => { const n = Math.floor(((e.kind === "life" ? f.hp : f.eroded) * e.min) / 100); return { kind: "damage", el: "n", min: n, max: n, ...e.zone, raw: true }; });
    next = { ...next, hits: [...next.hits, ...more], crit: next.crit.length ? [...next.crit, ...more] : [], extras: next.extras.filter((e) => !life.includes(e)) };
  }
  if (f.pain < DEEP) return next;
  if (FURTHER.has(s.id)) next = { ...next, range: { ...next.range, max: next.range.max + 4 }, moves: next.moves.map((m) => ({ ...m, cells: STRIDES[s.id] ?? m.cells })) };
  if (s.id === RUSH) next = { ...next, buffs: next.buffs.map((b) => ({ ...b, min: 4, max: 4 })), extras: next.extras.map((e) => (e.kind === "pace" ? { ...e, min: 4, max: 4 } : e)) };
  if (s.id === INFUSION) next = { ...next, extras: next.extras.filter((e) => e.kind !== "hg") };
  if (s.id === CROWN) next = { ...next, extras: [...next.extras, shield(5, { zone: { shape: 81, p1: 1, p2: 0 }, each: true })] };
  return next;
}
