import type { Hit } from "../spell-damage";
import { spellHit } from "./damage";
import { suffer, type Roll, type Told } from "./duel-effects";
import { shaken } from "./duel-relics";
import { across, alter, coverOf, heroId, onGround, seenFrom, sideOf, unitOf, unitsOf, type Duel, type Ground, type Mate, type Note, type Seat, type Unit } from "./duel-state";
import { dist, inZone, same, type Cell } from "./grid";
import { BLED, steeped } from "./blood";
import { bred, isHeld } from "./osa";
import { bestial } from "./duel-osa";
import { tuned } from "./duel-script";
import { fleshOf } from "./duel-blood";
import { asGripped, gripOf, LANCE, type Grip } from "./lance";
import { play } from "./moves";
import type { SimSpell } from "./spells";

/** The Lance in a fight: where it is, what calls it back, and the spells of the Forgelance that wait for something to happen. The rules themselves: lance.ts. */
export const lanceIn = (d: Duel, seat: Seat): Mate | undefined => d.players[seat].mates.find((m) => m.creature.id === LANCE);
/** Null for whoever has no Lance. */
export const gripIn = (d: Duel, u: Unit): Grip | null => (u.hero && u.spells.some((s) => s.lance) ? gripOf(lanceIn(d, u.seat)?.at ?? null, u.at, !!d.later?.some((l) => l.seat === u.seat)) : null);
/** The spell as its caster can use it now. */
export const heldIn = (d: Duel, u: Unit, s: SimSpell) => tuned(d, u, s.lance ? asGripped(s, gripIn(d, u)) : BLED.has(s.id) ? steeped(s, fleshOf(d, u)) : isHeld(s) ? bred(s, u, bestial(d, u.seat)) : s);
/** Back in the hand of its owner. */
export const recalled = (d: Duel, seat: Seat): Duel => (lanceIn(d, seat) ? { ...d, players: d.players.map((t, i) => (i === seat ? { ...t, mates: t.mates.filter((m) => m.creature.id !== LANCE) } : t)) } : d);
export const lanceNote = (d: Duel, seat: Seat, state: "lanceBack" | "lanceLaid", spell: number): Note => ({ id: heroId(seat), at: d.players[seat].at, kind: "state", state, n: 1, spell, by: "spell" });

const drawn = (h: Hit, by: Unit, x: Unit, melee: boolean, roll: Roll) => {
  const r = spellHit([h], false, by.atk, x.res, { melee })!;
  const n = roll ? Math.min(r.max, r.min + Math.floor(roll() * (r.max - r.min + 1))) : r.avg;
  return by.is.peaceful ? 0 : Math.max(0, Math.floor(n * (1 - (melee ? x.guard.melee : x.guard.ranged) / 100)));
};
/** One blow outside of a cast, and its line in the log. */
export const blow = (d: Duel, h: Hit, by: Unit, x: Unit, spell: number, from: Note["by"], roll: Roll): Told => {
  const n = drawn(h, by, x, dist(by.at, x.at) <= 1, roll);
  const to = unitOf(d, coverOf(d, x.id)) ?? x;
  if (n <= 0) return { duel: d, notes: [] };
  const { duel, parts } = suffer(d, to.id, n);
  return { duel, notes: parts.map((p) => ({ id: p.id, at: p.at, kind: "hurt", n: p.n, spell, by: from })) };
};
/** Moves one fighter by itself: pushed away from a cell, or pulled to it. */
export function shoved(d: Duel, by: Unit, x: Unit, kind: "push" | "pull", cells: number, from: Cell): Duel {
  const seen = seenFrom(d, by);
  const facing = x.id === heroId(across(d, by.side));
  // Everybody else is left out of the zone: it is the cell of this one alone. The caster of the move stands where it goes from.
  const end = play([{ kind, cells, shape: 80, p1: 1, p2: 0, enemy: true, ally: true, caster: "", fromCaster: true, before: false, when: "" }], { ...seen, me: from }, x.at);
  const at = facing ? end.dummy : end.allies.find((a) => a.n === x.id)?.at;
  return at && !same(at, x.at) ? shaken({ ...d, players: alter(d.players, x.id, (t) => ({ ...t, at, before: x.at })) }, x.id, by.side, "shift").duel : d;
}

