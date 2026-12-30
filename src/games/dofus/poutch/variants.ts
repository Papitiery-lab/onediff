/* A spell or its variant, never both: which ones a build takes into a fight. */
import { elementsOf, type ElementKey } from "../modes";
import type { Build } from "../model";
import { usable } from "./duel";
import type { Sheet } from "./sheet";
import type { SimSpell } from "./spells";

const LETTER: Record<ElementKey, string> = { str: "e", int: "f", cha: "w", agi: "a" };

/** The choices a class has: a spell with its variant, in the order they are learned. The six lineage spells are one choice. */
export function choicesOf(spells: SimSpell[]): SimSpell[][] {
  const own = spells.filter((s) => !s.common && !s.weapon);
  const first = own.filter((s) => s.variantOf === undefined && !s.lineage).map((s) => [s, ...own.filter((v) => v.variantOf === s.id)]);
  const lineage = own.filter((s) => s.lineage);
  return [...first, ...(lineage.length ? [lineage] : [])].sort((a, b) => a[0].level - b[0].level);
}

/** The spells a class is known for, taken over the other one of their pair: Mot Alchimique, which brings the vials of the Eniripsa. */
const KNOWN_FOR = new Set([25802]);

/** Without a choice from the player: the spell itself, or its variant when that one hits in an element of the build and the spell hits in another. A spell our fights cannot play gives way too. */
function auto(choice: SimSpell[], el: readonly ElementKey[], played: boolean): SimSpell {
  const [base, ...rest] = choice;
  const known = played && choice.find((s) => KNOWN_FOR.has(s.id) && usable(s));
  if (known) return known;
  const letters = new Set(["b", ...el.map((k) => LETTER[k])]);
  const mine = (s: SimSpell) => s.hits.some((h) => letters.has(h.el));
  if (!usable(base)) return rest.find((s) => usable(s) && mine(s)) ?? rest.find(usable) ?? base;
  return el.length && base.hits.length && !mine(base) ? (rest.find((s) => usable(s) && mine(s)) ?? base) : base;
}

/** The spell taken in a choice. `picks`: the variants the player chose, undefined to follow the elements. One not learned yet at this level cannot be taken. */
export function takenIn(choice: SimSpell[], picks: readonly number[] | undefined, el: readonly ElementKey[], level: number, played = true): SimSpell {
  const known = choice.filter((s) => s.level <= level);
  if (!known.length) return choice[0];
  return picks ? (known.find((s) => picks.includes(s.id)) ?? known[0]) : auto(known, el, played);
}

/** The elements a build is made for: those its player said, else those of its stats. */
export const elementsIn = (sheet: Pick<Sheet, "atk">, mode?: Build["mode"]): ElementKey[] => {
  const { chars: c, elementDamage: d } = sheet.atk;
  return mode?.el?.length ? mode.el : elementsOf({ str: c.earth, int: c.fire, cha: c.water, agi: c.air, dmgEarth: d.earth, dmgFire: d.fire, dmgWater: d.water, dmgAir: d.air });
};

/** Everything a fighter has at hand: one spell of each choice, and the common ones. The choices of a build only count for its own class. `played`: false for the computer, which makes more of the other spell. */
export function takenBy(spells: SimSpell[], build: Pick<Build, "cls" | "spells" | "mode"> | null, cls: string, sheet: Pick<Sheet, "atk">, played = true): SimSpell[] {
  const picks = build?.cls === cls ? build.spells : undefined;
  const level = sheet.atk.level ?? 200;
  const el = elementsIn(sheet, build?.mode);
  const taken = new Set(choicesOf(spells).map((c) => takenIn(c, picks, el, level, played).id));
  return spells.filter((s) => s.level <= level && (s.common || s.weapon || taken.has(s.id)));
}

/** The picks once the player takes this spell in its choice. */
export const pick = (choices: SimSpell[][], taken: ReadonlySet<number>, id: number): number[] =>
  choices.flatMap((c) => { const s = c.some((x) => x.id === id) ? c.find((x) => x.id === id) : c.find((x) => taken.has(x.id)); return s && s !== c[0] ? [s.id] : []; });
