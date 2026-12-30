import { shaken } from "./duel-relics";
import type { BuffStat } from "../spell-damage";
import { bonusOf, total } from "./bonus";
import { AFTER, healIn, type Roll, type Told } from "./duel-effects";
import { alter, crowd, heroId, holdOf, unitAt, unitOf, unitsOf, type Duel, type Held, type Mate, type Note, type Seat, type Unit } from "./duel-state";
import { traded } from "./duel-blood";
import { dist, flood, key, same, type Cell } from "./grid";
import { COPY, GHOSTS, GOBBLE, GOBS, isBeast, isCall, LEASH, PACT, PACT_GIVES, PACT_LIFE, PACT_TURNS, REBIRTH, RELAY, RELAY_FAR } from "./osa";
import type { SimSpell } from "./spells";
import { ILLUSION, leave } from "./summons";

/** What the spells of the Osamodas do in a fight, beside their lines. The rules themselves: osa.ts. Martinet, which casts other spells, is in duel.ts. */
const marks = (d: Duel, stat: BuffStat, seat: Seat) => d.active.filter((a) => a.stat === stat && a.seat === seat && a.wait === 0);
export const bestial = (d: Duel, seat: Seat) => marks(d, "bestial", seat).length > 0;
const without = (d: Duel, seat: Seat, gone: number[]): Duel => ({ ...d, players: d.players.map((t, i) => (i === seat ? { ...t, mates: leave(t.mates, gone) as Mate[] } : t)) });
const mark = (u: Unit, who: number, spell: number, stat: BuffStat, value: number, turns: number, n = 3 * AFTER): Held => ({ who, seat: u.seat, stat, value, turns, wait: 0, spell, n });
/** Casts so old that no cooldown holds them any more. */
const LONG_AGO = 20;

/** The pact is over: its bonuses go, and every creature can be called again. */
export function unbound(d: Duel, seat: Seat): Duel {
  return {
    ...d, active: d.active.filter((a) => a.spell !== PACT || a.seat !== seat),
    players: d.players.map((t, i) => (i === seat ? { ...t, casts: t.casts.map((c) => (isCall(c.spell) && c.turn < d.turn + 1 ? { ...c, turn: d.turn - LONG_AGO } : c)) } : t)),
  };
}
/** Pacte Bestial: the creatures on the board, then each one that comes, are given up for damage, heals and life. `was`: the pact was on before this cast. */
export function pledged(d: Duel, u: Unit, s: SimSpell, was: boolean): Told & { dead: number[] } {
  if (s.id === PACT && was) return { duel: unbound(d, u.seat), notes: [], dead: [] };
  const given = bestial(d, u.seat) && (s.id === PACT || s.summon) ? unitsOf(d).filter((x) => x.seat === u.seat && !!x.mate && isBeast(x.mate.creature)) : [];
  if (!given.length) return { duel: d, notes: [], dead: [] };
  let next = without(d, u.seat, given.map((x) => x.id));
  const notes: Note[] = [];
  for (const x of given) {
    const r = healIn(next, heroId(u.seat), Math.floor((x.hp * PACT_LIFE) / 100));
    next = r.duel;
    if (r.n) notes.push({ id: heroId(u.seat), at: next.players[u.seat].at, kind: "heal", n: r.n, spell: PACT, by: "spell" });
  }
  const more = given.reduce((n, x) => n + PACT_GIVES[Math.min(3, x.mate!.creature.slot)], 0);
  const rank = 3 * AFTER + next.active.length;
  next = { ...next, active: [...next.active, mark(u, heroId(u.seat), PACT, "finalDmg", more, PACT_TURNS, rank), mark(u, heroId(u.seat), PACT, "finalHeal", more, PACT_TURNS, rank + 1)] };
  // One more creature, and the pact holds longer.
  return { duel: { ...next, active: next.active.map((a) => (a.spell === PACT && a.seat === u.seat && (a.stat === "bestial" || a.stat === "ap") ? { ...a, turns: PACT_TURNS } : a)) }, notes, dead: given.map((x) => x.id) };
}