/** What the marks of those just struck set off. `struck`: who took a blow from this cast; `rammed`: who took a push against an obstacle. */
export function answered(d: Duel, who: number, struck: { id: number; melee: boolean }[], rammed: number[], roll: Roll): Told {
  let next = d;
  const notes: Note[] = [];
  const marks = (id: number, stat: string) => d.active.filter((a) => a.who === id && a.stat === stat && a.wait === 0);
  const add = (t: Told) => { next = t.duel; notes.push(...t.notes); };
  for (const x of struck) {
    for (const a of marks(x.id, "embrace")) {
      next = { ...next, active: [...next.active.filter((o) => o.who !== who || o.spell !== a.spell || o.stat !== "erosion"), { who, seat: a.seat, stat: "erosion", value: a.value, turns: 1, wait: 0, spell: a.spell, n: 90 }] };
    }
    const guard = x.melee && marks(x.id, "parade")[0];
    if (!guard) continue;
    const by = unitOf(next, x.id);
    const rule = by?.spells.find((s) => s.id === guard.spell)?.lance?.riposte;
    next = { ...next, active: next.active.filter((o) => o.who !== x.id || o.spell !== guard.spell) };
    const on = unitOf(next, who);
    if (!by || !rule || !on) continue;
    add(blow(next, rule.hit, by, on, guard.spell, "spell", roll));
    next = shoved(next, by, on, "push", rule.push, by.at);
  }
  for (const id of rammed) {
    const mark = marks(id, "noa")[0];
    const by = mark && unitOf(next, heroId(mark.seat));
    const x = unitOf(next, id);
    const burst = by?.spells.find((s) => s.id === mark.spell)?.lance?.burst;
    if (!mark) continue;
    next = { ...next, active: next.active.filter((o) => o !== mark) };
    if (by && x && burst) add(blow(next, burst, by, x, mark.spell, "spell", roll));
  }
  return { duel: next, notes };
}

/** The circles whose edge someone has just crossed, from where it was. */
const crossed = (d: Duel, x: Unit, from: Cell): Ground[] => d.grounds.filter((g) => g.edge && sideOf(g.seat) !== x.side && !g.edge.done.includes(x.id) && onGround(g, from) !== onGround(g, x.at));
/** Does a step from one cell to another cross such a circle, for this fighter? A walk ends there. */
export const crosses = (d: Duel, x: Unit, from: Cell, to: Cell) => crossed(d, { ...x, at: to }, from).length > 0;
/** Whoever has crossed the edge of a Holmgang since `before` is pulled back to its centre, and struck. */
export function caught(before: Duel, d: Duel, roll: Roll): Told {
  let next = d;
  const notes: Note[] = [];
  if (!d.grounds.some((g) => g.edge)) return { duel: d, notes };
  for (const was of unitsOf(before)) {
    const x = unitOf(next, was.id);
    if (!x) continue;
    for (const g of crossed(next, x, was.at)) {
      // Laid by this very cast: who was inside has crossed nothing.
      if (!before.grounds.some((o) => o.n === g.n)) continue;
      const by = unitOf(next, heroId(g.seat));
      if (!by) continue;
      next = { ...next, grounds: next.grounds.map((o) => (o.n === g.n ? { ...o, edge: { ...o.edge!, done: [...o.edge!.done, x.id] } } : o)) };
      next = shoved(next, by, x, "pull", g.edge!.pull, g.at);
      const r = blow(next, g.edge!.hit, by, unitOf(next, x.id) ?? x, g.spell, "glyph", roll);
      next = r.duel;
      notes.push(...r.notes);
    }
  }
  return { duel: next, notes };
}

/** Everybody else a throwing spear reaches: from the enemy on the aimed cell, the closest one this near. */
export const bounced = (foes: Unit[], aim: Cell, far: number): Unit | undefined =>
  (foes.some((f) => same(f.at, aim)) ? foes.filter((f) => !same(f.at, aim) && dist(f.at, aim) <= far).sort((a, b) => dist(a.at, aim) - dist(b.at, aim))[0] : undefined);
/** The hits of Jormun: along the line to the Lance, or around the caster and around the Lance. */
export const homeHits = (s: SimSpell, hits: Hit[], from: Cell, aim: Cell, lance: Cell | null, c: Cell): Hit[] => {
  const line = (h: Hit) => h.shape === s.lance!.line!.shape;
  if (!same(aim, from)) return hits.filter((h) => line(h) && inZone(h.shape, h.p1, h.p2, from, aim, c));
  return hits.filter((h) => !line(h) && [from, ...(lance ? [lance] : [])].some((o) => inZone(h.shape, h.p1, h.p2, from, o, c)));
};
