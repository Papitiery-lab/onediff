/* A spell or its variant, never both: which ones a build takes into a fight. */
import { elementsOf, type ElementKey } from "../modes";
import type { Build } from "../model";
import { usable } from "./duel";
import { thrustOf } from "./pushes";
import type { Sheet } from "./sheet";
import type { SimSpell } from "./spells";

const LETTER: Record<ElementKey, string> = { str: "e", int: "f", cha: "w", agi: "a" };

/** The choices a class has: a spell with its variant, in the order they are learned, then the common spells, which come in pairs too. The six lineage spells are one choice. */
export function choicesOf(spells: SimSpell[]): SimSpell[][] {
  const common = spells.filter((s) => s.common);
  const own = spells.filter((s) => !s.common && !s.weapon);
  const first = own.filter((s) => s.variantOf === undefined && !s.lineage).map((s) => [s, ...own.filter((v) => v.variantOf === s.id)]);
  const lineage = own.filter((s) => s.lineage);
  return [...first, ...(lineage.length ? [lineage] : [])].sort((a, b) => a[0].level - b[0].level)
    .concat(common.filter((s) => s.variantOf === undefined).map((s) => [s, ...common.filter((v) => v.variantOf === s.id)]));
}

/** The spells a class is known for, taken over the other one of their pair: Mot Alchimique, which brings the vials of the Eniripsa. */
const KNOWN_FOR = new Set([25802]);

/** What the computer takes over the other one of their pair, for a class whose players nearly all do in the videos we went through, once it won us more fights:
 * Prémonition, Cadran de Xélor, Conservation, Espace-temps; Main de Pandawa. */
const COMPUTER_TAKES = new Set([13293, 13258, 13291, 13297, 24039]);

/** The same, for a build whose main element is this one. Iop in Fire: Tumulte, Conquête and Rassemblement. Not Colère de Iop in Earth: in its hands it won less (74 % against 67 %, 210 fights, 31/12/2026). */
const COMPUTER_TAKES_IN: Partial<Record<ElementKey, Set<number>>> = { int: new Set([13144, 13148, 13136]) };

/** From this much pushback damage on, a gear is made to push: it takes the spells that do. */
export const PUSHER = 300;

/** Without a choice from the player: the spell itself, or its variant when that one hits in an element of the build and the spell hits in another. A spell our fights cannot play gives way too. */
function auto(choice: SimSpell[], el: readonly ElementKey[], played: boolean, push = 0): SimSpell {
  const [base, ...rest] = choice;
  const shover = push >= PUSHER && choice.filter((s) => usable(s) && thrustOf(s)).sort((a, b) => thrustOf(b) / Math.max(1, b.ap) - thrustOf(a) / Math.max(1, a.ap))[0];
  if (shover) return shover;
  const known = played && choice.find((s) => KNOWN_FOR.has(s.id) && usable(s));
  if (known) return known;
  const seen = !played && choice.find((s) => (COMPUTER_TAKES.has(s.id) || COMPUTER_TAKES_IN[el[0]]?.has(s.id)) && usable(s));
  if (seen) return seen;
  const letters = new Set(["b", ...el.map((k) => LETTER[k])]);
  const mine = (s: SimSpell) => s.hits.some((h) => letters.has(h.el));
  if (!usable(base)) return rest.find((s) => usable(s) && mine(s)) ?? rest.find(usable) ?? base;
  return el.length && base.hits.length && !mine(base) ? (rest.find((s) => usable(s) && mine(s)) ?? base) : base;
}

/** The spell taken in a choice. `picks`: the variants the player chose, undefined to follow the elements. One not learned yet at this level cannot be taken. */
export function takenIn(choice: SimSpell[], picks: readonly number[] | undefined, el: readonly ElementKey[], level: number, played = true, push = 0): SimSpell {
  const known = choice.filter((s) => s.level <= level);
  if (!known.length) return choice[0];
  const said = picks && known.find((s) => picks.includes(s.id));
  // A build that chose its spells before the common ones had a choice says nothing of them.
  return said ?? (picks && !choice[0].common ? known[0] : auto(known, el, played, push));
}

/** The elements a build is made for: those its player said, else those of its stats. */
export const elementsIn = (sheet: Pick<Sheet, "atk">, mode?: Build["mode"]): ElementKey[] => {
  const { chars: c, elementDamage: d } = sheet.atk;
  return mode?.el?.length ? mode.el : elementsOf({ str: c.earth, int: c.fire, cha: c.water, agi: c.air, dmgEarth: d.earth, dmgFire: d.fire, dmgWater: d.water, dmgAir: d.air });
};

/** Everything a fighter has at hand: one spell of each choice, the common ones included. The choices of a build only count for its own class. `played`: false for the computer, which makes more of the other spell. */
export function takenBy(spells: SimSpell[], build: Pick<Build, "cls" | "spells" | "mode"> | null, cls: string, sheet: Pick<Sheet, "atk">, played = true): SimSpell[] {
  const picks = build?.cls === cls ? build.spells : undefined;
  const level = sheet.atk.level ?? 200;
  const el = elementsIn(sheet, build?.mode);
  const taken = new Set(choicesOf(spells).map((c) => takenIn(c, picks, el, level, played, sheet.atk.pushDamage).id));
  return spells.filter((s) => s.level <= level && (s.weapon || taken.has(s.id)));
}

/** The picks once the player takes this spell in its choice: the variants, and both spells of the common pairs (see `takenIn`). */
export const pick = (choices: SimSpell[][], taken: ReadonlySet<number>, id: number): number[] =>
  choices.flatMap((c) => { const s = c.some((x) => x.id === id) ? c.find((x) => x.id === id) : c.find((x) => taken.has(x.id)); return s && (s !== c[0] || s.common) ? [s.id] : []; });

/** In the bar: the best spells of the build first, in their order, then the most useful (`worth`, see order.ts), then as they are learned. */
export const inBar = (deck: readonly number[] | undefined, worth?: ReadonlyMap<number, number>) => (a: SimSpell, b: SimSpell): number => {
  const rank = (s: SimSpell) => { const i = deck?.indexOf(s.id) ?? -1; return i < 0 ? 999 : i; };
  return rank(a) - rank(b) || (worth?.get(b.id) ?? 0) - (worth?.get(a.id) ?? 0) || a.level - b.level;
};
/** The picks and the order that put these spells in the bar: the other pairs keep what they had. */
export function withDeck(choices: SimSpell[][], taken: ReadonlySet<number>, deck: readonly number[]): { spells: number[]; deck: number[] } {
  const now = new Set(choices.map((c) => (c.find((s) => deck.includes(s.id)) ?? c.find((s) => taken.has(s.id)) ?? c[0]).id));
  return { spells: choices.flatMap((c) => { const s = c.find((x) => now.has(x.id))!; return s === c[0] && !s.common ? [] : [s.id]; }), deck: [...deck] };
}
/** The same order once one spell of a pair takes the place of the other. */
export const swapped = (choices: SimSpell[][], deck: readonly number[] | undefined, id: number): number[] | undefined => deck?.map((d) => (choices.some((c) => c.some((s) => s.id === d) && c.some((s) => s.id === id)) ? id : d));
