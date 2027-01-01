import type { BuffStat } from "../spell-damage";
import { total, type Active } from "./bonus";
import { elementOf, hit, pushHit, type Element } from "./damage";
import { BOMBS, chained, firesOf, POWDER } from "./duel-bombs";
import { AURAS, bellsOf, countOf, counted, CROWD, crowdIn, firstFree, followed, holds, insideOf } from "./duel-bells";
import { mayPass, MOST, wayFrom } from "./duel-portals";
import { draw, drainedIn, filled, healIn, oddsOf, suffer, type Roll, type Told } from "./duel-effects";
import { ivory, shaken, shakeOf, type Shake } from "./duel-relics";
import { across, alter, coverOf, crowd, heroId, holdOf, placed, sameUnits, seenFrom, sideOf, unitOf, unitsOf, worth, type Duel, type Ground, type Held, type Hero, type Hurt, type Mate, type Note, type Seat, type Side, type Unit } from "./duel-state";
import { dist, inside as onField, key, same, sees, type Cell } from "./grid";
import { covers, shoveMe, stepTo } from "./moves";
import { AURA, breedOf, COUNTER, EL, EVERYWHERE, firstsOf, flagsOf, FLESH, FLOOR, HEALS, HUSH, inLine, isSilent, knows, LAUNCHES, LAYS, ON_CELL, POINT, rankOf, SCRIPTED, SOFT, startOf, STATS, STEALS, TAKEN, THEFT, TUNES, type Hook, type Line, type Mask, type Need, type Rank } from "./script";
import type { SimSpell } from "./spells";
import { creatureOf, ILLUSION, MAX_BOMBS, slotsUsed } from "./summons";

/**
 * Plays a spell as the game data write it, line by line (script.ts). Who a line is for is settled when its spell goes off: all the lines of one spell see the board and the
 * states as they were at that moment; a spell launched by another one sees the board as it is by then.
 * PROVISIONAL, as the rest of the fight. A line that waits for something keeps the caster it had, and looks at its conditions when that thing happens.
 */
type Body = { id: number; side: Side; seat: Seat; hero: boolean; at: Cell; hp: number; max: number; creature: number | null; breed: number; /** Who carries it. */ on: number | null };
type States = Map<number, Set<number>>;
/** What set a waiting line off: who did it, and the damage it was. */
type Cause = { source: number | null; n: number };
type Launch = { rank: Rank; /** The spell its caster chose, which set all the rest off. */ root: number; by: number; from: Cell; aim: Cell; crit: boolean; depth: number; cause: Cause | null; /** Damage dealt so far. */ sum: { n: number }; /** Through a portal: % more damage and heals. */ gate: number | null; /** Share of it that counts: a chance among others, when nothing is drawn. */ odds: number };
export type Ran = Told & { ported: Set<number>; hurt: Hurt[]; melee: Set<number>; el: Element | null; healed: number; gave: Held[]; born: number[]; laid: boolean; /** Lines nobody plays yet. */ unknown: Set<number> };

const LETTER: Record<Element, string> = { neutral: "N", earth: "E", fire: "F", water: "W", air: "A" };
const DEEP = 14;
/** What a pillar of Piliers de la Terre does as it goes. */
const PILLAR = 33246;
const NEVER = 63;
/** Comes at the start of a later turn of its caster. */
const LATER = "@";
/** "Porteur" and "Porté". */
const CARRIER = 3;
const CARRIED = 8;

const stateMaps = new WeakMap<Held[], { m: States; heroes: Hero[] }>();
const born = new WeakMap<Hero, number[]>();
/** What this one is from the start: a state for each spell it knows. */
const innate = (h: Hero) => { let l = born.get(h); if (!l) born.set(h, (l = SCRIPTED.has(breedOf(h.cls)) ? [...h.spells.flatMap((s) => knows(s.name[0])), ...(h.spells.some((s) => s.id === FRIEND) ? [4254] : [])] : [])); return l; };
/** Mot d'Amitié: its Lapino has a rank of its own. */
const FRIEND = 25795;
/** The states of everybody, by their number in the game. */
export function statesOf(d: Pick<Duel, "active" | "players">): States {
  const old = stateMaps.get(d.active);
  if (old && old.heroes.length === d.players.length && old.heroes.every((h, i) => h === d.players[i].hero)) return old.m;
  const m: States = new Map(d.players.flatMap((t, i): [number, Set<number>][] => { const l = innate(t.hero); return l.length ? [[heroId(i), new Set(l)]] : []; }));
  for (const a of d.active) if (a.stat === "mark" && a.wait === 0) { const s = m.get(a.who); if (s) s.add(a.mark!); else m.set(a.who, new Set([a.mark!])); }
  for (const a of d.active) if (a.stat === "unmark" && a.wait === 0) m.get(a.who)?.delete(a.mark!);
  stateMaps.set(d.active, { m, heroes: d.players.map((t) => t.hero) });
  return m;
}
const has = (s: States, id: number, state: number) => !!s.get(id)?.has(state);
export const meets = (d: Duel, id: number, need: Need | null) => { if (!need) return true; const s = statesOf(d); return need.some((all) => all.every((x) => has(s, id, x.state) === x.on)); };
/** Why the states of its caster stop a spell. */
export const missing = (d: Duel, u: Unit, s: SimSpell) => !!s.script && !meets(d, u.id, rankOf(s.id)?.needs ?? null);
/** Whoever carries casts nothing but the spells made for it. */
export const bearing = (a: Held, s: SimSpell) => a.mark === CARRIER && !!rankOf(s.id)?.needs?.some((all) => all.some((x) => x.state === CARRIER && x.on));
const bombsOf = (d: Duel, seat: Seat) => d.players[seat].mates.filter((m) => m.hp > 0 && BOMBS[m.creature.id]);
const CREATES = new Set([181, 180, 1008, 1011, 400]);
/** Why a spell that puts something on a cell cannot do it there, or null. */
export function crowdedOut(d: Duel, u: Unit, s: SimSpell, aim: Cell, room: number): "occupied" | "summons" | "bombs" | null {
  const all = bodiesOf(d);
  const me = all.find((b) => b.id === u.id);
  const rank = rankOf(s.id);
  if (!me || !rank) return null;
  const S = statesOf(d);
  const lines = rank.lines.filter((l) => allows(d, l.who, me, S));
  const news = lines.filter((l) => CREATES.has(l.a));
  if (!news.length) return s.freeCell && all.some((b) => same(b.at, aim)) ? "occupied" : null;
  const there = all.find((b) => same(b.at, aim));
  // A bomb is laid on a free cell, or thrown on somebody.
  if (news.every((l) => l.a === 1008 && BOMBS[l.dice])) return there ? null : bombsOf(d, me.seat).length >= MAX_BOMBS ? "bombs" : null;
  // On somebody, the rest of the spell may still have work to do.
  if (there) return !s.freeCell && lines.some((l) => !ON_CELL.has(l.a) && fits(l.who, there, me, S, { d, source: null, shields: shieldsIn(d) }, true) && !(l.who.kinds === "C")) ? null : "occupied";
  const slots = news.filter((l) => l.a === 181).map((l) => creatureOf(l.dice, l.side)?.slot ?? 0);
  return slots.length && slots.length === news.length && slots.every((n) => n > 0 && n > room) ? "summons" : null;
}
/** The spell with what changes it for now. */
export function tuned(d: Duel, u: Unit, s: SimSpell): SimSpell {
  const list = d.active.filter((a) => a.stat === "tune" && a.who === u.id && a.of === s.id && a.wait === 0);
  if (!list.length) return s;
  const out = { ...s, range: { ...s.range } };
  for (const { tune } of list) {
    const { a, n } = tune!;
    if (a === 280) out.range.min += n;
    else if (a === 295) out.range.min = Math.max(0, out.range.min - n);
    else if (a === 281) out.range.max += n;
    else if (a === 2905) { out.range.max = n; out.rangeBoost = false; }
    else if (a === 2906) out.range.min = n;
    else if (a === 294) out.range.max = Math.max(0, out.range.max - n);
    else if (a === 285) out.ap = Math.max(0, out.ap - n);
    else if (a === 296) out.ap += n;
    else if (a === 287) out.critChance += n;
    else if (a === 289) out.range.sight = false;
    else if (a === 290 && out.perTurn !== null) out.perTurn += n;
    else if (a === 291 && out.perTarget !== null) out.perTarget += n;
    else if (a === 299) out.freeCell = true;
    else if (a === 297) out.takenCell = false;
    else if (a === 314 || a === 798) out.takenCell = true;
  }
  out.range.min = Math.min(out.range.min, out.range.max);
  return out;
}
/** The share of a blow that gets through what looks at it, and what is taken off. */
function softened(d: Duel, x: Unit, blow: { by: number; melee: boolean; el: Element | null; weapon?: boolean; push?: boolean }): { times: number; less: number } {
  let times = 1;
  let less = 0;
  let names: Set<string> | null = null;
  for (const a of d.active) {
    if (a.who !== x.id || a.stat !== "hook" || a.wait > 0 || !SOFT.has(a.hook!.line.a)) continue;
    const { line, by } = a.hook!;
    names ??= new Set(namesOf(d, x, blow));
    if (!line.on!.some((n) => names!.has(n)) || !fitsNow(d, line.who, x.id, by, blow.by)) continue;
    if (line.a === 1163) times *= line.dice / 100;
    else if (line.a === 265) less += line.value || line.dice;
    else times *= 1 + line.dice / 100;
  }
  return { times, less };
}
/** The damage left after that. */
export const softly = (d: Duel, x: Unit, n: number, blow: Parameters<typeof softened>[2]) => { if (n <= 0 || !d.active.some((a) => a.stat === "hook" && a.who === x.id)) return n; const s = softened(d, x, blow); return Math.max(0, Math.floor(n * s.times - s.less)); };
const namesOf = (d: Duel, x: Unit, b: { by: number; melee: boolean; el: Element | null; weapon?: boolean; push?: boolean; trap?: boolean; poison?: boolean }) => {
  const from = unitOf(d, b.by);
  return ["D", ...(b.push ? ["PD"] : b.trap ? ["DT"] : b.poison ? ["DTB", "DTE"] : [b.melee ? "DM" : "DR", b.weapon ? "DCAC" : "DS"]), ...(b.el ? [`D${LETTER[b.el]}`] : []), from && from.side === x.side ? "DBA" : "DBE", ...(from?.mate ? ["DI"] : [])];
};