/** Those on the leash of this player come and stand beside it, one after the other, the closest first. */
export function led(d: Duel, seat: Seat): Duel {
  const master = unitOf(d, heroId(seat));
  if (!master) return d;
  const held = new Set(marks(d, "leash", seat).map((a) => a.who));
  const all = unitsOf(d).filter((x) => held.has(x.id) && !holdOf(x.is).push).sort((a, b) => dist(a.at, master.at) - dist(b.at, master.at));
  return all.reduce((next, x) => {
    const spots = [...flood(x.at, crowd(next, x.id), 99, next.field).values()].sort((a, b) => dist(a.c, master.at) - dist(b.c, master.at) || a.n - b.n);
    const to = spots[0]?.c;
    return to && !same(to, x.at) ? shaken({ ...next, players: alter(next.players, x.id, (t) => ({ ...t, at: to, before: x.at })) }, x.id, master.side, "shift").duel : next;
  }, d);
}
/** The leash breaks when a spell moves its master, or who bears it. */
export function loosened(before: Duel, d: Duel): Duel {
  const left = before.active.filter((a) => a.stat === "leash" && [heroId(a.seat), a.who].some((id) => { const [x, y] = [unitOf(before, id), unitOf(d, id)]; return !x || !y || !same(x.at, y.at); }));
  return left.length ? { ...d, active: d.active.filter((a) => !left.includes(a)) } : d;
}

/** Who holds the relay of this player, close enough to serve. */
export const relayOf = (d: Duel, seat: Seat) => { const a = marks(d, "relay", seat)[0]; const x = a && unitOf(d, a.who); return x && dist(x.at, d.players[seat].at) <= RELAY_FAR ? x : undefined; };
function relayed(d: Duel, u: Unit, aim: Cell): Duel {
  const holder = relayOf(d, u.seat);
  const to = unitAt(d, aim);
  if (!to) return d;
  const free = { ...d, active: d.active.filter((a) => a.stat !== "relay" || a.seat !== u.seat) };
  if (holder && (to.id === u.id || to.id === holder.id)) return traded(free, u.id, holder.id);
  const next = traded(free, holder?.id ?? u.id, to.id);
  return { ...next, active: [...next.active, mark(u, to.id, RELAY, "relay", 1, 2)] };
}

/** Goberration: it goes to the aimed cell and leaves an illusion on the three others around. Its turn ends there. */
function scattered(d: Duel, u: Unit, aim: Cell): Duel {
  const [dx, dy] = [aim.x - u.at.x, aim.y - u.at.y];
  const own = u.mate!;
  const spots = [[-dx, -dy], [-dy, dx], [dy, -dx]].map(([x, y]) => ({ x: u.at.x + x, y: u.at.y + y })).filter((c) => d.field.on.has(key(c)) && !d.walls.has(key(c)) && !unitAt(d, c));
  const ghosts = spots.map((at, i): Mate => ({ n: d.last + 1 + i, at, before: null, creature: ILLUSION, spell: own.spell, born: d.turn, bonus: own.bonus, spent: { ap: 0, mp: 0 }, leaves: d.turn + 1, then: null, under: null, hp: 1, max: 1, casts: [] }));
  const players = alter(d.players, u.id, (x) => ({ ...x, at: aim, before: u.at, spent: { ap: x.spent.ap + Math.max(0, unitOf(d, u.id)!.ap), mp: x.spent.mp + Math.max(0, u.mp) } }));
  return { ...d, last: d.last + ghosts.length, players: players.map((t, i) => (i === u.seat ? { ...t, mates: [...t.mates, ...ghosts] } : t)) };
}

