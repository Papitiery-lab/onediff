import type { Extra, Hit } from "../spell-damage";
import { AFTER, apply, type Roll, type Told } from "./duel-effects";
import { blow } from "./duel-lance";
import { alter, foesOf, heroId, holdOf, onGround, sideOf, unitAt, unitOf, unitsOf, type Duel, type Ground, type Held, type Note, type Seat, type Unit } from "./duel-state";
import { RITUAL } from "./blood";
import { AEGIS, ATARAXIA, BARRICADE, BARRIER, BASTION, CHAR_OF, DEFIANCE, ELEMENT, EXCURSION, FECA, LANTERN, MOVE, SHIELD, THINGS, WARNED, WARNING, WATCH } from "./feca";
import { dist, same, type Cell } from "./grid";
import type { SimSpell } from "./spells";

/** What the spells of the Féca do in a fight, beside their lines. The rules themselves: feca.ts. */
const has = (d: Duel, id: number, stat: Held["stat"]) => d.active.filter((a) => a.who === id && a.stat === stat && a.wait === 0);
const add = (d: Duel, gave: Held[]): Duel => (gave.length ? { ...d, active: [...d.active.filter((a) => !gave.some((g) => g.who === a.who && g.spell === a.spell && g.n === a.n)), ...gave] } : d);
const ONE = { shape: 80, p1: 1, p2: 0 };
const NEAR = { shape: 67, p1: 2, p2: 0 };

/** The Star, for friends who are not Féca: these have their armours without it. */
const starred = (d: Duel, u: Unit, spell: number, to: Unit[]): Duel =>
  add(d, to.filter((x) => x.side === u.side && x.id !== u.id && !(x.hero && d.players[x.seat].hero.cls === FECA) && !(x.mate && THINGS.includes(x.mate.creature.id))).map((x) => ({ who: x.id, seat: u.seat, stat: "star", value: 1, turns: 2, wait: 0, spell, n: 3 * AFTER })));
const own = (d: Duel, seat: Seat): Ground[] => d.grounds.filter((g) => g.seat === seat && g.when === "aura" && !!ELEMENT[g.spell]);

/** Sets off the elemental glyphs of a Féca on this cell, each once a turn: they strike the enemies inside, and give the Star to the friends. */
function kindled(d: Duel, u: Unit, spell: number, at: Cell, roll: Roll): Told {
  let next = d;
  const notes: Note[] = [];
  for (const g of own(d, u.seat)) {
    if (!onGround(g, at) || g.lit === d.turn) continue;
    const start = d.grounds.find((o) => o.seat === g.seat && o.spell === g.spell && o.when === "start");
    const hits: Hit[] = start?.hits ?? u.spells.find((s) => s.id === g.spell)?.hits ?? [];
    next = { ...next, grounds: next.grounds.map((o) => (o.n === g.n ? { ...o, lit: d.turn } : o)) };
    const inside = unitsOf(next).filter((x) => onGround(g, x.at));
    for (const x of inside) if (x.side !== u.side) for (const h of hits) { const r = blow(next, h, unitOf(next, u.id) ?? u, x, spell, "glyph", roll); next = r.duel; notes.push(...r.notes); }
    next = starred(next, u, spell, inside);
  }
  return { duel: next, notes };
}

/** The lines of a spell as they land here. Défiance: lock for each enemy beside its target. */
export const besieged = (d: Duel, u: Unit, s: SimSpell, aim: Cell): Extra[] => (s.id !== DEFIANCE ? s.extras
  : s.extras.flatMap((e) => { if (!e.each) return [e]; const n = foesOf(d, u.side).filter((x) => dist(x.at, aim) === 1).length; return n ? [{ ...e, min: e.min * n, max: e.max * n, each: false, zone: ONE }] : []; }));

/** Where the glyphs of a spell go: under the target, but for Vigie aimed at an enemy. None when Barricade or Bastion protects a friend instead of raising a shield. */
export function laidAt(d: Duel, u: Unit, s: SimSpell, aim: Cell): Cell | null {
  if (s.id === RITUAL) return u.at;
  const on = unitAt(d, aim);
  if ((s.id === BARRICADE || s.id === BASTION) && on) return null;
  return s.id === WATCH && on && on.side !== u.side ? u.at : aim;
}

