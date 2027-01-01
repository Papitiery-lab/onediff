import type { Hit } from "../spell-damage";
import type { Active } from "./bonus";
import { hurtIn, AFTER, type Roll, type Told } from "./duel-effects";
import { blow, shoved } from "./duel-lance";
import { heroId, sideOf, unitAt, unitOf, unitsOf, type Duel, type Held, type Note, type Seat, type Unit } from "./duel-state";
import { inZone, type Cell } from "./grid";
import { leftBehind, STORM, twice, JUDGEMENT } from "./iop";
import { linesFrom, TAMED } from "./osa";
import type { SimSpell } from "./spells";

/** What the marks of a spell do once on someone: the spells of the Iop that wait for a blow, a step, the end of a turn or another cast. The rules themselves: iop.ts. */
const marked = (d: Duel, id: number, stat: Held["stat"]) => d.active.filter((a) => a.who === id && a.stat === stat && a.wait === 0);
/** Those around someone, two cells away at most, itself left out. */
const around = (d: Duel, x: Unit, side: number) => unitsOf(d).filter((u) => u.id !== x.id && u.side !== side && inZone(67, 2, 1, x.at, x.at, u.at));

/** The lines of a spell as they land on this target: Épée du Jugement protects twice as much on a condemned one, Tempête de Puissance grows with a second cast in a row. */
export function linesOn(d: Duel, u: Unit, s: SimSpell, aim: Cell): SimSpell["extras"] {
  if (TAMED.has(s.id)) return linesFrom(s, u.id, unitAt(d, aim)?.id === u.id);
  if (s.id !== JUDGEMENT && s.id !== STORM) return s.extras;
  const on = unitAt(d, aim);
  const had = (stat: Held["stat"]) => !!on && marked(d, on.id, stat).some((a) => a.seat === u.seat);
  if (s.id === JUDGEMENT) return had("condemned") ? twice(s.extras) : s.extras;
  return had("storm") ? s.extras.map((e) => (e.kind === "storm" ? { ...e, min: 2, max: 2 } : e)) : s.extras;
}
/** Tempête de Puissance aimed at another: the enemy left behind is struck again, and done with. */
export function stormed(d: Duel, u: Unit, s: SimSpell, aim: Cell, crit: boolean, roll: Roll): Told {
  const mine = s.id === STORM ? d.active.filter((a) => a.stat === "storm" && a.seat === u.seat) : [];
  if (!mine.length) return { duel: d, notes: [] };
  let next: Duel = { ...d, active: d.active.filter((a) => !mine.includes(a)) };
  const notes: Note[] = [];
  const on = unitAt(d, aim)?.id;
  for (const a of mine) {
    const x = unitOf(next, a.who);
    if (!x || x.id === on) continue;
    for (const h of leftBehind(crit ? s.crit : s.hits, a.value)) { const r = blow(next, h, u, x, s.id, "spell", roll); next = r.duel; notes.push(...r.notes); }
  }
  return { duel: next, notes };
}

/** Friction: an enemy who bears it is pulled to whoever strikes it; the enemies who strike a friend who bears it are pulled to that friend. */
export function rubbed(d: Duel, who: number, struck: number[]): Duel {
  let next = d;
  for (const id of struck) for (const a of marked(d, id, "friction")) {
    const [x, by] = [unitOf(next, id), unitOf(next, who)];
    if (!x || !by || x.side === by.side) continue;
    next = x.side === sideOf(a.seat) ? shoved(next, x, by, "pull", 2, x.at) : shoved(next, by, x, "pull", 2, by.at);
  }
  return next;
}
/** Massacre: a share of what its bearer has just lost goes to its own side around it. `before`: the marks when it was struck. */
export function shared(before: Duel, d: Duel, lost: { id: number; n: number }[]): Told {
  let next = d;
  const notes: Note[] = [];
  for (const { id, n } of lost) for (const a of marked(before, id, "massacre")) {
    const x = unitOf(before, id)!;
    const at = unitOf(next, id) ?? x;
    const part = Math.floor((n * a.value) / 100);
    if (part <= 0) continue;
    for (const u of around(next, at, sideOf(a.seat))) { next = hurtIn(next, u.id, part).duel; notes.push({ id: u.id, at: u.at, kind: "hurt", n: part, spell: a.spell, by: "spell" }); }
  }
  return { duel: next, notes };
}
export const lostIn = (notes: Note[]) => notes.filter((n) => n.kind === "hurt" && !n.own && n.n > 0).map(({ id, n }) => ({ id, n }));

/** Sentence: at the end of the turn of its bearer, the enemies around it are struck. */
export function sentenced(d: Duel, seat: Seat, roll: Roll, only: (u: Unit) => boolean = () => true): Told {
  let next = d;
  const notes: Note[] = [];
  for (const x of unitsOf(d).filter((u) => u.seat === seat && only(u))) for (const a of marked(d, x.id, "sentence")) {
    const by = unitOf(next, heroId(a.seat));
    next = { ...next, active: next.active.filter((o) => o !== a) };
    const line = by?.spells.find((s) => s.id === a.spell)?.extras.find((e) => e.kind === "sentence");
    if (!by || !line) continue;
    const h: Hit = { kind: "damage", el: "f", min: line.min, max: line.max, shape: 80, p1: 1, p2: 0 };
    for (const u of around(next, x, by.side)) { const r = blow(next, h, by, u, a.spell, "turn", roll); next = r.duel; notes.push(...r.notes); }
  }
  return { duel: next, notes };
}
/** Agitation: power for each MP walked. */
export function rushed<A extends Active>(active: A[], who: number, cells: number): A[] {
  const gave = cells > 0 ? active.filter((a) => a.who === who && a.stat === "stride" && a.wait === 0).map((a): A => ({ ...a, stat: "power", value: a.value * cells, n: 2 * AFTER })) : [];
  return gave.length ? [...active, ...gave] : active;
}