/** What a spell of the Osamodas or of its creatures leaves behind, once its lines are played. */
export function herded(d: Duel, u: Unit, s: SimSpell, aim: Cell): Told {
  let next = d;
  const on = unitAt(d, aim);
  if (s.id === LEASH) next = led(d, u.seat);
  if (s.id === RELAY) next = relayed(d, u, aim);
  if (s.id === GHOSTS && u.mate) next = scattered(d, u, aim);
  if (s.id === REBIRTH) next = { ...d, active: d.active.map((a) => (a.stat === "rebirth" && a.who === u.id && !a.at ? { ...a, at: u.at } : a)) };
  if (s.id === GOBBLE && on?.mate && on.seat === u.seat && on.id !== u.id && u.mate) {
    // Half of the life it came with, for good, and one MP less.
    const first = Math.max(1, u.max - total(bonusOf(d.active, u.id), "vit"));
    const grown = Math.floor(first / 2);
    next = without(d, u.seat, [on.id]);
    next = { ...next, players: alter(next.players, u.id, (x) => ({ ...x, hp: x.hp + grown, max: x.max + grown })), active: [...next.active, mark(u, u.id, GOBBLE, "vit", grown, -1, 3 * AFTER + next.active.length), mark(u, u.id, GOBBLE, "mp", -1, -1, 3 * AFTER + next.active.length + 1)] };
  }
  if (s.id === COPY && on?.mate && u.mate) {
    // The copy comes with the bonuses its summoner has now, as any other.
    const twin: Mate = { ...on.mate, n: d.last + 1, at: u.at, before: null, born: d.turn, bonus: bonusOf(d.active, heroId(u.seat)), spent: { ap: 0, mp: 0 }, casts: [], leaves: null, then: null, under: null, hp: on.mate.max, max: on.mate.max };
    next = without(d, u.seat, [u.id]);
    next = { ...next, last: d.last + 1, players: next.players.map((t, i) => (i === u.seat ? { ...t, mates: [...t.mates, twin] } : t)) };
  }
  return { duel: next, notes: [] };
}

/** The wait for a Gobgob starts when it leaves. */
export function mourned(before: Duel, d: Duel): Duel {
  let next = d;
  before.players.forEach((t, seat) => {
    for (const m of t.mates) {
      const spell = Number(Object.keys(GOBS).find((k) => GOBS[Number(k)] === m.creature.id));
      if (!spell || d.players[seat].mates.some((x) => x.n === m.n)) continue;
      next = { ...next, players: next.players.map((x, i) => (i === seat ? { ...x, casts: x.casts.map((c) => (c.spell === spell ? { ...c, turn: d.turn } : c)) } : x)) };
    }
  });
  return next;
}

/** Renaissance, at the start of the turn after: the Sulfénix is healed, and comes back where it was cast or trades places with whoever stands there. */
export function reborn(d: Duel, seat: Seat, roll: Roll): Told {
  let next = d;
  const notes: Note[] = [];
  for (const a of marks(d, "rebirth", seat)) {
    next = { ...next, active: next.active.filter((o) => o !== a) };
    const x = unitOf(next, a.who);
    const line = x?.spells.find((s) => s.id === REBIRTH)?.extras.find((e) => e.kind === "rebirth");
    if (!x || !line) continue;
    const base = roll ? Math.min(line.max, line.min + Math.floor(roll() * (line.max - line.min + 1))) : a.value;
    const r = healIn(next, x.id, Math.floor((base * (1 + x.atk.chars.fire / 100) + x.aid.heal) * (1 + total(bonusOf(next.active, x.id), "finalHeal") / 100)));
    next = r.duel;
    if (r.n) notes.push({ id: x.id, at: x.at, kind: "heal", n: r.n, spell: a.spell, by: "turn" });
    if (!a.at || same(a.at, x.at) || holdOf(x.is).port) continue;
    const there = unitAt(next, a.at);
    const to = a.at;
    next = there ? traded(next, x.id, there.id) : { ...next, players: alter(next.players, x.id, (t) => ({ ...t, at: to, before: x.at })) };
  }
  return { duel: next, notes };
}