/** What is left of a spell of the Féca once its lines are played. `d`: when it was cast; `fresh`: what it has just summoned. */
export function shepherded(d: Duel, now: Duel, u: Unit, s: SimSpell, aim: Cell, fresh: number[], roll: Roll): Told {
  let next = now;
  const notes: Note[] = [];
  const then = (r: Told) => { next = r.duel; notes.push(...r.notes); };
  const ground = (g: Pick<Ground, "at" | "turns" | "zone"> & Partial<Ground>) => {
    next = { ...next, last: next.last + 1, grounds: [...next.grounds.filter((o) => o.seat !== u.seat || o.spell !== s.id), { when: "aura", hits: [], extras: [], n: next.last + 1, seat: u.seat, spell: s.id, ...g }] };
  };
  const me = unitOf(next, u.id);
  if (!me) return { duel: next, notes };
  const born = fresh.map((n) => unitOf(next, n)).find((x) => !!x);
  if (s.id === WARNING) {
    const worn = new Set(next.grounds.filter((g) => g.when === "aura" && ELEMENT[g.spell] && sideOf(g.seat) === me.side && onGround(g, me.at)).map((g) => ELEMENT[g.spell]));
    next = add(next, [...worn].map((el, i) => ({ who: u.id, seat: u.seat, stat: CHAR_OF[el], value: WARNED, turns: 2, wait: 0, spell: s.id, n: 2 * AFTER + i })));
  }
  if (s.id === WARNING || s.id === MOVE) then(kindled(next, me, s.id, me.at, roll));
  if (s.id === SHIELD) next = starred(next, me, s.id, unitsOf(next).filter((x) => same(x.at, aim) || own(next, u.seat).some((g) => onGround(g, x.at))));
  if (s.id === EXCURSION) {
    ground({ at: aim, turns: 1, zone: ONE, swap: true });
    const on = unitAt(next, aim);
    if (on) then(traded(next, next.grounds.at(-1)!, on));
  }
  if (s.id === AEGIS) {
    // On a free cell its shield takes the blows, else whoever stands there.
    const taker = born ?? unitAt(next, aim);
    if (taker) ground({ at: aim, turns: 2, zone: { shape: 67, p1: 3, p2: 0 }, cover: taker.id, of: taker.id });
  }
  if ((s.id === BARRICADE || s.id === BASTION) && born) next = { ...next, grounds: next.grounds.map((g) => (g.seat === u.seat && g.spell === s.id ? { ...g, of: born.id } : g)) };
  if (born?.mate?.creature.id === LANTERN) {
    // The Lantern shows the hidden around it, and takes the effects of the spell.
    const hidden: Extra = { kind: "reveal", min: 1, max: 1, turns: 0, wait: 0, when: "now", to: 48, zone: NEAR, each: false };
    then(apply(next, me, { id: s.id, maxStack: null }, [...besieged(next, me, s, aim), hidden], { from: me.at, aim, where: unitsOf(next) }, roll));
  }
  return { duel: next, notes };
}

/** Someone on the glyph of an Excursion swaps places with its caster. */
function traded(d: Duel, g: Ground, x: Unit): Told {
  const by = unitOf(d, heroId(g.seat));
  if (!by || x.id === by.id || x.side !== by.side || holdOf(x.is).port || holdOf(by.is).port || x.mate?.creature.still) return { duel: d, notes: [] };
  const players = alter(alter(d.players, by.id, (t) => ({ ...t, at: x.at, before: by.at })), x.id, (t) => ({ ...t, at: by.at, before: x.at }));
  return { duel: starred({ ...d, players }, by, g.spell, [x]), notes: [] };
}
/** Whoever has come onto an Excursion since `before`. */
export function exchanged(before: Duel, d: Duel): Duel {
  let next = d;
  for (const g of d.grounds.filter((o) => o.swap && before.grounds.some((b) => b.n === o.n))) {
    const x = unitAt(next, g.at);
    const was = x && unitOf(before, x.id);
    if (x && was && !same(was.at, x.at)) next = traded(next, g, x).duel;
  }
  return next;
}

