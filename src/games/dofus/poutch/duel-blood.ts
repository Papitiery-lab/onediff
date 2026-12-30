import { shaken } from "./duel-relics";
import { BERSERK, costOf, DEEP, ends, PILLORY, RITUAL, SACRIFICE, SWORDS, type Flesh } from "./blood";
import { total } from "./bonus";
import { healIn, hurtIn, type Told } from "./duel-effects";
import { shoved } from "./duel-lance";
import { alter, heroId, holdOf, onGround, sideOf, unitOf, unitsOf, type Duel, type Held, type Note, type Seat, type Unit } from "./duel-state";
import { inZone } from "./grid";
import type { SimSpell } from "./spells";
import { leave } from "./summons";

/** What the spells of the Sacrieur do in a fight, beside their lines. The rules themselves: blood.ts. */
const marks = (d: Duel, stat: Held["stat"]) => d.active.filter((a) => a.stat === stat && a.wait === 0);
export function fleshOf(d: Duel, u: Unit): Flesh {
  const mine = d.active.filter((a) => a.who === u.id);
  return { pain: u.pain, hp: u.hp, eroded: u.eroded, stage: total(mine, "maim"), raging: mine.some((a) => a.stat === "berserk") };
}
/** Life given up: a share of what is left, straight through the shields. It is no blow. */
export function given(d: Duel, u: Unit, pct: number, spell: number): Told {
  const n = Math.floor(((unitOf(d, u.id)?.hp ?? 0) * pct) / 100);
  return n > 0 ? { duel: { ...d, players: alter(d.players, u.id, (x) => ({ ...x, hp: x.hp - n })) }, notes: [{ id: u.id, at: u.at, kind: "hurt", n, spell, by: "spell", own: true }] } : { duel: d, notes: [] };
}
/** Before a spell goes off: a second Mutilation or Berserk takes the first away, any other cost is paid. */
export function paid(d: Duel, u: Unit, s: SimSpell): Told {
  if (ends(s, fleshOf(d, u))) return { duel: { ...d, active: d.active.filter((a) => a.who !== u.id || a.spell !== s.id) }, notes: [] };
  return given(d, u, costOf(s), s.id);
}
/** Berserk goes as soon as the pain does. */
export function calmed(d: Duel): Duel {
  const gone = marks(d, "berserk").filter((a) => (unitOf(d, a.who)?.pain ?? 0) < DEEP).map((a) => a.who);
  return gone.length ? { ...d, active: d.active.filter((a) => a.spell !== BERSERK || !gone.includes(a.who)) } : d;
}
/** The start of a turn under Mutilation: more life goes, and the mark grows. */
export function maimed(d: Duel, seat: Seat): Told {
  const a = marks(d, "maim").find((x) => x.who === heroId(seat));
  const u = a && unitOf(d, a.who);
  if (!u) return { duel: d, notes: [] };
  return given({ ...d, active: d.active.map((x) => (x === a ? { ...x, value: Math.min(3, x.value + 1) } : x)) }, u, 10, a.spell);
}
/** Sacrifice: the Swords in the zone go, and leave half of their life to their master. */
export function offered(d: Duel, u: Unit, s: SimSpell, from: Unit["at"]): Told {
  const gone = s.id !== SACRIFICE ? [] : unitsOf(d).filter((x) => x.seat === u.seat && !!x.mate && SWORDS.includes(x.mate.creature.id) && inZone(67, 2, 0, from, from, x.at));
  if (!gone.length) return { duel: d, notes: [] };
  const n = Math.floor(gone.reduce((sum, x) => sum + x.hp, 0) / 2);
  const left: Duel = { ...d, players: d.players.map((t, i) => (i === u.seat ? { ...t, mates: leave(t.mates, gone.map((x) => x.id)) as typeof t.mates } : t)) };
  const r = healIn(left, u.id, n);
  return { duel: r.duel, notes: r.n ? [{ id: u.id, at: u.at, kind: "heal", n: r.n, spell: s.id, by: "spell" }] : [] };
}