const bodiesOf = (d: Duel): Body[] => d.players.flatMap((t, seat): Body[] => {
  const own = { side: sideOf(seat), seat };
  return [...(t.hp > 0 ? [{ ...own, id: heroId(seat), hero: true, at: t.at, hp: t.hp, max: t.max, creature: null, breed: breedOf(t.hero.cls), on: t.on ?? null }] : []), ...t.mates.map((m) => ({ ...own, id: m.n, hero: false, at: m.at, hp: m.hp, max: m.max, creature: m.creature.id, breed: 0, on: m.on ?? null }))];
});
type Tokens = { d: Duel; /** Cast through a portal. */ through?: boolean; source: number | null; swapped?: Set<number>; born?: Set<number>; shields: (id: number) => number };
/** Does a line go for this one, wherever it stands? `S`: the states that count. */
function fits(m: Mask, x: Body, by: Body, S: States, t: Tokens, where: boolean): boolean {
  if (m.kinds) {
    const own = x.id === by.id;
    const ally = x.side === by.side;
    let ok = false;
    for (const k of m.kinds) {
      if (k === "C") ok = own;
      else if (!where) continue;
      else if (k === "c") ok = own;
      else if (k === "a") ok = ally;
      else if (k === "g") ok = ally && !own;
      else if (k === "A") ok = !ally;
      else if ("hlmd".includes(k)) ok = ally && !own && x.hero;
      else if ("ijs".includes(k)) ok = ally && !own && !x.hero;
      else if ("HLMD".includes(k)) ok = !ally && x.hero;
      else if ("IJS".includes(k)) ok = !ally && !x.hero;
      if (ok) break;
    }
    if (!ok) return false;
  } else if (!where) return false;
  if (m.own !== null && (x.seat === by.seat) !== m.own) return false;
  if (m.only.length && (x.creature === null || !m.only.includes(x.creature))) return false;
  if (m.but.length && x.creature !== null && m.but.includes(x.creature)) return false;
  if (m.breed.length && !m.breed.includes(x.breed)) return false;
  if (m.notBreed.length && m.notBreed.includes(x.breed)) return false;
  if (m.source !== null && (x.id === t.source) !== m.source) return false;
  if (m.just && !t.swapped?.has(x.id)) return false;
  if (m.born && !t.born?.has(x.id)) return false;
  if (m.carried && x.on !== by.id) return false;
  if ((m.portal !== null && m.portal !== !!t.through) || m.extra.length) return false;
  if (m.aura.length && m.aura.some((a) => !a.by && rings(t.d, x, by.seat, a.ids, a.in) !== a.on)) return false;
  if (m.with.some((s) => !has(S, x.id, s)) || m.without.some((s) => has(S, x.id, s))) return false;
  if (m.under !== null && (x.hp * 100) / x.max > m.under) return false;
  if (m.over !== null && (x.hp * 100) / x.max <= m.over) return false;
  if (m.shielded !== null && t.shields(x.id) > 0 !== m.shielded) return false;
  return true;
}
/** Does it stand in one of these auras of a player, or bear one? */
const rings = (d: Duel, x: Body, seat: Seat, ids: number[], where: boolean) => bellsOf(d).some((b) => b.seat === seat && ids.includes(b.id) && (where ? holds(b, x.at) : b.who === x.id));
/** What a line asks of its caster. */
function allows(d: Duel, m: Mask, by: Body, S: States): boolean {
  if (m.counts.some(({ id, op, n }) => { const c = countOf(d, by.id, id); return op === "=" ? c !== n : op === "!" ? c === n : op === "<" ? c >= n : c <= n; })) return false;
  if (m.aura.some((a) => a.by && rings(d, by, by.seat, a.ids, a.in) !== a.on)) return false;
  if (m.byWith.some((s) => !has(S, by.id, s)) || m.byWithout.some((s) => has(S, by.id, s))) return false;
  if (m.byOnly.length && (by.creature === null || !m.byOnly.includes(by.creature))) return false;
  if (m.byBut.length && by.creature !== null && m.byBut.includes(by.creature)) return false;
  if (m.byUnder !== null && (by.hp * 100) / by.max > m.byUnder) return false;
  return m.byOver === null || (by.hp * 100) / by.max > m.byOver;
}
const shieldsIn = (d: Duel) => (id: number) => total(d.active.filter((a) => a.who === id), "shield");
const ghost = (d: Duel, id: number): Body => ({ id, side: 0, seat: id <= 0 ? -id : 0, hero: id <= 0, at: d.players[0].at, hp: 0, max: 1, creature: null, breed: 0, on: null });
function fitsNow(d: Duel, m: Mask, who: number, by: number, source: number | null): boolean {
  const all = bodiesOf(d);
  const x = all.find((b) => b.id === who);
  if (!x) return false;
  const c = all.find((b) => b.id === by) ?? { ...ghost(d, by), side: x.side };
  const S = statesOf(d);
  return allows(d, m, c, S) && fits(m, x, c, S, { d, source, shields: shieldsIn(d) }, true);
}
/** The part of a mask that does not change with time: who can bear a line that waits. */
const lasting = (m: Mask): Mask => ({ ...m, aura: [], counts: [], with: [], without: [], byWith: [], byWithout: [], under: null, over: null, byUnder: null, byOver: null, source: null, just: false, born: false, shielded: null });

/** 1: every draw of this one is the best; -1: the worst; 0: luck decides. */
export const fateOf = (d: Duel, id: number) => { for (const a of d.active) if (a.who === id && a.stat === "tune" && a.wait === 0) { if (a.tune!.a === 782) return 1; if (a.tune!.a === 781) return -1; } return 0; };
/** Runs one or several launches on a fight. */
class Run {
  notes: Note[] = [];
  hurt = new Map<number, Hurt>();
  melee = new Set<number>();
  gave: Held[] = [];
  born: number[] = [];
  healed = 0;
  el: Element | null = null;
  laid = false;
  unknown = new Set<number>();
  private left = 260;
  private fallen = new Set<number>();
  private swapped = new Set<number>();
  /** Those teleported, or who swapped places. */
  ported = new Set<number>();
  private fresh = new Set<number>();
  /** Lines told to come now play: their turns count from here. */
  due = false;
  /** The turn of a player ends. */
  dusk = false;
  private running = new Set<Hook>();
  private blown = new Set<number>();
  /** Combo of the bombs that go off, in %, by bomb. */
  private combo = new Map<number, number>();
  constructor(public d: Duel, private roll: Roll, private source: Note["by"] = "spell", /** Chance of a critical hit, when nothing is drawn. */ private chance = 0, /** Its hits are the ones of the cast; else they are told one by one. */ private main = false) {}

  told(): Told { return { duel: this.d, notes: this.notes }; }
  private unit(id: number) { return unitOf(this.d, id); }
  private give(list: Held[], plain = false) {
    if (!list.length) return;
    const before = this.d;
    const next = { ...before, active: this.stacked(before.active, list) };
    this.d = plain ? sameUnits(before, next) : list.some((h) => h.stat === "vit") ? filled(before, next) : next;
  }
  private stacked(active: Held[], gave: Held[]): Held[] {
    const next = [...active];
    for (const b of gave) {
      const max = rankOf(b.spell, Math.floor(b.n / 1000))?.maxStack;
      if (max) { const twins = next.filter((a) => a.spell === b.spell && a.n === b.n && a.who === b.who && a.stat === b.stat && a.mark === b.mark); if (twins.length >= max) next.splice(next.indexOf(twins[0]), 1); }
      next.push(b);
    }
    return next;
  }
  private seatOf(id: number): Seat { return id <= 0 ? -id : Math.max(0, this.d.players.findIndex((t) => t.mates.some((m) => m.n === id))); }
  private held(L: Launch, l: Line, who: number, stat: BuffStat, value: number, more: Partial<Held> = {}): Held {
    const seat = this.seatOf(L.by);
    const h: Held = { who, seat, stat, value, turns: l.turns < 0 ? -1 : Math.max(1, l.turns), wait: l.wait, spell: L.rank.spell, n: l.n, ...(L.root !== L.rank.spell ? { root: L.root } : {}), ...(l.firm ? { firm: true as const } : {}), ...(L.by > 0 && l.turns < 0 ? { from: L.by } : {}), ...more };
    // AP, MP and the damage of a spell (Œil pour Œil: "for each blow taken the turn before") won while somebody else plays, or from a summons whose turn ends (it plays after its master), are for the next turn: they would be gone before any use. TO CHECK in the game.
    const later = this.d.playing !== seat ? !this.due : this.dusk && L.by > 0 && who !== L.by;
    return (stat === "ap" || stat === "mp" || stat === "base") && value > 0 && h.turns === 1 && h.wait === 0 && later ? { ...h, turns: 2 } : h;
  }
  private note(x: { id: number; at: Cell }, kind: Note["kind"], n: number, spell: number, more: Partial<Note> = {}) { if (n) this.notes.push({ id: x.id, at: x.at, kind, n, spell, by: this.source, ...more }); }

