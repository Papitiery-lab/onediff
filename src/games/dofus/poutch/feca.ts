import type { BuffStat } from "../spell-damage";

/**
 * The Féca: its glyphs, the armours they give, the Star of the Shepherd that shares them, and its shields. Read in the game data (conditions and masks of each spell); what they do in a fight is
 * in duel-feca.ts. TO CHECK IN THE GAME: 15 % of the element once, not twice; how long the MP of Barricade and the power of Bastion stay; the enemy who takes the blows of its own side when Égide is aimed at it.
 */
/** The class, by its name on the site. */
export const FECA = "feca";
export const BARRICADE = 12979;
export const BASTION = 12995;
export const SHIELD = 12982;
export const WARNING = 12997;
export const MOVE = 12986;
export const DEFIANCE = 12988;
export const AEGIS = 13018;
export const BARRIER = 13019;
export const MUSTER = 13020;
export const EXCURSION = 13024;
export const WATCH = 13025;
export const ATARAXIA = 13027;
const FOLD = 12991;

/** Its elemental glyphs. */
export const ELEMENT: Record<number, "earth" | "fire" | "water" | "air"> = { 12987: "earth", 13021: "earth", 12985: "fire", 13025: "fire", 12990: "water", 13023: "water", 12992: "air", 13013: "air" };
export const RES_OF = { earth: "resEarth", fire: "resFire", water: "resWater", air: "resAir" } as const satisfies Record<string, BuffStat>;
export const CHAR_OF = { earth: "str", fire: "int", water: "cha", air: "agi" } as const satisfies Record<string, BuffStat>;
/** % of the element for a Féca in its glyph, and for a friend under the Star. */
export const ARMOUR = 15;
/** Of each characteristic, with Mise en Garde. */
export const WARNED = 200;
/** Glyphs that give the Star to whoever stands there. */
export const STARRY = new Set([FOLD, AEGIS]);

export const LANTERN = 7841;
export const AEGIS_BODY = 5903;
/** The creatures that are only things: no Star for them, and Égide does not cover the first two. */
export const THINGS = [7864, 7865, 5903, 5910, LANTERN];
export const UNCOVERED = [7864, 7865];

/** Spells whose lines say nothing of what they do: the fight plays them on its own. */
export const SINGULAR = new Set([AEGIS, MUSTER, EXCURSION, WARNING, MOVE]);
/** Spells that light the Lantern, or raise a shield, on a free cell, and do the rest anywhere. `true`: on an enemy too. */
export const ANYWHERE = new Map([[BARRICADE, false], [BASTION, false], [DEFIANCE, true], [BARRIER, true], [AEGIS, true], ...Object.keys(ELEMENT).map((id) => [Number(id), true] as const)]);