/** Two fighters trade places, when nothing holds them. */
export function traded(d: Duel, a: number, b: number): Duel {
  const [x, y] = [unitOf(d, a), unitOf(d, b)];
  if (!x || !y || a === b || [x, y].some((u) => holdOf(u.is).port || u.mate?.creature.still)) return d;
  const swapped = { ...d, players: alter(alter(d.players, a, (t) => ({ ...t, at: y.at, before: x.at })), b, (t) => ({ ...t, at: x.at, before: y.at })) };
  return shaken(shaken(swapped, a, y.side, "port").duel, b, x.side, "port").duel;
}

/** Damage someone has just suffered. `by`: who struck, when it was a blow; `melee`: from beside. */
export type Wound = { id: number; n: number; by?: number; melee?: boolean };
const LOOKED = new Set<Held["stat"]>(["torment", "infusion", "bond", "thorns", "pillory", "penance", "ritual", "vulture"]);
/** What these wounds set off. `before`: the marks when they came. */
export function bled(before: Duel, d: Duel, wounds: Wound[]): Told {
  let next = d;
  const notes: Note[] = [];
  if (!wounds.length || !before.active.some((a) => LOOKED.has(a.stat) && a.wait === 0)) return { duel: d, notes };
  const heal = (id: number, n: number, spell: number) => { const at = unitOf(next, id)?.at; const r = healIn(next, id, n); next = r.duel; if (at && r.n) notes.push({ id, at, kind: "heal", n: r.n, spell, by: "spell" }); };
  const hurt = (x: Unit, n: number, spell: number) => { next = hurtIn(next, x.id, n).duel; notes.push({ id: x.id, at: x.at, kind: "hurt", n, spell, by: "spell" }); };
  /** The ritual holds as long as its caster stays in its glyph. */
  const bound = (a: Held) => { const u = unitOf(next, heroId(a.seat)); return u && next.grounds.some((g) => g.seat === a.seat && g.spell === RITUAL && onGround(g, u.at)) ? u : null; };
  for (const w of wounds.filter((x) => x.n > 0)) {
    const [from, by] = [unitOf(before, w.id), w.by === undefined ? undefined : unitOf(next, w.by)];
    if (!from) continue;
    const foe = !by || by.side !== from.side;
    for (const a of [...marks(before, "torment"), ...marks(before, "vulture")]) if (a.who === w.id && by && by.id !== w.id) heal(by.id, Math.floor((w.n * a.value) / 100), a.spell);
    for (const a of marks(before, "infusion")) if (heroId(a.seat) === w.id) heal(a.who, Math.floor((w.n * a.value) / 100), a.spell);
    if (w.melee) {
      for (const a of marks(before, "thorns")) if (a.who === w.id) for (const x of unitsOf(next)) if (x.side !== from.side && inZone(81, 1, 0, from.at, from.at, x.at)) hurt(x, w.n, a.spell);
      for (const a of marks(before, "pillory")) if (a.who === w.id) {
        const u = unitOf(next, heroId(a.seat));
        if (!u) continue;
        heal(u.id, Math.floor((u.max * a.value) / 100), a.spell);
        if (u.pain < DEEP) next = { ...next, active: next.active.filter((o) => o.who !== w.id || o.spell !== PILLORY) };
      }
    }
    for (const a of marks(before, "ritual")) {
      const u = bound(a);
      const x = unitOf(next, a.who);
      if (u && x && w.id === u.id) hurt(x, w.n, a.spell);
      else if (u && w.id === a.who) hurt(u, w.n, a.spell);
    }
    for (const a of marks(before, "bond")) if (heroId(a.seat) === w.id && foe) {
      const [u, x] = [unitOf(next, w.id), unitOf(next, a.who)];
      if (u && x) next = shoved(next, x, u, "pull", 2, x.at);
    }
    for (const a of marks(before, "penance")) {
      const u = heroId(a.seat);
      const bearer = unitOf(before, a.who);
      if (!bearer) continue;
      if (a.who === u) { if (w.id === u && by) next = traded(next, u, by.id); }
      else if (bearer.side === sideOf(a.seat) ? w.id === a.who : w.id === u) next = traded(next, u, a.who);
    }
  }
  return { duel: next, notes };
}