  /** Casts a spell of the data. Nothing is paid, nothing is asked but its states. */
  launch(spell: number, grade: number | undefined, by: number, aim: Cell, o: { crit?: boolean; depth?: number; cause?: Cause | null; odds?: number; from?: Cell; root?: number; gate?: number | null; /** Only this one feels it. */ only?: number } = {}) {
    const rank = rankOf(spell, grade);
    const depth = o.depth ?? 0;
    if (!rank || depth > DEEP || this.left-- <= 0 || this.d.over !== null) return;
    if (depth && !meets(this.d, by, rank.needs)) return;
    const there = bodiesOf(this.d);
    const me = there.find((b) => b.id === by) ?? { ...ghost(this.d, by), at: aim, side: sideOf(this.seatOf(by)) };
    if (depth && (rank.perTurn !== null || rank.perTarget !== null)) {
      // A spell set off by another one has its own limits.
      const casts = this.unit(by)?.casts ?? [];
      const on = there.find((b) => same(b.at, aim))?.id ?? null;
      // The ranks of a spell of the data are its steps: each one counts for itself.
      const now = casts.filter((c) => c.spell === spell && c.turn === this.d.turn && (c.grade === undefined || c.grade === rank.grade));
      if ((rank.perTurn !== null && now.length >= rank.perTurn) || (rank.perTarget !== null && now.filter((c) => c.on === on).length >= rank.perTarget)) return;
      this.d = { ...this.d, players: alter(this.d.players, by, (x) => ({ ...x, casts: [...x.casts, { spell, turn: this.d.turn, on, grade: rank.grade }] })) };
    }
    const L: Launch = { rank, root: o.root ?? spell, by, from: o.from ?? me.at, aim, crit: !!o.crit, depth, cause: o.cause ?? null, sum: { n: 0 }, odds: o.odds ?? 1, gate: o.gate ?? null };
    const S = statesOf(this.d);
    const shields = shieldsIn(this.d);
    const before = this.d;
    const newborn = new Set(this.fresh);
    const tokens: Tokens = { d: before, source: L.cause?.source ?? null, swapped: this.swapped, born: new Set(this.fresh), shields, through: L.gate !== null };
    const lines = L.crit && rank.crit ? rank.crit : rank.lines;
    for (const [i, l] of this.drawn(lines)) {
      if (!allows(before, l.who, me, S)) continue;
      const waits = l.on !== null;
      const mask = waits ? lasting(l.who) : l.who;
      // What this very spell has just put on the board counts for the lines that are for it.
      const all = l.who.born === true && this.fresh.size > newborn.size ? bodiesOf(this.d) : there;
      if (all !== there) tokens.born = new Set(this.fresh);
      // What answers the one who set it off finds it wherever it stands.
      let to = all.filter((x) => (x.hp > 0 || x.id === L.by) && fits(mask, x, me, S, tokens, mask.carried ? x.on === by : (x.on === null || l.high) && (inLine(l, L.from, aim, x.at) || (mask.source === true && l.shape === POINT))) && (o.only === undefined || x.id === o.only || (x.id === by && l.who.kinds.includes("C"))));
      if (l.unless) to = to.filter((x) => !l.unless!.some((s) => has(S, x.id, s)));
      if (l.seen) to = to.filter((x) => same(x.at, aim) || sees(aim, x.at, crowd(this.d, x.id)));
      if (l.stop && to.length > 1) to = to.sort((a, b) => dist(a.at, L.from) - dist(b.at, L.from)).slice(0, 1);
      if (!to.length && (waits || !ON_CELL.has(l.a))) continue;
      const twin = !L.crit && !this.roll && this.chance > 0 && rank.crit?.[lines.indexOf(l)];
      this.play({ ...L, odds: L.odds * i }, l, to, twin && twin.a === l.a ? twin : null);
      if (this.d.over !== null) return;
    }
  }
  /** The lines that go off, with the chance they stand for. Among those left to luck, one goes off. */
  private drawn(lines: Line[]): [number, Line][] {
    if (!lines.some((l) => l.odds)) return lines.map((l) => [1, l]);
    const sets = new Map<string, { odds: number; lines: Set<Line> }>();
    lines.forEach((l, i) => { if (!l.odds) return; const k = l.group ? `g${l.group}` : `l${i}`; const s = sets.get(k); if (s) s.lines.add(l); else sets.set(k, { odds: l.odds, lines: new Set([l]) }); });
    const list = [...sets.values()];
    const all = Math.max(100, list.reduce((n, s) => n + s.odds, 0));
    let pick = this.roll ? this.roll() * all : 0;
    const chosen = this.roll ? list.find((s) => (pick -= s.odds) < 0) : list.reduce((a, b) => (b.odds > a.odds ? b : a));
    return lines.flatMap((l): [number, Line][] => {
      if (!l.odds) return [[1, l]];
      if (this.roll) return chosen?.lines.has(l) ? [[1, l]] : [];
      // Nothing drawn: every blow and heal counts for its chance, and of the rest only the most likely one.
      const w = l.odds / all;
      return EL[l.a] || HEALS[l.a] || l.a === 1109 ? [[w, l]] : chosen?.lines.has(l) ? [[1, l]] : [];
    });
  }

  /** Something happened to this one: its waiting lines go off. */
  fire(who: number, names: string[], cause: Cause) {
    if (names.includes("TP") || names.includes("MS")) this.ported.add(who);
    this.shake(who, cause.source, shakeOf(names));
    const ready = this.d.active.filter((a) => a.stat === "hook" && a.who === who && a.wait === 0 && !SOFT.has(a.hook!.line.a) && a.hook!.line.on!.some((n) => names.includes(n)));
    for (const a of ready) {
      const h = a.hook!;
      if (this.running.has(h) || this.d.over !== null || !fitsNow(this.d, h.line.who, who, h.by, cause.source)) continue;
      this.running.add(h);
      this.wake(a, cause);
      this.running.delete(h);
    }
  }
  /** What the Forgelave of someone makes of it. */
  private shake(who: number, by: number | null, kind: Shake | null) {
    if (!kind || by === null) return;
    const r = shaken(this.d, who, sideOf(this.seatOf(by)), kind);
    this.d = r.duel;
    this.notes.push(...r.notes);
  }
  /** Plays a line that waited. */
  wake(a: Held, cause: Cause | null) {
    const { line, spell, grade, by, crit, root, aim } = a.hook!;
    const all = bodiesOf(this.d);
    const x = all.find((b) => b.id === a.who);
    const rank = rankOf(spell, grade);
    if (!x || !rank) return;
    const L: Launch = { rank, root, by, from: all.find((b) => b.id === by)?.at ?? x.at, aim: ON_CELL.has(line.a) || line.a === 2794 || line.a === 2795 ? aim : x.at, crit, depth: 1, cause, sum: { n: cause?.n ?? 0 }, odds: 1, gate: null };
    this.play(L, { ...line, on: null, wait: 0 }, [x], null);
  }

  private cause(L: Launch, n = 0): Cause { return { source: L.by, n }; }
  /** Takes life. `n` before what softens it. */
  wound(L: { by: number; root: number; sum: { n: number } }, id: number, n: number, how: { melee: boolean; el: Element | null; push?: boolean; trap?: boolean; poison?: boolean; weapon?: boolean; own?: boolean }) {
    const x = this.unit(id);
    if (!x || n <= 0 || x.hp <= 0) return 0;
    if (x.guard.melee >= 100 && x.guard.ranged >= 100 && !how.own) return 0;
    const to = how.own ? id : coverOf(this.d, id);
    const soft = softly(this.d, this.unit(to) ?? x, n, { ...how, by: L.by });
    const left = this.main && !how.poison && !how.own && to === id ? ivory(this.d, id, sideOf(this.seatOf(L.by)), soft, L.by) : soft;
    if (left <= 0) return 0;
    const r = suffer(this.d, to, left);
    this.d = r.duel;
    L.sum.n += left;
    r.parts.forEach((p) => {
      if (this.main && !how.poison) {
        const old = this.hurt.get(p.id);
        this.hurt.set(p.id, old ? { ...old, n: old.n + p.n, push: old.push + (how.push ? p.n : 0), soak: old.soak + p.soak } : { id: p.id, at: p.at, n: p.n, push: how.push ? p.n : 0, soak: p.soak });
        if (how.melee && !how.push) this.melee.add(p.id);
      } else this.note(p, "hurt", p.n, L.root);
    });
    for (const p of r.parts) {
      const y = this.unit(p.id);
      if (y && y.hp > 0) for (const a of this.d.active) if (a.who === p.id && a.stat === "tune" && a.wait === 0 && a.tune!.a === FLOOR && y.hp * 100 <= y.max * a.tune!.n) { this.fire(p.id, [`TR${a.spell}`], { source: L.by, n: p.n }); break; }
      const names = y ? namesOf(this.d, y, { ...how, by: L.by }) : ["D"];
      this.fire(p.id, [...(p.n - p.soak > 0.5 ? [...names, "DV"] : []), ...(p.soak > 0 ? names.map((k) => `X${k}`) : [])], { source: L.by, n: p.n });
      if (how.el && p.n > 0) this.fire(L.by, [`CD${LETTER[how.el]}`], { source: p.id, n: p.n });
      this.falls(p.id, L.by);
    }
    return left;
  }
  /** Whoever has no life left: what waited for its end goes off, once. */
  falls(id: number, by: number) {
    const x = bodiesOf(this.d).find((b) => b.id === id);
    if (x ? x.hp > 0 : id > 0 || this.d.players[-id].hp > 0) return;
    if (this.fallen.has(id)) return;
    this.fallen.add(id);
    if (x) this.fire(id, ["X"], { source: by, n: 0 });
    if (x && by !== id) this.fire(by, ["K", `K${x.hero ? "H" : "M"}${this.unit(by)?.side === x.side ? "A" : "E"}`], { source: id, n: 0 });
  }
  private heal(L: Launch, id: number, base: number) {
    const by = this.unit(L.by);
    const x = this.unit(id);
    if (!x || base <= 0) return;
    const r = healIn(this.d, id, Math.floor(base * (1 + total(by ? this.d.active.filter((a) => a.who === by.id) : [], "finalHeal") / 100)));
    this.d = r.duel;
    if (r.n > 0) { this.note(x, "heal", r.n, L.root); this.fire(id, ["H"], this.cause(L, r.n)); this.fire(L.by, ["CH"], { source: id, n: r.n }); }
  }

