import type { Extra, Hit } from "../spell-damage";
import type { SimSpell } from "./spells";
import type { Creature } from "./summons";

/**
 * The Osamodas and its creatures: the spells that change with who they aim at, or that wait for something. Read in the game data (conditions and masks of each spell); what they do in a fight
 * is in duel-osa.ts. TO CHECK IN THE GAME: Cortège Sauvage spares the creatures already there until the next turn; Communion Animale splits each blow in equal parts, and leaves its caster out
 * when cast on oneself; a creature on a leash stops beside its master; the Vitality of the Gobgob grows by half of what it was at first; the shape of the zone of Serres du Vautour.
 */
export const OSAMODAS = "osamodas";
export const CORTEGE = 31119;
export const PACT = 31141;
export const COMMUNION = 31142;
export const MARTINET = 31147;
export const LEASH = 31152;
export const RELAY = 31130;
export const REBIRTH = 31184;
export const GOBBLE = 31172;
export const GUARD = 31173;
export const GHOSTS = 31442;
export const COPY = 31441;
const HOP = 31121;
const GUST = 31124;

/** Its twelve creatures, and the spell each one plays when Martinet calls it. */
export const WHIPPED: Record<number, number> = { 8070: 31156, 8071: 31157, 8072: 31159, 8073: 31161, 8074: 31164, 8075: 31165, 8076: 31168, 8077: 31169, 8078: 31174, 8079: 31179, 8080: 31180, 8081: 31183 };
export const isBeast = (c: Pick<Creature, "id">) => WHIPPED[c.id] !== undefined;
/** The two Gobgobs, by the spell that brings them: one at a time, and the wait starts at its end. */
export const GOBS: Record<number, number> = { 31131: 8082, 31153: 8083 };
export const GOB_WAIT = 2;
/** The spells that bring them all. */
export const CALLS = new Set([31115, 31116, 31117, 31118, 31126, 31127, 31128, 31129, 31148, 31149, 31150, 31151]);
export const isCall = (id: number) => CALLS.has(id) || GOBS[id] !== undefined;

/** % more damage and heals for each creature given up to the pact, by the slots it takes; the share of its life that goes to its master; the turns it all lasts. */
export const PACT_GIVES = [0, 3, 6, 9];
export const PACT_LIFE = 30;
export const PACT_TURNS = 3;
/** Both ends of a relay stand this close to their master. */
export const RELAY_FAR = 5;

/** Spells whose lines say nothing of what they do: the fight plays them on its own. */
export const ON_ITS_OWN = new Set([GOBBLE, GHOSTS, COPY]);
/** Their text says "if", and all of it is played. */
export const TAMED = new Set([31112, CORTEGE, PACT, COMMUNION, MARTINET, LEASH, RELAY, 31131, 31153, 31162, 31163, REBIRTH, GOBBLE, GUARD, GHOSTS, COPY]);
/** Those that change with their caster. */
const HELD = new Set([PACT, RELAY, GOBBLE, COPY]);
export const isHeld = (s: SimSpell) => HELD.has(s.id);

/** The spell as its caster can use it now. `bestial`: the pact is on, casting it again only ends it. */
export function bred(s: SimSpell, u: { hp: number; max: number }, bestial: boolean): SimSpell {
  if (s.id === PACT) return bestial ? { ...s, buffs: [], extras: [] } : s;
  if (s.id === RELAY) return { ...s, moves: [] };
  if (s.id === COPY) return { ...s, dies: false };
  const line = s.extras.find((e) => e.kind === "gobble");
  if (!line) return s;
  const n = Math.floor(((u.hp * 2 >= u.max ? u.hp : u.max - u.hp) * line.min) / 100);
  const hit: Hit = { kind: "damage", el: "n", min: n, max: n, ...line.zone, raw: true };
  return { ...s, hits: [hit], crit: [], extras: [] };
}
/** The movements that only a summon undergoes: thrown over the caster by Saute-granouille, or pushing back those around it with Aéropique. */
export const movedBy = (s: SimSpell, onSummon: boolean): SimSpell => (s.id === HOP ? { ...s, moves: s.moves.flatMap((m) => (m.kind !== "mirrorTarget" ? [m] : onSummon ? [{ ...m, enemy: true }] : [])) }
  : s.id === GUST && !onSummon ? { ...s, moves: s.moves.filter((m) => m.shape !== 81) } : s);

const ALL = { shape: 97, p1: 1, p2: 0 };
/** The lines of a spell, cast by `who` on itself or on another. */
export function linesFrom(s: SimSpell, who: number, own: boolean): Extra[] {
  if ((s.id === COMMUNION || s.id === LEASH) && own) return s.extras.map((e) => ({ ...e, to: 8, zone: ALL }));
  if (s.id === GUARD) return s.extras.map((e) => ({ ...e, min: who, max: who }));
  return s.id === RELAY ? [] : s.extras;
}
