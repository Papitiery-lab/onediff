import { coverOf, heroId, sideOf, unitOf, type Duel, type Held, type Note, type Seat, type Side } from "./duel-state";

/**
 * Three items that work in the middle of a cast, before the others (duel-worn.ts) look at what it did, as their texts tell it (data/passives.json).
 * TO CHECK in the game: which attack out of five the Ivoire softens (here the fifth), and how long the shield of the Forgelave lasts (here until the next turn of who wears it).
 */
/** What the items of a player remember. */
export type Deeds = { /** Attacked since its last turn began. */ hurt: boolean; /** Attacks of this turn that dealt damage. */ blows: number; /** MP used this turn. */ mp: number; /** What works once a turn, and was used. */ now: number[]; /** What works once a fight, and was used. */ once: number[]; /** Attacks taken since the fight began. */ took?: number; /** What only works again later: the turn it does, by item. */ rest?: Record<number, number>; /** Who the Crocobur touched, until which turn. */ prey?: Record<number, number> };
export const FRESH: Deeds = { hurt: false, blows: 0, mp: 0, now: [], once: [] };
export const IVORY = 7115;
export const LAVASMITH = 19398;
export const MIRROR = 32115;
/** The share of a teammate's blow that the Bouclier Miroir takes off and sends on. */
export const MIRRORED = 75;
const EVERY = 5;

/** Who wears this item, when it is a player still standing. */
function wearer(d: Duel, id: number, item: number): Seat | null {
  if (id > 0) return null;
  const t = d.players[-id];
  return t && t.hp > 0 && t.hero.worn?.includes(item) ? -id : null;
}

/** What is left of an attack once the Ivoire looked at it: half of one out of five, none of it for a blow taken for somebody else, or shared. The Bouclier Miroir, for the first blow of a teammate each turn. */
export function ivory(d: Duel, id: number, side: Side, n: number, by: number): number {
  const glass = by === id ? null : wearer(d, id, MIRROR);
  if (glass !== null && side === sideOf(glass)) return d.deeds?.[glass]?.now.includes(MIRROR * 10 + 1) ? n : Math.floor((n * (100 - MIRRORED)) / 100);
  const seat = wearer(d, id, IVORY);
  if (seat === null || side === sideOf(seat) || ((d.deeds?.[seat]?.took ?? 0) + 1) % EVERY) return n;
  return coverOf(d, id) !== id || d.active.some((a) => a.who === id && a.stat === "communion" && a.wait === 0) ? n : Math.floor(n / 2);
}

/** What an enemy does to someone, as the Forgelave counts it. */
export type Shake = "crash" | "shift" | "port" | "carry";
const SHAKES: Shake[] = ["crash", "shift", "port", "carry"];
/** The same, in the names of what goes off (duel-script.ts). */
export const shakeOf = (names: string[]): Shake | null => (names.some((n) => n === "PD" || n === "XPD") ? "crash" : names.includes("TP") || names.includes("MS") ? "port" : names.some((n) => n === "P" || n === "MA" || n === "F") ? "shift" : null);

/** The Forgelave: a shield worth the level for each kind of effect an enemy inflicts, once a turn each. */
export function shaken(d: Duel, id: number, by: Side | null, kind: Shake | null): { duel: Duel; notes: Note[] } {
  const seat = kind && wearer(d, id, LAVASMITH);
  const used = LAVASMITH * 10 + 1 + SHAKES.indexOf(kind!);
  const deeds = seat === null ? FRESH : (d.deeds?.[seat] ?? FRESH);
  if (seat === null || by === null || by === sideOf(seat) || deeds.now.includes(used)) return { duel: d, notes: [] };
  const n = d.players[seat].hero.sheet.atk.level ?? 200;
  const shield: Held = { who: heroId(seat), seat, stat: "shield", value: n, turns: 1, wait: 0, spell: -LAVASMITH, n: 0, firm: true };
  return {
    duel: { ...d, active: [...d.active, shield], deeds: { ...d.deeds, [seat]: { ...deeds, now: [...deeds.now, used] } } },
    notes: [{ id, at: unitOf(d, id)!.at, kind: "shield", n, spell: -LAVASMITH, by: "turn" }],
  };
}