  /** The board as one of the fighters stands on it, and back. */
  private moved(u: Unit, end: ReturnType<typeof stepTo>, L: Launch, names: string[]) {
    const was = u.at;
    const { d } = this;
    this.d = { ...d, players: placed(d, u, end) };
    this.hold(d);
    if (same(was, end.me)) return;
    if (!names.includes("TP") && (was.x === end.me.x || was.y === end.me.y)) this.cross(u.id, was, end.me);
    this.fire(u.id, names, this.cause(L));
    for (const s of end.sprung) this.spring(s.trap.n, L.by);
    this.pass(u.id);
  }
  /** Whoever stands on an open portal comes out of the last one. */
  pass(id: number) {
    const u = this.unit(id);
    if (!u || u.hp <= 0 || !this.d.portals?.length || !mayPass(this.d, u, u.at) || this.stuck(u).port || u.on !== null) return;
    const owner = this.d.portals.find((p) => same(p.at, u.at))!;
    const way = wayFrom(this.d, u.at, id);
    if (!way || !this.free(way.out)) return;
    const was = this.d;
    this.d = { ...was, players: alter(was.players, id, (x) => ({ ...x, before: x.at, at: way.out })) };
    this.hold(was);
    const cause = { source: id, n: 0 };
    this.fire(id, ["TP", "PT"], cause);
    this.fire(heroId(owner.seat), ["CPT"], cause);
  }
  /** On its way, someone goes through the walls between bombs. */
  cross(id: number, a: Cell, b: Cell) {
    const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
    this.scorch(id, Array.from({ length: dist(a, b) / Math.max(1, Math.abs(dx) + Math.abs(dy)) }, (_, k) => ({ x: a.x + dx * (k + 1), y: a.y + dy * (k + 1) })));
  }
  /** The walls on these cells burn it, each kind once a turn. */
  scorch(id: number, cells: Cell[]) {
    for (const f of firesOf(this.d)) {
      const c = f.cells.find((o) => cells.some((x) => same(x, o)));
      const k = `${id}.${f.seat}.${f.kind}`;
      if (!c || this.d.seared?.includes(k) || !unitOf(this.d, id)) continue;
      this.d = { ...this.d, seared: [...(this.d.seared ?? []), k] };
      const was = [this.source, this.main] as const;
      [this.source, this.main] = ["glyph", false];
      this.launch(BOMBS[f.kind].wall, f.rank, heroId(f.seat), this.unit(id)!.at, { depth: 1, cause: { source: id, n: 0 }, only: id, from: c });
      [this.source, this.main] = was;
    }
  }
  /** Bombs go off, with all those they set off: each one strikes with the combo of all. */
  explode(L: Launch, first: number[]) {
    const seats = new Set(first.map((id) => this.seatOf(id)));
    for (const seat of seats) {
      // One with Poudre goes off as it falls: it has no life left by then.
      const mine = this.d.players[seat].mates.filter((m) => BOMBS[m.creature.id] && (m.hp > 0 || first.includes(m.n)) && !this.blown.has(m.n));
      const all = chained(mine, mine.filter((m) => first.includes(m.n)));
      const ids = all.map((m) => m.n);
      const combo = this.d.active.reduce((n, a) => n + (a.stat === "combo" && ids.includes(a.who) ? a.value : 0), 0);
      ids.forEach((id) => { this.blown.add(id); this.combo.set(id, combo); });
      this.drop(L, ids, (a) => a.spell === POWDER);
      for (const m of all) this.launch(BOMBS[m.creature.id].blast, m.creature.rank, m.n, m.at, { crit: L.crit, depth: L.depth + 1, cause: { source: m.n, n: 0 }, root: L.root, odds: L.odds });
    }
  }
  /** A trap goes off. */
  spring(n: number, by: number) {
    const t = this.d.traps.find((x) => x.n === n);
    if (!t?.script) return;
    this.d = sameUnits(this.d, { ...this.d, traps: this.d.traps.filter((x) => x !== t) });
    const was = this.source;
    const main = this.main;
    this.source = "trap";
    this.main = false;
    this.launch(t.script[0], t.script[1], heroId(t.seat), t.at, { depth: 1, cause: { source: by, n: 0 }, root: t.spell, from: t.at });
    this.source = was;
    this.main = main;
  }
  private stuck(u: Unit) { return holdOf(u.is); }
  private shove(L: Launch, id: number, kind: "push" | "pull", cells: number, from: Cell, harm: boolean) {
    const u = this.unit(id);
    if (!u || u.on !== null || cells <= 0 || u.mate?.creature.rooted || this.stuck(u).push || u.hp <= 0) return;
    const { end, crash, behind } = shoveMe(kind, cells, from, seenFrom(this.d, u));
    this.moved(u, end, L, [kind === "push" ? "P" : "MA", "M"]);
    const by = this.unit(L.by);
    const x = this.unit(id);
    if (kind === "push" && harm && crash > 0 && by && x && !by.is.peaceful) {
      this.wound(L, id, pushHit(crash, by.atk, x.res), { melee: false, el: null, push: true });
      if (by.id !== id) this.fire(by.id, ["PO", "CPD"], { source: id, n: 0 });
      // Those it was thrown against take a share.
      for (const o of behind) { const y = this.unit(o.who === "dummy" ? heroId(across(this.d, u.side)) : o.who === "me" ? id : o.who); if (y && y.hp > 0) this.wound(L, y.id, pushHit(o.cells, by.atk, y.res), { melee: false, el: null, push: true }); }
    }
  }
  private free(c: Cell) { return onField(c, this.d.field) && !this.d.walls.has(key(c)) && !bodiesOf(this.d).some((b) => b.hp > 0 && same(b.at, c)); }
  /** Teleports someone; a Xélor swaps places with whoever stands there. */
  private port(L: Launch, id: number, to: Cell): boolean {
    const u = this.unit(id);
    if (!u || same(u.at, to) || this.stuck(u).port || (u.on !== null && L.by !== id)) return false;
    if (!this.free(to)) {
      const there = unitsOf(this.d).find((x) => same(x.at, to));
      const by = L.by <= 0 ? this.d.players[-L.by] : this.d.players[this.seatOf(L.by)];
      return breedOf(by.hero.cls) === 5 && !!there && this.exchange(L, u, there, true);
    }
    this.moved(u, stepTo("me", to, seenFrom(this.d, u)), L, ["TP"]);
    return true;
  }
  private exchange(L: Launch, a: Unit, b: Unit, port = false): boolean {
    if (a.id === b.id || a.on !== null || b.on !== null || this.stuck(a).port || this.stuck(b).port || a.mate?.creature.still || b.mate?.creature.still) return false;
    const spots = new Map([[a.id, b.at], [b.id, a.at]]);
    const was = this.d;
    this.d = { ...was, players: [a, b].reduce((l, u) => alter(l, u.id, (x) => ({ ...x, before: x.at, at: spots.get(u.id)! })), was.players) };
    this.hold(was);
    if (port) { this.swapped.add(a.id); this.swapped.add(b.id); }
    for (const u of [a, b]) this.fire(u.id, port ? ["TP", "MS"] : ["MS", "M"], this.cause(L));
    return true;
  }
  /** Whoever is carried goes along with the one below; it is on its own again once it moved by itself, or once there is nobody below. */
  hold(was: Duel) {
    for (const x of unitsOf(this.d)) {
      if (x.on === null) continue;
      const below = unitOf(this.d, x.on);
      const old = unitOf(was, x.id);
      if (below && below.hp > 0 && (!old || same(old.at, x.at) || same(below.at, x.at))) { if (!same(below.at, x.at)) this.d = { ...this.d, players: alter(this.d.players, x.id, (t) => ({ ...t, at: below.at })) }; }
      else this.letGo(x.id);
    }
    for (const a of this.d.active.filter((a) => a.stat === "mark" && a.mark === CARRIER)) if (!unitsOf(this.d).some((x) => x.on === a.who)) this.drop({ by: a.who } as Launch, [a.who], (o) => o.mark === CARRIER);
  }
  /** Puts one down where it stands. */
  private letGo(id: number) {
    const on = this.unit(id)?.on;
    if (on === null || on === undefined) return;
    this.d = { ...this.d, players: alter(this.d.players, id, (t) => { const { on: _, ...rest } = t; void _; return rest as typeof t; }) };
    const L = { by: on } as Launch;
    this.drop(L, [on], (a) => a.mark === CARRIER);
    this.drop(L, [id], (a) => a.mark === CARRIED);
  }
  private kill(L: Launch, id: number) {
    const x = this.unit(id);
    if (!x || x.hp <= 0) return;
    this.d = { ...this.d, players: alter(this.d.players, id, (t) => ({ ...t, hp: 0 })) };
    this.falls(id, L.by);
  }
  /** Puts a creature on the board, which casts what it always casts when it comes. */
  invoke(L: Launch, id: number, grade: number, at: Cell, o: { free?: boolean } = {}): number | null {
    const c = creatureOf(id, grade);
    const seat = this.seatOf(L.by);
    if (!c) { this.unknown.add(181); return null; }
    if (!this.free(at)) return null;
    const t = this.d.players[seat];
    const room = t.hero.sheet.summons + total(this.d.active.filter((a) => a.who === heroId(seat)), "summons") - slotsUsed(t.mates);
    if ((!o.free && c.slot > room) || (BOMBS[id] && bombsOf(this.d, seat).length >= MAX_BOMBS)) return null;
    const n = this.d.last + 1;
    const mate = { n, at, before: null, creature: c, spell: L.root, born: this.d.turn, bonus: this.d.active.filter((a) => a.who === heroId(seat)) as Active[], spent: { ap: 0, mp: 0 }, leaves: null, then: null, under: null, casts: [] };
    const life = Math.max(1, worth(t, mate).life);
    const twins = t.mates.filter((m) => m.creature.id === id && m.hp > 0);
    const gone = c.max && twins.length >= c.max ? twins.slice(0, twins.length - c.max + 1).map((m) => m.n) : [];
    this.d = { ...this.d, last: n, players: this.d.players.map((x, i) => (i === seat ? { ...x, mates: [...x.mates.filter((m) => !gone.includes(m.n)), { ...mate, hp: life, max: life } as Mate] } : x)) };
    this.born.push(n);
    this.fresh.add(n);
    const start = startOf(id, grade);
    if (start) this.launch(start[0], start[1], n, at, { depth: L.depth + 1, root: L.root });
    this.fire(L.by, ["CI"], { source: n, n: 0 });
    return n;
  }
  /** Ends effects. `ok`: which ones. */
  private drop(L: Launch, ids: number[], ok: (a: Held) => boolean): boolean {
    const gone = this.d.active.filter((a) => ids.includes(a.who) && ok(a));
    if (!gone.length) return false;
    const before = this.d;
    const next = { ...before, active: before.active.filter((a) => !gone.includes(a)) };
    this.d = gone.every((a) => (a.stat === "mark" && !flagsOf(a.mark!).length) || a.stat === "hook" || a.stat === "tune") ? sameUnits(before, next) : filled(before, next);
    const S = statesOf(this.d);
    for (const a of gone) if (a.stat === "mark" && a.wait === 0 && !has(S, a.who, a.mark!)) this.fire(a.who, [`EOFF${a.mark}`], this.cause(L));
    return true;
  }
  private state(L: Launch, l: Line, x: Body, state: number, crowd: Held[]) {
    const FLAG: Partial<Record<string, [BuffStat, number][]>> = { safe: [["meleeRes", 100], ["rangedRes", 100]], safeNear: [["meleeRes", 100]], safeFar: [["rangedRes", 100]] };
    crowd.push(this.held(L, l, x.id, "mark", 1, { mark: state }));
    for (const f of flagsOf(state)) for (const [stat, value] of FLAG[f] ?? [[f as BuffStat, 1] as [BuffStat, number]]) crowd.push(this.held(L, l, x.id, stat, value, { mark: state }));
    if (!l.wait && !isSilent(state)) this.note(x, "state", 1, L.root, { state: "mark", mark: state });
  }

