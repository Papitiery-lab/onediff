/**
 * Passive effects of Dofus and legendary items that raise the wearer's own numbers, read one by one from the game's texts (data/passives.json).
 * They all depend on the fight (a turn untouched, hits taken…): the player says how many times each is up, nothing is counted silently.
 * What a passive does to someone else, to life, shields or a random element is left out: it does not belong in the totals.
 */
import type { Item } from "./model";

type Rule = {
  /** What one stack gives. */
  s: [stat: string, n: number][];
  /** Most stacks the game allows. */
  max: number;
  /** Stacks counted until the player says otherwise. */
  def: number;
};
const allRes = (n: number): Rule["s"] => ["resNeutral", "resEarth", "resFire", "resWater", "resAir"].map((k) => [k, n]);

export const PASSIVE_RULES: Record<number, Rule> = {
  // Dofus
  7754: { s: [["ap", 1]], max: 1, def: 1 }, // Ocre, no attack taken
  6980: { s: [["finalDmg", 10]], max: 1, def: 1 }, // Vulbis, no attack taken
  694: { s: [["finalDmg", 1]], max: 10, def: 5 }, // Pourpre, per attack taken
  739: { s: [["finalDmg", 1]], max: 10, def: 5 }, // Turquoise, per critical hit
  18043: { s: [["mp", 1]], max: 1, def: 1 }, // Abyssal, no enemy in contact
  8698: { s: [["finalDmg", 20]], max: 1, def: 1 }, // Nébuleux, odd turns
  29136: { s: [["power", 8]], max: 8, def: 3 }, // Sylvestre, per MP used
  7112: { s: [["dmg", 20]], max: 1, def: 1 }, // Tacheté, after dealing damage
  26066: { s: [["power", 100]], max: 1, def: 1 }, // Cauchemar, push damage
  7114: { s: [["rangedDmg", 2], ["meleeDmg", 2]], max: 5, def: 2 }, // Ébène
  23237: { s: [["dmg", 8]], max: 8, def: 4 }, // Domakuro
  31794: { s: [["finalDmg", 1]], max: 10, def: 0 }, // Dofoozbz, summons attacked
  972: { s: [["apDodge", 25]], max: 1, def: 0 }, // Cawotte
  20286: { s: [["finalDmg", 20]], max: 1, def: 0 }, // Argenté scintillant, under 20% life
  34577: { s: allRes(30), max: 1, def: 0 }, // Source, under 50% life
  // Legendary items
  20363: { s: [["mp", 2]], max: 1, def: 1 }, // Bottes de Mille Lieues, odd turns
  20360: { s: [["ap", 2]], max: 1, def: 1 }, // Ganymède, even turns
  20365: { s: [["mp", 1], ["crit", 10]], max: 1, def: 1 }, // Dodge
  32114: { s: [["finalDmg", 1]], max: 4, def: 1 }, // Oto Mustam, per living enemy
  32163: { s: allRes(1), max: 4, def: 1 }, // Amayiro, per living enemy
  32119: { s: [["ap", 1]], max: 1, def: 1 }, // Henual, when teleported
  20358: { s: [["finalDmg", 7]], max: 1, def: 1 }, // Trompe-la-Mort, over 50% life
  20359: { s: [["finalDmg", 2]], max: 5, def: 2 }, // Brâm Barbe-Monde
  20366: { s: [["spellDmg", 1]], max: 4, def: 1 }, // Jhessica
  20356: { s: [["pushDmg", 10]], max: 1, def: 1 }, // Buhorado, after a critical hit
  32116: { s: [["pushDmg", 6]], max: 8, def: 3 }, // Menalt, per MP used
  22444: { s: allRes(2), max: 4, def: 0 }, // Misère, when hindered
  20362: { s: allRes(4), max: 1, def: 1 }, // Jahash, one stack in each element
  20361: { s: [["rangedDmg", -1]], max: 11, def: 0 }, // Rykke Errel, per cell of distance
  20355: { s: [["ap", 1]], max: 2, def: 0 }, // Brumaire, per enemy finished
  22368: { s: [["mp", 1]], max: 5, def: 0 }, // Hachebarde, per enemy finished
  32117: { s: [["finalDmg", 10]], max: 1, def: 0 }, // Thanatena, after a kill
};

export type PassiveKind = "dofus" | "legendary";
export const passiveKind = (it: Pick<Item, "k">): PassiveKind => (it.k === "dofus" ? "dofus" : "legendary");
/** Stacks by item id. */
export type Passives = Record<string, number>;
export type PassiveOptions = Record<PassiveKind, boolean> & { stacks: Passives };

export const stacksOf = (id: number, chosen: Passives) => Math.min(PASSIVE_RULES[id]?.max ?? 0, Math.max(0, Math.floor(chosen[id] ?? PASSIVE_RULES[id]?.def ?? 0)));
/** The passives counted among these items, for these options. */
export function passivesFor(items: Item[], o: PassiveOptions): Passives {
  return Object.fromEntries(items.flatMap((it) => { const n = PASSIVE_RULES[it.i] && o[passiveKind(it)] ? stacksOf(it.i, o.stacks) : 0; return n ? [[it.i, n]] : []; }));
}
/** What a worn item's passive adds, for the stacks chosen. */
export const passiveStats = (id: number, stacks: number | undefined): [string, number][] => (stacks ? (PASSIVE_RULES[id]?.s ?? []).map(([k, n]) => [k, n * stacksOf(id, { [id]: stacks })]) : []);
