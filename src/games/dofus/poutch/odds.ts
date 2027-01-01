import mates from "../data/mates.json";
import { ARENAS, startsOf } from "./arenas";
import { think } from "./brain";
import { castIn, newDuel, refusalIn, spellIn, stepTurn, unitOf, walkIn, type Duel, type Hero } from "./duel";

/** How often a team wins: the computer plays both sides, fight after fight, against the teams of the tournaments. */
export type Bout = { heroes: Hero[]; /** Its rank among the arenas of that size. */ arena: number; seed: number; /** Time to think for a turn. */ ms: number };

/** Past this round, the side with the most life left wins. */
const ROUNDS = 20;
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const left = (d: Duel, side: number) => d.players.reduce((n, p, i) => n + (i % 2 === side ? Math.max(0, p.hp) / p.max : 0), 0);

/** A whole fight. True when the first side wins. */
export function playOut({ heroes, arena, seed, ms }: Bout): boolean {
  const size = heroes.length / 2;
  const fields = ARENAS.filter((a) => a.team === size > 1);
  const field = fields[arena % fields.length];
  const roll = dice(seed);
  let d = newDuel({ heroes, cells: startsOf(field, size), walls: field.walls, field: field.field, roll });
  while (d.over === null && d.turn <= ROUNDS) {
    // The dice may spoil a plan: it thinks once more, as in a real fight.
    for (let again = 0; again < 2 && d.over === null; again++) {
      let spoiled = false;
      for (const x of think(d, { ms, alone: true })) {
        const u = unitOf(d, x.who);
        if (!u || d.over !== null) break;
        if ("walk" in x) { const w = walkIn(d, x.who, x.walk, roll); if (w) d = w.duel; else spoiled = true; continue; }
        const s = spellIn(d, x.who, x.spell);
        if (s && refusalIn(d, x.who, s, x.aim) === null) d = castIn(d, x.who, s, x.aim, roll).duel;
        else spoiled = true;
      }
      if (!spoiled) break;
    }
    if (d.over === null) d = stepTurn(d, roll).duel;
  }
  return d.over !== null ? d.over === 0 : left(d, 0) > left(d, 1);
}

const GOOD: Record<string, readonly string[] | undefined> = mates;
/**
 * The teams to meet: every class in 1v1, every duo that won in a tournament in 2v2, and in 3v3 the trios where each one goes with the two others. A class the
 * tournaments say nothing of still comes up, beside those that go with the most teams.
 */
export function teamsOf(size: number, classes: readonly string[]): string[][] {
  if (size === 1) return classes.map((c) => [c]);
  const fit = (a: string, b: string) => !!GOOD[a]?.includes(b) || !!GOOD[b]?.includes(a);
  const duos = classes.flatMap((a, i) => classes.slice(i + 1).filter((b) => fit(a, b)).map((b) => [a, b]));
  const full = size === 2 ? duos : duos.flatMap(([a, b]) => classes.slice(classes.indexOf(b) + 1).filter((c) => fit(a, c) && fit(b, c)).map((c) => [a, b, c]));
  const asked = [...classes].sort((a, b) => (GOOD[b]?.length ?? 0) - (GOOD[a]?.length ?? 0));
  const alone = classes.filter((c) => !full.some((t) => t.includes(c)));
  return [...full, ...alone.flatMap((c) => [0, 1].map((k) => [c, ...asked.filter((x) => x !== c).slice(k * (size - 1), (k + 1) * (size - 1))]))];
}
/** The same list in another order, always the same for a seed: the first results already speak for the whole. */
export function shuffled<T>(l: readonly T[], seed: number): T[] {
  const roll = dice(seed);
  const out = [...l];
  for (let i = out.length - 1; i > 0; i--) { const k = Math.floor(roll() * (i + 1)); [out[i], out[k]] = [out[k], out[i]]; }
  return out;
}

export type Score = { team: string[]; won: boolean };
/** The share of fights won, in %, and how far off it may be: 19 times out of 20, the real one is within `off`. */
export function rateOf(l: readonly Pick<Score, "won">[]): { pct: number; off: number } {
  const [n, won] = [l.length, l.filter((x) => x.won).length];
  // Two wins and two losses more, so that a few fights never look like a certainty.
  const p = (won + 2) / (n + 4);
  return { pct: n ? Math.round((100 * won) / n) : 0, off: Math.ceil(196 * Math.sqrt((p * (1 - p)) / (n + 4))) };
}
/** Against each class met, the hardest first. */
export function byClass(l: readonly Score[]): { cls: string; n: number; pct: number }[] {
  const seen = [...new Set(l.flatMap((x) => x.team))];
  return seen.map((cls) => { const met = l.filter((x) => x.team.includes(cls)); return { cls, n: met.length, pct: rateOf(met).pct }; }).sort((a, b) => a.pct - b.pct || b.n - a.n);
}