  /** What luck this one has for now: always the best, always the worst, or neither. */
  private fate(id: number) { return fateOf(this.d, id); }
  /** The spell of a glyph or a rune goes off. */
  private burst(L: Launch, g: Ground) {
    const [spell, grade] = g.script!;
    const o = { depth: L.depth + 1, cause: this.cause(L), root: L.root };
    if (rankOf(spell, grade)?.lines.some((l) => l.shape !== POINT)) { this.launch(spell, grade, heroId(g.seat), g.at, o); return; }
    for (const x of unitsOf(this.d).filter((x) => covers({ at: g.at, kind: { zone: g.zone, effects: [], other: false } }, x.at))) this.launch(spell, grade, heroId(g.seat), x.at, o);
  }
  /** One line, on those it is for. `twin`: the same one on a critical hit, to weigh the two. */
  private play(L: Launch, l: Line, to: Body[], twin: Line | null) {
    const max = Math.max(l.dice, l.side);
    const fate = this.fate(L.by);
    const value = () => (fate ? (fate > 0 ? max : l.dice) : draw(l.dice, max, this.roll));
    const spell = L.rank.spell;
    const lay = (list: Held[], plain = false) => this.give(list, plain);
    // Waits for something, or for a later turn.
    if (l.on || (l.wait > 0 && !STATS[l.a] && !THEFT[l.a] && ![950, 952, 1020, 1040, 1078, 1033, 1159].includes(l.a) && !TUNES.has(l.a))) {
      const turns = l.on ? (l.held >= NEVER || (!l.held && l.turns < 0) ? -1 : Math.max(1, l.held || l.turns)) : 1;
      const line = l.on ? l : { ...l, on: [LATER] };
      if (l.a === 1061 || l.a === 765) { lay(to.map((x) => this.held(L, l, x.id, l.a === 1061 ? "communion" : "guarded", l.a === 765 ? L.by : 1, { turns }))); return; }
      if (l.a === 1159) { lay(to.map((x) => this.held(L, l, x.id, "healTaken", l.dice - 100, { turns }))); return; }
      lay((to.length ? to : [{ id: L.by }]).map((x) => this.held(L, l, x.id, "hook", 0, { turns, hook: { line, spell, grade: L.rank.grade, by: L.by, crit: L.crit, root: L.root, aim: L.aim } })), true);
      if (l.on?.includes("I")) this.play(L, { ...l, on: null }, to.filter((x) => fitsNow(this.d, l.who, x.id, L.by, null)), null);
      return;
    }
    const by = this.unit(L.by);
    const live = (x: Body) => { const u = this.unit(x.id); return u && u.hp > 0 ? u : null; };
    const buff = (stat: BuffStat, n: (x: Body) => number, more?: Partial<Held>) => {
      const list = to.flatMap((x) => { const v = n(x); return v ? [this.held(L, l, x.id, stat, v, more)] : []; });
      this.gave.push(...list);
      lay(list);
    };

    if (EL[l.a] || l.a === 1016) {
      if (!by || by.is.peaceful) return;
      const el = elementOf(l.a === 1016 ? "e" : EL[l.a], by.atk.chars);
      this.el ??= el;
      const base = total(this.d.active.filter((a) => a.who === by.id), "base", spell);
      const luck = fate ? (fate > 0 ? 1 : 0) : (this.roll?.() ?? 0.5);
      for (const b of to) {
        const x = live(b);
        if (!x) continue;
        const melee = dist(by.at, x.at) <= 1;
        const kept = (1 + (this.combo.get(L.by) ?? 0) / 100) * (1 + (L.gate ?? 0) / 100) * (1 - (melee ? x.guard.melee : x.guard.ranged) / 100) * (l.fade ? 1 - (l.fade[0] * Math.min(l.fade[1], dist(L.aim, b.at))) / 100 : 1) * (l.a === 1016 ? Math.min(1, by.mp / Math.max(1, by.full.mp)) : 1);
        const deal = (r: Line, crit: boolean) => {
          const [lo, hi] = [r.dice, Math.max(r.dice, r.side)].map((n) => Math.max(0, Math.floor(hit(n + base, el, by.atk, x.res, { melee, crit }) * kept) - (crit ? x.critRes : 0)));
          return this.roll || fate ? Math.min(hi, lo + Math.floor(luck * (hi - lo + 1))) : (lo + hi) / 2;
        };
        let n = deal(l, L.crit);
        if (twin) n += (deal(twin, true) - n) * this.chance;
        n = this.wound(L, x.id, n * L.odds, { melee, el, ...(this.source === "trap" ? { trap: true } : this.source === "turn" ? { poison: true } : {}) });
        if (STEALS.has(l.a) && n > 0) { const r = healIn(this.d, L.by, Math.floor(n / 2)); this.d = r.duel; this.healed += r.n; if (r.n) this.fire(L.by, ["H"], this.cause(L, r.n)); }
      }
      return;
    }
    if (FLESH[l.a] || l.a === 1223) {
      if (!by || by.is.peaceful) return;
      const life = l.a === 1223 ? (L.cause?.n ?? L.sum.n) : { now: by.hp, gone: by.max - by.hp, eroded: by.eroded }[FLESH[l.a][0]];
      const el = l.a === 1223 ? null : elementOf(FLESH[l.a][1], by.atk.chars);
      const base = Math.floor((life * l.dice * L.odds) / 100);
      for (const b of to) {
        const x = live(b);
        if (!x) continue;
        // Several pillars beside the same one: only one of them counts. TO CHECK in the game.
        const k = `${x.id}.pillar`;
        if (spell === PILLAR) { if (this.d.seared?.includes(k)) continue; this.d = { ...this.d, seared: [...(this.d.seared ?? []), k] }; }
        const n = el ? Math.floor(base * (1 + (x.res.taken ?? 0) / 100) * (1 - Math.min(50, x.res.resistPct[el]) / 100) - x.res.resistFlat[el]) : base;
        this.wound(L, x.id, n, { melee: dist(by.at, x.at) <= 1, el });
      }
      return;
    }
    if (HEALS[l.a]) {
      if (!by) return;
      const el = elementOf(HEALS[l.a], by.atk.chars);
      const more = this.d.active.reduce((n, a) => n + (a.stat === "tune" && a.who === by.id && a.of === spell && a.wait === 0 && a.tune!.a === 2935 ? a.tune!.n : 0), 0);
      const n = Math.floor((value() + more) * (1 + by.atk.chars[el] / 100) + by.aid.heal);
      for (const x of to) this.heal(L, x.id, n * L.odds * (1 + (L.gate ?? 0) / 100));
      return;
    }
    if (TAKEN[l.a]) {
      const [stat, dodge, mine] = TAKEN[l.a];
      for (const b of to) {
        const x = live(b);
        if (!x || !by) continue;
        const want = Math.round(value());
        const sure = !dodge || x.side === by.side;
        const odds = sure ? undefined : oddsOf(by, x, stat, want, this.roll);
        const went = sure ? { duel: this.d, n: Math.min(x[stat], want) } : drainedIn(this.d, by, x, stat, want, this.roll);
        const { n } = went;
        this.d = went.duel;
        if (n > 0) {
          lay([this.held(L, l, x.id, stat, -n)]);
          this.note(x, stat, -n, L.root, odds ? { odds } : {});
          if (mine) { lay([this.held(L, l, by.id, stat, n, { turns: 1, n: l.n + 500 })]); this.note(by, stat, n, L.root, odds ? { odds } : {}); }
          if ((mine || dodge) && n >= 0.5) this.fire(by.id, [stat === "ap" ? "CAPAS" : "CMPAS"], { source: x.id, n });
        }
        // Trying is enough for whoever waits for it.
        this.fire(x.id, [stat === "ap" ? "APA" : "MPA"], this.cause(L, n));
      }
      return;
    }
    if (STATS[l.a]) {
      const [stat, sign] = STATS[l.a];
      const n = Math.round(value());
      if (stat === "ap" || stat === "mp") for (const x of to) if (!l.wait) this.note(x, stat, sign * n, L.root);
      buff(stat, () => sign * n);
      if (stat === "range" && sign * n < 0 && !l.wait) for (const x of to) this.fire(x.id, ["R"], this.cause(L, n));
      return;
    }
    if (THEFT[l.a]) {
      const n = Math.round(value());
      buff(THEFT[l.a], () => -n);
      if (to.length) lay([this.held(L, l, L.by, THEFT[l.a], n * to.length, { n: l.n + 500 })]);
      if (l.a === 320) for (const x of to) this.fire(x.id, ["R"], this.cause(L, n));
      return;
    }
    if (TUNES.has(l.a)) {
      if (l.a === 293) buff("base", () => l.value, { of: l.dice });
      else lay(to.map((x) => this.held(L, l, x.id, "tune", l.value, { of: l.dice, tune: { a: l.a, n: l.value } })), true);
      return;
    }
    if (LAUNCHES.has(l.a)) {
      const next = { crit: L.crit, root: L.root, depth: L.depth + 1, odds: L.odds, cause: L.cause, gate: L.gate, ...(L.gate !== null ? { from: L.from } : {}), ...(this.source === "trap" ? { from: L.from } : {}) };
      const go = (caster: number, cell: Cell) => this.launch(l.dice, l.side || undefined, caster, cell, next);
      if (l.a === 2960) { go(L.by, L.aim); return; }
      const most = [2160, 2792, 2793].includes(l.a) && l.value ? l.value : Infinity;
      const list = Number.isFinite(most) ? [...to].sort((a, b) => dist(a.at, L.aim) - dist(b.at, L.aim)).slice(0, most) : to;
      for (const b of list) {
        // Where it stands by now, when it is still there.
        const at = this.unit(b.id)?.at ?? b.at;
        if ([792, 793, 2792, 2793].includes(l.a)) go(b.id, at);
        else if (l.a === 1160 || l.a === 2160) go(L.by, at);
        else if (l.a === 1019) go(L.by, this.unit(L.by)?.at ?? L.from);
        else if (l.a === 2794 || l.a === 2795) go(b.id, L.aim);
        else { const c = this.unit(L.cause?.source ?? L.by)?.at; if (c) go(b.id, c); }
      }
      return;
    }

    const goal: [number, Cell][] = [];
    const travel = () => goal.forEach(([id, c]) => this.port(L, id, c));
    switch (l.a) {
      case 50: {
        const b = to.find((x) => x.id !== L.by);
        const x = b && live(b);
        if (!x || !by || x.on !== null || by.on !== null || x.is.rooted || x.is.fixed || x.mate?.creature.still || unitsOf(this.d).some((o) => o.on === by.id || o.on === x.id)) return;
        this.d = { ...this.d, players: alter(this.d.players, x.id, (t) => ({ ...t, before: t.at, at: by.at, on: by.id })) };
        this.shake(x.id, L.by, "carry");
        const mark = (id: number, state: number) => { const list: Held[] = []; const y = bodiesOf(this.d).find((o) => o.id === id)!; this.state(L, { ...l, turns: -1, firm: true }, y, state, list); lay(list); };
        mark(by.id, CARRIER);
        mark(x.id, CARRIED);
        this.fire(by.id, [`EON${CARRIER}`, `EACT${CARRIER}`], this.cause(L));
        this.fire(x.id, [`EON${CARRIED}`, `EACT${CARRIED}`], this.cause(L));
        return;
      }
      case 51: {
        const x = unitsOf(this.d).find((o) => o.on === L.by);
        if (!x || !this.free(L.aim)) return;
        this.letGo(x.id);
        const y = this.unit(x.id);
        if (y) this.moved(y, stepTo("me", L.aim, seenFrom(this.d, y)), L, ["TP"]);
        return;
      }
      case 5: case 1103: case 6: {
        const push = l.a !== 6;
        const order = [...to].sort((a, b) => (push ? -1 : 1) * (dist(a.at, L.aim) - dist(b.at, L.aim)));
        for (const b of order) { const at = this.unit(b.id)?.at; if (!at) continue; const from = !same(at, L.aim) ? L.aim : this.source === "trap" ? L.from : (L.gate === null ? (this.unit(L.by)?.at ?? L.from) : L.from); if (!same(from, at)) this.shove(L, b.id, push ? "push" : "pull", l.dice, from, l.a === 5); }
        return;
      }
      case 1041: if (to.length) this.shove(L, L.by, "push", l.dice, L.aim, true); return;
      case 1042: this.shove(L, L.by, "pull", l.dice, L.aim, false); return;
      case 4: {
        // "The first free cell" of a zone.
        const to = l.dice < 63 ? L.aim : firstFree([...this.d.field.cells].filter((c) => inLine(l, L.from, L.aim, c)), L.aim, (c) => this.free(c));
        if (to) this.port(L, L.by, to);
        return;
      }
      case AURA: case HUSH: lay(to.map((x) => this.held(L, l, x.id, "tune", l.a === AURA ? l.side + 1 : 1, { tune: { a: l.a, n: l.dice } })), true); return;
      case 434: {
        const seat = this.seatOf(L.by);
        this.d = sameUnits(this.d, { ...this.d, active: this.d.active.map((a) => (a.stat === "tune" && a.tune!.a === AURA && a.tune!.n === l.dice && a.seat === seat && to.some((x) => x.id === a.who) ? { ...a, value: l.side + 1 } : a)) });
        return;
      }
      case COUNTER: {
        const ids = to.map((x) => x.id);
        this.d = sameUnits(this.d, { ...this.d, active: this.d.active.filter((a) => !(a.stat === "tune" && a.tune!.a === COUNTER && a.of === spell && ids.includes(a.who))) });
        lay(to.map((x) => this.held(L, l, x.id, "tune", l.dice, { of: spell, tune: { a: COUNTER, n: l.dice, span: [l.side, l.value] } })), true);
        return;
      }
      case 4071: case 4072: case 4073:
        for (const x of to) {
          const d = counted(this.d, x.id, l.dice, (n, start, top) => (l.a === 4073 ? (l.value ? top : start) : n + (l.a === 4071 ? l.value : -l.value)));
          if (!d) continue;
          this.d = sameUnits(this.d, d);
          this.fire(x.id, Array.from({ length: countOf(d, x.id, l.dice) }, (_, k) => `CTT${l.dice}>${k}`), this.cause(L));
        }
        return;
      case FLOOR: lay(to.map((x) => this.held(L, l, x.id, "tune", 1, { tune: { a: l.a, n: l.dice } })), true); return;
      case 2853: buff("flee", (x) => -Math.floor(((this.unit(x.id)?.aid.flee ?? 0) * l.dice) / 100)); return;
      case 2184: {
        for (const b of to) {
          const [x, me] = [live(b), this.unit(L.by)];
          if (!x || !me || x.on !== null || x.id === me.id || this.stuck(x).push || x.mate?.creature.rooted) continue;
          const end = followed(this.d, x.at, me.at, (c) => this.free(c));
          if (!same(end, x.at)) this.moved(x, stepTo("me", end, seenFrom(this.d, x)), L, ["F"]);
        }
        return;
      }
      case 8: { const x = to.find((b) => b.id !== L.by); const u = x && live(x); if (u && by) this.exchange(L, by, u); return; }
      case 783: case 1043: {
        if (!by) return;
        const [dx, dy] = [Math.sign(L.aim.x - by.at.x), Math.sign(L.aim.y - by.at.y)];
        if ((dx && dy) || (!dx && !dy)) return;
        const ahead = unitsOf(this.d).filter((x) => x.id !== by.id && (l.who.kinds.includes("A") || x.side === by.side)).map((x) => ({ x, n: (x.at.x - by.at.x) * dx + (x.at.y - by.at.y) * dy })).filter(({ x, n }) => n > 0 && x.at.x === by.at.x + dx * n && x.at.y === by.at.y + dy * n).sort((a, b) => a.n - b.n);
        const far = dist(by.at, L.aim);
        const pick = l.a === 783 ? ahead.find((a) => a.n === 1) : ahead.find((a) => a.n > far);
        if (pick) this.shove(L, pick.x.id, l.a === 783 ? "push" : "pull", dist(pick.x.at, L.aim), by.at, false);
        return;
      }
      case 1104: { const c = this.unit(L.by)?.at; if (c) this.port(L, L.by, mirror(c, L.aim)); return; }
      case 1105: { const c = this.unit(L.by)?.at; for (const b of to) { const x = live(b); if (x && c) goal.push([b.id, mirror(x.at, c)]); } travel(); return; }
      // Everybody leaves from where they stood: two who swap do not swap back.
      case 1106: for (const b of to) { const x = live(b); if (x) goal.push([b.id, mirror(x.at, L.aim)]); } travel(); return;
      case 1100: for (const b of to) { const x = live(b); if (x?.before) goal.push([b.id, x.before]); } travel(); return;
      case 1099: for (const b of to) { const c = this.d.began?.[b.id]; if (c) this.port(L, b.id, c); } return;
      case 1101: for (const b of to) { const x = live(b); if (x && by) this.exchange(L, by, x, true); } return;
      case 1181: {
        const seat = this.seatOf(L.by);
        const old = this.d.portals ?? [];
        if (old.some((p) => same(p.at, L.aim)) || !onField(L.aim, this.d.field)) return;
        const mine = old.filter((p) => p.seat === seat);
        this.laid = true;
        this.d = { ...this.d, last: this.d.last + 1, portals: [...old.filter((p) => p.seat !== seat || mine.length < MOST || p !== mine[0]), { n: this.d.last + 1, at: L.aim, seat, flat: l.value, step: l.dice }] };
        return;
      }
      case 1182: for (const b of to) this.pass(b.id); return;
      case 1183: {
        const side = sideOf(this.seatOf(L.by));
        const shut = (p: { at: Cell; seat: Seat }) => (EVERYWHERE.has(l.shape) ? sideOf(p.seat) === side : inLine(l, L.from, L.aim, p.at));
        if (!this.d.portals?.some(shut)) return;
        this.laid = true;
        this.d = { ...this.d, portals: this.d.portals.map((p) => (shut(p) ? { ...p, off: true as const } : p)) };
        return;
      }
      case 1009: this.explode(L, to.map((x) => x.id)); return;
      case 1027: this.d = { ...this.d, active: this.d.active.filter((a) => a.stat !== "combo" || !to.some((x) => x.id === a.who)) }; buff("combo", () => l.dice); return;
      case 1097: {
        if (!by || !this.free(L.aim)) return;
        const [dx, dy] = [L.aim.x - by.at.x, L.aim.y - by.at.y];
        const spots = [{ x: by.at.x - dx, y: by.at.y - dy }, { x: by.at.x - dy, y: by.at.y + dx }, { x: by.at.x + dy, y: by.at.y - dx }].filter((c) => this.free(c));
        if (!this.port(L, L.by, L.aim)) return;
        const seat = this.seatOf(L.by);
        const ghosts = spots.slice(0, l.dice).map((at, i): Mate => ({ n: this.d.last + 1 + i, at, before: null, creature: ILLUSION, spell: L.root, born: this.d.turn, bonus: [], spent: { ap: 0, mp: 0 }, leaves: this.d.turn + 1, then: null, under: null, hp: 1, max: 1, casts: [] }));
        this.d = { ...this.d, last: this.d.last + ghosts.length, players: this.d.players.map((t, i) => (i === seat ? { ...t, mates: [...t.mates, ...ghosts] } : t)) };
        this.born.push(...ghosts.map((g) => g.n));
        return;
      }
      case 781: case 782: lay(to.map((x) => this.held(L, l, x.id, "tune", 1, { tune: { a: l.a, n: 1 } })), true); return;
      case 1026: {
        const laid = new Set(rankOf(l.value)?.lines.filter((x) => LAYS.has(x.a)).map((x) => x.dice));
        for (const g of this.d.grounds) if (g.script && laid.has(g.script[0]) && g.seat === this.seatOf(L.by) && (EVERYWHERE.has(l.shape) || inLine(l, L.from, L.aim, g.at))) this.burst(L, g);
        return;
      }
      case 2023: {
        for (const g of this.d.grounds) {
          if (!g.rune || g.seat !== this.seatOf(L.by) || !(EVERYWHERE.has(l.shape) || inLine(l, L.from, L.aim, g.at)) || !this.d.grounds.includes(g)) continue;
          this.d = { ...this.d, grounds: this.d.grounds.filter((x) => x !== g) };
          this.launch(g.script![0], g.script![1], heroId(g.seat), g.at, { depth: L.depth + 1, cause: this.cause(L), root: L.root });
        }
        return;
      }
      case 2027: return;
      case 141: for (const b of to) this.kill(L, b.id); return;
      case 181:
        // One on each free cell beside.
        if (l.shape === 81) for (const c of [...this.d.field.cells].filter((c) => inLine(l, L.from, L.aim, c))) this.invoke(L, l.dice, l.side, c);
        else this.invoke(L, l.dice, l.side, L.aim);
        return;
      case 1008: if (BOMBS[l.dice] && bodiesOf(this.d).some((b) => b.hp > 0 && same(b.at, L.aim))) { this.launch(BOMBS[l.dice].thrown, l.side, L.by, L.aim, { crit: L.crit, depth: L.depth + 1, root: L.root }); return; }
      // falls through
      case 1011: this.invoke(L, l.dice, l.side, L.aim, { free: l.a === 1011 }); return;
      case 180: this.invoke(L, 0, 1, L.aim, { free: true }); return;
      case 405: case 2796: {
        for (const b of to) {
          if (b.hero || !live(b)) continue;
          this.fallen.add(b.id);
          this.d = { ...this.d, players: this.d.players.map((t) => ({ ...t, mates: t.mates.filter((m) => m.n !== b.id) })) };
          this.invoke(L, l.dice, l.side, b.at, { free: l.a === 2796 });
        }
        return;
      }
      case 400: {
        if (this.d.traps.some((t) => same(t.at, L.aim)) || !this.free(L.aim)) return;
        const seat = this.seatOf(L.by);
        this.laid = true;
        this.d = sameUnits(this.d, { ...this.d, last: this.d.last + 1, traps: [...this.d.traps, { n: this.d.last + 1, spell: L.root, at: L.aim, seat, kind: { zone: { shape: l.shape, p1: l.p1, p2: l.p2 }, effects: [], other: false }, script: [l.dice, l.side] }] });
        return;
      }
      case 401: case 402: case 1091: case 1165: case 2022: {
        const seat = this.seatOf(L.by);
        this.laid = true;
        const g: Ground = { when: l.a === 402 ? "end" : l.a === 1091 ? "aura" : "start", turns: l.turns < 0 ? -1 : Math.max(1, l.turns), zone: { shape: l.shape, p1: l.p1, p2: l.p2 }, hits: [], extras: [], n: this.d.last + 1, seat, spell: L.root, at: L.aim, script: [l.dice, l.side], ...(l.a === 1091 ? { within: [] } : {}), ...(l.a === 2022 ? { rune: true as const } : {}) };
        this.d = { ...this.d, last: this.d.last + 1, grounds: [...this.d.grounds, g] };
        return;
      }
      case 950: case 952: {
        const list: Held[] = [];
        const S = statesOf(this.d);
        const news = to.filter((x) => !has(S, x.id, l.value));
        if (l.a === 950) for (const x of to) this.state(L, l, x, l.value, list);
        else for (const x of to) { list.push(this.held(L, l, x.id, "unmark", 1, { mark: l.value })); for (const f of flagsOf(l.value)) list.push(this.held(L, l, x.id, f as BuffStat, -9)); }
        lay(list, !flagsOf(l.value).length);
        if (l.a === 950 && !l.wait) for (const x of news) this.fire(x.id, [`EON${l.value}`, `EACT${l.value}`], this.cause(L));
        return;
      }
      case 951: this.drop(L, to.map((x) => x.id), (a) => a.mark === l.value && a.stat !== "unmark"); return;
      case 406: case 1406: this.drop(L, to.map((x) => x.id), (a) => a.spell === l.value && (l.a === 406 || Math.floor(a.n / 1000) === l.side) && !this.running.has(a.hook!)); return;
      case 1075: {
        const ids = to.map((x) => x.id);
        const mine = this.d.active.filter((a) => ids.includes(a.who) && !a.firm && !a.late && a.turns > 0);
        if (!mine.length) return;
        const before = this.d;
        this.d = filled(before, { ...before, active: before.active.flatMap((a) => (!mine.includes(a) ? [a] : a.turns > l.dice ? [{ ...a, turns: a.turns - l.dice }] : [])) });
        for (const x of to) if (mine.some((a) => a.who === x.id)) this.note(x, "state", l.dice, L.root, { state: "shorten" });
        // Whoever loses a state this way may be waiting for it.
        for (const id of new Set(mine.filter((a) => a.stat === "mark" && a.turns <= l.dice).map((a) => a.who))) this.fire(id, ["DIS"], this.cause(L));
        return;
      }
      case 1036: case 1045: {
        for (const x of to) {
          const s = this.unit(x.id)?.spells.find((o) => o.id === l.dice);
          if (!s?.cooldown) continue;
          const { turn } = this.d;
          const set = (t: number) => (l.a === 1036 ? t - l.value : Math.min(turn, turn - s.cooldown + l.value));
          this.d = sameUnits(this.d, { ...this.d, players: alter(this.d.players, x.id, (t) => ({ ...t, casts: l.a === 1045 && l.value > 0 && !t.casts.some((c) => c.spell === s.id) ? [...t.casts, { spell: s.id, turn: set(0), on: null }] : t.casts.map((c) => (c.spell === s.id ? { ...c, turn: set(c.turn) } : c)) })) });
          this.recast(x.id);
        }
        return;
      }
      case 1020: case 1040: {
        const n = l.a === 1040 ? Math.round(value()) : Math.floor(((by?.atk.level ?? 200) * value()) / 100);
        buff("shield", () => n);
        if (!l.wait) for (const x of to) this.note(x, "shield", n, L.root);
        if (!l.wait && to.length) this.fire(L.by, ["CS"], { source: to[0].id, n });
        return;
      }
      case 1078: case 1033: buff("vit", (x) => Math.floor((x.max * l.dice) / 100) * (l.a === 1033 ? -1 : 1)); return;
      case 1048: for (const b of to) { const x = live(b); if (!x) continue; const n = Math.min(x.hp - 1, Math.floor((x.hp * l.dice) / 100)); this.d = { ...this.d, players: alter(this.d.players, x.id, (t) => ({ ...t, hp: t.hp - n })) }; this.note(x, "hurt", n, L.root, { own: true }); } return;
      case 1109: for (const x of to) this.heal(L, x.id, (x.max * value() * L.odds) / 100); return;
      case 90: {
        const n = by ? Math.floor((by.hp * value()) / 100) : 0;
        const others = to.filter((x) => x.id !== L.by);
        if (!by || !others.length || n <= 0) return;
        this.d = { ...this.d, players: alter(this.d.players, by.id, (t) => ({ ...t, hp: t.hp - n })) };
        this.note(by, "hurt", n, L.root, { own: true });
        for (const x of others) this.heal(L, x.id, n);
        return;
      }
      case 2973: for (const x of to) this.heal(L, x.id, ((L.sum.n || L.cause?.n || 0) * l.dice) / 100); return;
      case 786: { const s = L.cause?.source; if (s !== null && s !== undefined) this.heal(L, s, ((L.cause?.n ?? 0) * (l.value || l.dice)) / 100); return; }
      case 1163: buff("taken", () => l.dice - 100); return;
      case 265: buff("armor", () => l.value || l.dice); return;
      case 1159: buff("healTaken", () => l.dice - 100); return;
      case 1061: buff("communion", () => 1); return;
      case 765: buff("guarded", () => L.by); return;
      case 150: { const list = to.map((x) => this.held(L, l, x.id, "hidden", 1)); lay(list); for (const x of to) this.note(x, "state", 1, L.root, { state: "hidden" }); return; }
      case 202: for (const b of to) if (live(b)?.is.hidden) { this.drop(L, [b.id], (a) => a.stat === "hidden"); this.note(b, "state", 1, L.root, { state: "seen" }); } return;
      case 1031: { const x = this.unit(L.by); if (x) this.d = { ...this.d, players: alter(this.d.players, x.id, (t) => ({ ...t, spent: { ap: t.spent.ap + x.ap, mp: t.spent.mp + x.mp } })) }; return; }
      default: this.unknown.add(l.a);
    }
  }
  /** Its casts changed: what was worked out for it does not hold. */
  private recast(id: number) { void id; this.d = { ...this.d }; }
}
const mirror = (c: Cell, o: Cell): Cell => ({ x: 2 * o.x - c.x, y: 2 * o.y - c.y });

