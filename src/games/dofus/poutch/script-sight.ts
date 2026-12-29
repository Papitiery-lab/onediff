import { elementOf, hit, type Attacker, type Target } from "./damage";
import { EL, EVERYWHERE, HEALS, LAUNCHES, LAYS, POINT, rankOf, type Line } from "./script";

/** What a spell of the data is made of, read once: what the computer needs to know before it tries it. */
export type Sight = {
  /** It works on the other side; on those of its caster; on its caster alone. */
  foes: boolean; mates: boolean; self: boolean;
  /** Its caster moves; it puts something on the board (a creature, a trap, a glyph, a rune, a portal). */
  leaps: boolean; lays: boolean;
  /** How far from the aimed cell it still reaches. */
  wide: number;
};
const CREATES = new Set([181, 180, 1008, 1011, 1181, 1097]);
const LEAPS = new Set([4, 8, 1041, 1042, 1104, 1097]);
const sights = new Map<number, Sight>();
export function sightOf(spell: number): Sight {
  let s = sights.get(spell);
  if (s) return s;
  s = { foes: false, mates: false, self: false, leaps: false, lays: false, wide: 0 };
  sights.set(spell, s);
  const on = new Set<string>();
  const walk = (id: number, grade: number | undefined, top: boolean) => {
    const r = rankOf(id, grade);
    if (!r || on.has(`${id}.${r.grade}`)) return;
    on.add(`${id}.${r.grade}`);
    for (const l of r.lines) {
      const k = l.who.kinds;
      if (/[AHILMDJ]/.test(k)) s!.foes = true;
      if (/[aghlmdij]/.test(k)) s!.mates = true;
      if (/^[Cc]*$/.test(k)) s!.self = true;
      if (LEAPS.has(l.a)) s!.leaps = true;
      if (CREATES.has(l.a) || LAYS.has(l.a)) s!.lays = true;
      if (l.shape !== POINT && !EVERYWHERE.has(l.shape) && l.p1 < 9 && top) s!.wide = Math.max(s!.wide, l.p1);
      if (LAUNCHES.has(l.a)) walk(l.dice, l.side, top && (l.a === 1160 || l.a === 2160 || l.a === 792));
    }
  };
  walk(spell, undefined, true);
  return s;
}

/** The average damage one launch of a spell of the data would do to someone, all at once or later: traps, glyphs, poisons. Its masks of sides count, not its states: only an idea of it. */
const burns = new Map<string, [Line, number][]>();
function strikes(spell: number, grade: number | undefined): [Line, number][] {
  const r = rankOf(spell, grade);
  if (!r) return [];
  const id = `${spell}.${r.grade}`;
  let l = burns.get(id);
  if (l) return l;
  burns.set(id, (l = []));
  // Lines that ask opposite things of a state are never played together: each set counts for its share.
  const share = (x: Line) => { const asks = x.who.with.length + x.who.without.length + x.who.byWith.length + x.who.byWithout.length + x.who.counts.length; return asks ? 1 / Math.max(1, r.lines.filter((o) => o.a === x.a && o.who.with.length + o.who.without.length + o.who.byWith.length + o.who.byWithout.length + o.who.counts.length > 0).length) : 1; };
  for (const x of r.lines) {
    if (!/[AHLMDa]/.test(x.who.kinds)) continue;
    if (EL[x.a]) l.push([x, share(x) * (x.odds ? x.odds / 100 : 1)]);
    else if (LAUNCHES.has(x.a)) l.push(...strikes(x.dice, x.side || undefined).map(([o, n]): [Line, number] => [o, n * share(x)]));
  }
  return l;
}
export const harmOf = (spell: number, grade: number | undefined, by: Attacker, res: Target) =>
  strikes(spell, grade).reduce((n, [l, share]) => n + share * hit((l.dice + Math.max(l.dice, l.side)) / 2, elementOf(EL[l.a], by.chars), by, res), 0);
/** Does it work on those it is laid for in another way: AP or MP taken, moves, states? */
export const harms = (spell: number, grade?: number) => (rankOf(spell, grade)?.lines ?? []).some((l) => !EL[l.a] && !HEALS[l.a] && /[AHLMDa]/.test(l.who.kinds));