/** What a blow sets off: the first one ends Ataraxie; from afar on a Barricade it gives MP, from beside on a Bastion power. `before`: the marks when it came. */
export function stirred(before: Duel, d: Duel, struck: { id: number; melee?: boolean }[]): Duel {
  let next = d;
  for (const { id, melee } of struck) {
    if (has(before, id, "ataraxia").length) next = { ...next, active: next.active.filter((a) => a.who !== id || a.spell !== ATARAXIA) };
    if (melee === undefined) continue;
    next = add(next, has(before, id, melee ? "bastion" : "barricade").map((a) => ({ who: id, seat: a.seat, stat: melee ? "power" : "mp", value: a.value, turns: 2, wait: 0, spell: a.spell, n: 2 * AFTER })));
  }
  return next;
}

/** Raises the Barrières that were waiting: around an enemy when its turn starts, around a friend when the turn of the caster ends. */
export function fencedOff(d: Duel, seat: Seat, when: "start" | "end"): Duel {
  let next = d;
  for (const a of d.active.filter((x) => x.stat === "barrier" && x.wait === 0)) {
    const x = unitOf(next, a.who);
    const caster = unitOf(next, heroId(a.seat));
    if (!x || !caster) continue;
    const foe = x.side !== caster.side;
    if (foe ? when !== "start" || x.seat !== seat : when !== "end" || a.seat !== seat) continue;
    const less: Extra = { kind: "rangedRes", min: 30, max: 30, turns: 1, wait: 0, when: "now", to: 14, zone: NEAR, each: false };
    next = { ...next, last: next.last + 1, active: next.active.filter((o) => o !== a), grounds: [...next.grounds.filter((g) => g.seat !== a.seat || g.spell !== a.spell), { when: "aura", turns: 1, zone: NEAR, hits: [], extras: [less], n: next.last + 1, seat: a.seat, spell: a.spell, at: x.at, fence: { of: x.id, foe } }] };
  }
  return next;
}
/** The ring is three cells away. */
const over = (g: Ground, from: Cell, to: Cell) => { const [a, b] = [dist(g.at, from), dist(g.at, to)]; return a !== b && (a <= 2 ? b > 2 : a > 3 && b <= 3); };
/** Those a Barrière minds: the enemy it was cast on, or any enemy and the friend it was cast on. */
const minded = (g: Ground, x: Unit) => !!g.fence && (g.fence.of === x.id || (!g.fence.foe && x.side !== sideOf(g.seat)));
export const barred = (d: Duel, x: Unit, from: Cell, to: Cell) => d.grounds.some((g) => minded(g, x) && over(g, from, to));
const FOUR: Hit[] = (["e", "f", "w", "a"] as const).map((el) => ({ kind: "damage", el, min: 21, max: 22, shape: 80, p1: 1, p2: 0 }));
/** Whoever has crossed a Barrière since `before` puts an end to it, and an enemy is struck. */
export function trespassed(before: Duel, d: Duel, roll: Roll): Told {
  let next = d;
  const notes: Note[] = [];
  for (const g of d.grounds.filter((o) => o.fence && before.grounds.some((b) => b.n === o.n))) for (const was of unitsOf(before)) {
    const x = unitOf(next, was.id);
    if (!x || !minded(g, x) || !over(g, was.at, x.at) || !next.grounds.some((o) => o.n === g.n)) continue;
    const by = unitOf(next, heroId(g.seat));
    next = { ...next, grounds: next.grounds.filter((o) => o.n !== g.n), active: next.active.filter((a) => a.spell !== BARRIER || a.seat !== g.seat) };
    if (by && x.side !== by.side) for (const h of FOUR) { const r = blow(next, h, by, unitOf(next, x.id) ?? x, g.spell, "glyph", roll); next = r.duel; notes.push(...r.notes); }
  }
  return { duel: next, notes };
}