/** A cast, once it is paid. `chance`: of a critical hit when nothing is drawn. */
export function ranIn(d: Duel, who: number, spell: number, aim: Cell, crit: boolean, chance: number, roll: Roll, gate: { from: Cell; aim: Cell; bonus: number } | null = null): Ran {
  const r = new Run(d, roll, "spell", roll ? 0 : chance, true);
  if (crit) r.fire(who, ["CC"], { source: who, n: 0 });
  r.fire(who, ["CAP"], { source: who, n: 0 });
  if (gate) r.fire(who, ["PST"], { source: who, n: 0 });
  r.launch(spell, undefined, who, gate?.aim ?? aim, { crit, ...(gate ? { from: gate.from, gate: gate.bonus } : {}) });
  for (const x of bodiesOf(r.d)) r.falls(x.id, who);
  // States that only served for the time of the cast are not told.
  const S = statesOf(r.d);
  return { duel: r.d, notes: r.notes.filter((n) => n.state !== "mark" || has(S, n.id, n.mark!)), hurt: [...r.hurt.values()], melee: r.melee, ported: r.ported, el: r.el, healed: r.healed, gave: r.gave, born: r.born, laid: r.laid, unknown: r.unknown };
}
const scripted = (d: Duel) => d.active.some((a) => a.stat === "hook") || d.grounds.some((g) => g.script);
/** What everybody casts on itself when the fight begins. */
export function openedIn(d: Duel, roll: Roll): Duel {
  const r = new Run(d, roll, "turn");
  d.players.forEach((t, seat) => { if (SCRIPTED.has(breedOf(t.hero.cls))) for (const [id, grade] of firstsOf(t.hero.cls, t.hero.spells)) r.launch(id, grade, heroId(seat), t.at, { depth: 1 }); });
  // The first turn starts too.
  r.fire(heroId(d.playing), ["TB", "ATB"], { source: heroId(d.playing), n: 0 });
  ringing(r);
  return r.d;
}
/** Those who carry and those who are carried, after a move that was not theirs to follow. */
export function heldUp(was: Duel, d: Duel, roll: Roll): Told {
  if (!unitsOf(d).some((x) => x.on !== null) && !d.active.some((a) => a.mark === CARRIER)) return { duel: d, notes: [] };
  const r = new Run(d, roll, "turn");
  r.hold(was);
  return r.told();
}
/** Something happened to some fighters outside of a script: what waits for it goes off. */
export function firedIn(d: Duel, list: { id: number; names: string[]; source: number | null; n?: number }[], roll: Roll, source: Note["by"] = "turn"): Told {
  if (!list.length || d.over !== null || !d.active.some((a) => a.stat === "hook")) return { duel: d, notes: [] };
  const r = new Run(d, roll, source);
  for (const x of list) r.fire(x.id, x.names, { source: x.source, n: x.n ?? 0 });
  return r.told();
}
/** Blows given by what is not a script, as those who bear waiting lines feel them. */
export const struckIn = (d: Duel, blows: { id: number; n: number; soak: number; by: number; melee: boolean; el: Element | null; push?: boolean; weapon?: boolean; dead?: boolean }[], roll: Roll): Told => {
  if (!d.active.some((a) => a.stat === "hook")) return { duel: d, notes: [] };
  return firedIn(d, blows.flatMap((b) => { const x = unitOf(d, b.id); if (!x) return []; const names = namesOf(d, x, b); return [{ id: b.id, source: b.by, n: b.n, names: [...(b.n > b.soak ? [...names, "DV"] : []), ...(b.soak > 0 ? names.map((k) => `X${k}`) : []), ...(x.hp <= 0 ? ["X"] : [])] }]; }), roll, "spell");
};
/** The walls between bombs: whoever goes through one, or finds itself in one it was not in. `path`: the cells someone walked. */
export function searedIn(before: Duel, d: Duel, roll: Roll, path?: { who: number; cells: Cell[] }): Told {
  const now = d.over === null ? firesOf(d) : [];
  if (!now.length) return { duel: d, notes: [] };
  const old = firesOf(before);
  const r = new Run(d, roll, "glyph");
  if (path) r.scorch(path.who, path.cells);
  for (const x of unitsOf(d)) {
    const was = unitOf(before, x.id);
    const news = now.filter((f) => f.cells.some((c) => same(c, x.at)) && !(was && old.some((o) => o.seat === f.seat && o.kind === f.kind && o.cells.some((c) => same(c, was.at)))));
    if (news.length) r.scorch(x.id, [x.at]);
  }
  for (const x of bodiesOf(r.d)) r.falls(x.id, x.id);
  return r.told();
}
/** Those who came on a portal by a move of their own. */
export function passedIn(before: Duel, d: Duel, roll: Roll): Told {
  if (!d.portals?.length || d.over !== null) return { duel: d, notes: [] };
  const r = new Run(d, roll, "turn");
  for (const x of unitsOf(d)) { const was = unitOf(before, x.id); if (was && !same(was.at, x.at) && !(before.portals ?? []).every((p) => !same(p.at, x.at))) r.pass(x.id); }
  return r.told();
}
/** Traps of the data met on a walk. */
export function sprungIn(d: Duel, list: number[], by: number, roll: Roll): Told {
  const r = new Run(d, roll, "trap");
  for (const n of list) r.spring(n, by);
  return r.told();
}
/** The start or the end of a turn: waiting lines, then the glyphs under the feet of who plays. `only`: who plays, among those of the seat. */
export function turnedIn(d: Duel, seat: Seat, when: "start" | "end", roll: Roll, only: (u: Unit) => boolean = () => true): Told {
  const fires = when === "start" && firesOf(d).length > 0;
  if (!scripted(d) && !fires) return { duel: d, notes: [] };
  const r = new Run(d, roll, "turn");
  r.dusk = when === "end";
  for (const x of unitsOf(d).filter((u) => u.seat === seat && only(u))) {
    r.fire(x.id, when === "start" ? ["TB", "ATB"] : ["TE"], { source: x.id, n: 0 });
    if (fires) r.scorch(x.id, [unitOf(r.d, x.id)?.at ?? x.at]);
    for (const g of r.d.grounds) if (g.script && g.when === when) { const u = unitOf(r.d, x.id); if (u && u.hp > 0 && covers({ at: g.at, kind: { zone: g.zone, effects: [], other: false } }, u.at)) r.launch(g.script[0], g.script[1], heroId(g.seat), u.at, { depth: 1, cause: { source: x.id, n: 0 }, root: g.spell, only: u.id }); }
  }
  for (const x of bodiesOf(r.d)) r.falls(x.id, x.id);
  return r.told();
}
/** What was told to come later comes now. */
export function dueIn(d: Duel, seat: Seat, roll: Roll): Told {
  const list = d.active.filter((a) => a.stat === "hook" && a.seat === seat && a.wait === 0 && a.hook!.line.on?.[0] === LATER);
  if (!list.length) return { duel: d, notes: [] };
  const r = new Run({ ...d, active: d.active.filter((a) => !list.includes(a)) }, roll, "turn");
  r.due = true;
  for (const a of list) if (fitsNow(r.d, a.hook!.line.who, a.who, a.hook!.by, null)) r.wake(a, null);
  return r.told();
}
/** The auras worn by fighters: who came in, who went out. What they set off may move somebody again. */
function ringing(r: Run) {
  for (let turn = 0; turn < 4 && r.d.over === null; turn++) {
    const now = [...new Set(bellsOf(r.d).filter((b) => AURAS[b.id]).map((b) => `${b.seat}.${b.id}`))];
    const old = r.d.bells ?? {};
    const all = [...new Set([...Object.keys(old), ...now])].map((k) => { const [seat, id] = k.split(".").map(Number); return { k, seat: seat as Seat, id, was: old[k], is: now.includes(k) ? insideOf(r.d, seat as Seat, id) : null }; });
    if (all.every((x) => x.was && x.is && x.was.length === x.is.length && x.was.every((i) => x.is!.includes(i)))) break;
    r.d = { ...r.d, bells: Object.fromEntries(all.flatMap((x) => (x.is ? [[x.k, x.is]] : []))) };
    for (const { seat, id, was, is } of all) {
      const { in: enter, out, late } = AURAS[id];
      const go = (list: number[], [spell, grade]: [number, number]) => { for (const i of list) { const u = unitOf(r.d, i); if (u && u.hp > 0) r.launch(spell, grade, heroId(seat), u.at, { depth: 1, cause: { source: i, n: 0 }, only: i }); } };
      const left = (was ?? []).filter((i) => !is?.includes(i));
      if (left.length && enter) r.d = filled(r.d, { ...r.d, active: r.d.active.filter((a) => a.spell !== enter[0] || Math.floor(a.n / 1000) !== enter[1] || a.seat !== seat || !left.includes(a.who) || a.stat === "mark") });
      if (left.length && is && out) go(left, out);
      if (is && enter && (was || !late)) go(is.filter((i) => !was?.includes(i)), enter);
    }
    for (const seat of new Set(all.map((x) => x.seat))) {
      const n = crowdIn(r.d, seat);
      for (const k of ["friends", "foes", "all"] as const) r.d = counted(r.d, heroId(seat), CROWD[k], () => n[k]) ?? r.d;
    }
  }
}
/** Auras on the ground: whoever comes in gets their effects, whoever leaves loses them, and so does everybody when they end. */
export function aurasIn(before: Duel, d: Duel, roll: Roll): Told {
  const worn = !!d.bells || d.active.some((a) => a.stat === "tune" && a.tune!.a === AURA);
  if (!worn && !d.grounds.some((g) => g.within) && !before.grounds.some((g) => g.within)) return { duel: d, notes: [] };
  const r = new Run(d, roll, "glyph");
  if (worn) ringing(r);
  const clear = (g: Ground, ids: number[]) => { if (ids.length) r.d = filled(r.d, { ...r.d, active: r.d.active.filter((a) => a.spell !== g.script![0] || a.seat !== g.seat || !ids.includes(a.who)) }); };
  for (const g of before.grounds) if (g.within && g.script && !d.grounds.some((o) => o.n === g.n)) clear(g, g.within);
  for (const g of d.grounds) {
    if (!g.within || !g.script) continue;
    const now = unitsOf(r.d).filter((x) => covers({ at: g.at, kind: { zone: g.zone, effects: [], other: false } }, x.at)).map((x) => x.id);
    clear(g, g.within.filter((id) => !now.includes(id)));
    for (const id of now) if (!g.within.includes(id)) { const x = unitOf(r.d, id); if (x) r.launch(g.script[0], g.script[1], heroId(g.seat), x.at, { depth: 1, cause: { source: id, n: 0 }, root: g.spell, only: id }); }
    r.d = { ...r.d, grounds: r.d.grounds.map((o) => (o.n === g.n ? { ...o, within: now } : o)) };
  }
  return r.told();
}
