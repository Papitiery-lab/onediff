import type { Buff, Hit } from "../spell-damage";
import { bonusOf, nextTurn, total } from "./bonus";
import { stack } from "./chain";
import { elementOf, pushHit, spellHit } from "./damage";
import { apply, blast, drain, hurtIn, laidFor, roadsOf, tick, type Roll, type Told } from "./duel-effects";
import { alter, crowd, foesOf, friendsOf, heroId, otherSide, placed, seenFrom, unitAt, unitOf, unitsOf, worth, type Duel, type Event, type Ground, type Held, type Hero, type Hurt, type Mate, type Note, type Side, type Team, type Unit } from "./duel-state";
import { dist, inZone, key, reach, same, TRAINING, type Cell, type Field, type Reach } from "./grid";
import { covers, play, stepTo, type Sprung } from "./moves";
import { forSelf, gets, isUsable, limitOf, type Limit, type SimSpell } from "./spells";
import { arrive, leave, nextRound, plan, slotsUsed, standing, type Ally, type Refused } from "./summons";

export * from "./duel-state";
export { laidFor, roadsOf } from "./duel-effects";

/** What a player can do in a duel: cast, walk, end its turn. Who is on the board: duel-state.ts. */
export type Why = Exclude<Reach, "ok"> | Limit | Refused | "nosim" | "state" | "noally" | "variant" | "trapped" | "glyph";

const CARRY = new Set(["carry", "throw"]);
/** Spells that work in a duel. */
export const usable = (s: SimSpell) => (isUsable(s) || ((s.extras.length > 0 || s.glyphs.length > 0) && s.needs !== "evolved")) && !s.moves.some((m) => CARRY.has(m.kind));
/** The fight as one side knows it: without the traps of the other one. */
export const veiled = (d: Duel, side: Side): Duel => (d.traps.every((t) => t.side === side) ? d : { ...d, traps: laidFor(d, side) });
/** A spell only for oneself or one's own: not when it can also take something from an enemy. */
export const homeOnly = (s: SimSpell) => forSelf(s) && !(s.range.max > 0 && s.extras.some((e) => e.to & 48 && !(e.to & 14)));
/** The Lapino spell that changes what it can cast. */
const MUTATION = 25787;

export function newDuel({ heroes, cells, walls, field = TRAINING, first }: { heroes: [Hero, Hero]; cells: [Cell, Cell]; walls: ReadonlySet<string>; field?: Field; /** The one with the most initiative unless said. */ first?: Side }): Duel {
  const team = (i: Side): Team => ({ hero: heroes[i], at: cells[i], before: null, hp: heroes[i].sheet.life, max: heroes[i].sheet.life, spent: { ap: 0, mp: 0 }, casts: [], mates: [] });
  const starts = first ?? (heroes[1].sheet.init > heroes[0].sheet.init ? 1 : 0);
  return { field, walls, sides: [team(0), team(1)], active: [], traps: [], grounds: [], turn: 1, playing: starts, first: starts, last: 0, over: null };
}

export const roomOf = (d: Duel, side: Side) => d.sides[side].hero.sheet.summons + total(bonusOf(d.active, heroId(side)), "summons") - slotsUsed(d.sides[side].mates);
export const costIn = (d: Duel, u: Unit, s: SimSpell) => s.ap + (s.summon?.dearer ? d.sides[u.side].mates.filter((a) => a.creature.id === s.summon!.rows[0].id).length : 0);
export const maxRange = (d: Duel, u: Unit, s: SimSpell) => Math.max(s.range.min, s.range.max + (s.rangeBoost ? u.range : 0) + total(bonusOf(d.active, u.id), "reach", s.id));
export function reachIn(d: Duel, u: Unit, s: SimSpell, c: Cell): Reach {
  if (same(c, u.at) && s.range.min === 0) return "ok";
  if (d.walls.has(key(c))) return "sight";
  return reach({ ...s.range, max: maxRange(d, u, s) }, u.at, c, crowd(d, u.id));
}
/** Who a hit reaches: only the other side. */
const struck = (hits: Hit[], from: Cell, aim: Cell, c: Cell) => hits.filter((h) => inZone(h.shape, h.p1, h.p2, from, aim, c));
const within = (z: Buff["zone"], from: Cell, aim: Cell, c: Cell) => !z || inZone(z.shape, z.p1, z.p2, from, aim, c);
/** What a summoning spell puts on this cell, once everybody stands where `d` says. */
export const birthsIn = (d: Duel, u: Unit, s: SimSpell, aim: Cell) =>
  s.summon && plan(s.summon.rows, u.at, aim, standing(d.sides[u.side].mates, d.turn), (c) => d.walls.has(key(c)) || !!unitAt(d, c), roomOf(d, u.side), d.field);

/** Why this limit stops the spell, whatever the cell: AP, casts of the turn, cooldown, or its variant already played. */
export function limitIn(d: Duel, u: Unit, s: SimSpell, on: number | null = null): Why | null {
  if (!usable(s)) return "nosim";
  if (s.needs && (s.needs === "changed") !== !!u.mate?.changed) return "state";
  if (s.elemental && u.casts.some((c) => c.turn === d.turn && c.spell !== s.id && u.spells.find((x) => x.id === c.spell)?.elemental)) return "glyph";
  // A fighter has a spell or its variant, never both.
  if (u.casts.some((c) => { const o = c.spell !== s.id && u.spells.find((x) => x.id === c.spell); return o && (o.variantOf === s.id || s.variantOf === o.id || (o.lineage && s.lineage)); })) return "variant";
  return limitOf({ ...s, ap: costIn(d, u, s) }, { ap: u.ap, turn: d.turn, casts: u.casts.map((c) => ({ ...c, onTarget: on !== null && c.on === on })), onTarget: on !== null });
}
/** Why a cast on this cell is refused, or null. */
export function refusalIn(d: Duel, who: number, s: SimSpell, c: Cell): Why | null {
  const u = unitOf(d, who);
  if (!u) return "nosim";
  const there = unitAt(d, c);
  const lim = limitIn(d, u, s, there?.id ?? null);
  if (lim) return lim;
  const r = reachIn(d, u, s, c);
  if (r !== "ok") return r;
  if (s.status === "summon") {
    const b = birthsIn(d, u, s, c);
    if (b === null) return "occupied";
    if (typeof b === "string") return b;
  }
  // A trap needs a cell with nobody on it, nor another trap one knows of.
  if (s.trap) { if (there) return "occupied"; if (laidFor(d, u.side).some((t) => same(t.at, c))) return "trapped"; }
  if (s.status === "gift" && !s.extras.length && !friendsOf(d, u.side).some((b) => b.id !== who && s.gifts.some((g) => within(g.zone, u.at, c, b.at)))) return "noally";
  // A jump needs a free cell, unless the spell does something else with whoever stands there.
  if (there && there.id !== who && s.moves.some((m) => m.kind === "jump" && m.shape !== 108) && !s.moves.some((m) => m.kind === "swap" || m.kind === "mirror")) return "occupied";
  return null;
}

/** What a cast on `aim` would deal to each fighter of the other side, from the least to the most, and where everybody would end up. */
export function strikeIn(d: Duel, u: Unit, s: SimSpell, aim: Cell) {
  const seen = seenFrom(d, u);
  // A caster who jumps in before the damage strikes from beside the target.
  const early = s.moves.filter((m) => m.before);
  const first = early.length ? play(early, seen, aim) : null;
  const end = s.moves.length ? play(s.moves, seen, aim) : null;
  const across = heroId(otherSide(u.side));
  const from = first?.me ?? u.at;
  const base = total(bonusOf(d.active, u.id), "base", s.id);
  const hits = foesOf(d, u.side).flatMap((f) => {
    const lines = struck(s.hits, u.at, aim, f.at);
    const cells = end?.crashes.find((x) => (x.who === "dummy" ? across : x.who) === f.id)?.cells ?? 0;
    if (!lines.length && !cells) return [];
    const now = first ? (f.id === across ? first.dummy : (first.allies.find((a) => a.n === f.id)?.at ?? f.at)) : f.at;
    const by = { melee: dist(from, now) <= 1, weapon: !!s.weapon, away: dist(aim, f.at), base };
    const hard = struck(s.crit, u.at, aim, f.at);
    const guard = f.hero ? d.sides[f.side].hero.sheet.res : null;
    const kept = 1 - (by.melee ? f.guard.melee : f.guard.ranged) / 100;
    const deal = (l: Hit[], crit: boolean) => {
      const r = spellHit(l, s.status === "random", u.atk, f.res, { ...by, crit });
      const less = (n: number) => Math.max(0, Math.floor(n * kept) - (crit ? (guard?.crit ?? 0) : 0));
      return r && { min: less(r.min), avg: less(r.avg), max: less(r.max) };
    };
    const steals = lines.filter((h) => h.kind === "steal").length / Math.max(1, lines.length);
    return [{ id: f.id, at: f.at, melee: by.melee, normal: deal(lines, false), hard: hard.length ? deal(hard, true) : null, steals, push: pushHit(cells, u.atk, f.res), el: lines[0] ? elementOf(lines[0].el, u.atk.chars) : null }];
  });
  return { hits, end, crit: s.crit.length ? Math.max(0, Math.min(100, s.critChance + u.crit)) / 100 : 0 };
}

/** Those with no life left go, a tree comes back where its doll stood, and the fight ends with the hero. */
function bury(d: Duel): { duel: Duel; gone: number[] } {
  const gone = d.sides.flatMap((t) => t.mates.filter((m) => m.hp <= 0).map((m) => m.n));
  const down = d.sides.findIndex((t) => t.hp <= 0);
  if (!gone.length && down < 0) return { duel: d, gone };
  const sides = (gone.length ? d.sides.map((t) => ({ ...t, mates: whole(t, leave(t.mates, gone)) })) : d.sides) as Duel["sides"];
  return { duel: tidied({ ...d, sides, over: down < 0 ? d.over : down ? 0 : 1 }), gone: [...gone, ...(down < 0 ? [] : [heroId(down as Side)])] };
}
/** Without the bonuses of those who left. */
function tidied(d: Duel): Duel {
  const still = new Set([0, -1, ...d.sides.flatMap((t) => t.mates.map((m) => m.n))]);
  return d.active.every((a) => still.has(a.who)) ? d : { ...d, active: d.active.filter((a) => still.has(a.who)) };
}

/**
 * Casts a spell that `refusalIn` allows. `roll` draws a number from 0 to 1 (critical hit, then damage); without it everything is worth
 * its average, which is how the computer thinks ahead.
 */
export function castIn(d: Duel, who: number, s: SimSpell, aim: Cell, roll: Roll): { duel: Duel; event: Event } {
  const u = unitOf(d, who)!;
  const { hits, end, crit: chance } = strikeIn(d, u, s, aim);
  const crit = !!roll && chance > 0 && roll() < chance;
  const luck = roll?.() ?? 0.5;
  const cost = costIn(d, u, s);
  const on = unitAt(d, aim)?.id ?? null;
  const own = heroId(u.side);
  const inside = (b: Buff, c: Cell) => within(b.zone, u.at, aim, c);
  // The rules on who gets a bonus count the hero as 0.
  const local = (id: number) => (id === own ? 0 : id);
  const gave = [...s.buffs, ...s.gifts].flatMap((b, n) => (b.on === "target" ? foesOf(d, u.side).filter((f) => inside(b, f.at)).map((f) => f.id)
    : gets(s, b, local(who), friendsOf(d, u.side).filter((x) => inside(b, x.at)).map((x) => local(x.id))).map((id) => (id === 0 ? own : id)))
    .map((to): Held => ({ who: to, side: u.side, stat: b.stat, value: b.stat === "crit" ? Math.min(100, b.min) : b.min, turns: b.duration, wait: b.delay, spell: s.id, n, ...(b.spell ? { of: b.spell } : {}), ...(b.on === "target" && s.once ? { once: true } : {}) })));

  let next: Duel = { ...d, sides: alter(end ? placed(d, u, end) : d.sides, who, (x) => ({ ...x, spent: { ...x.spent, ap: x.spent.ap + cost }, casts: [...x.casts, { spell: s.id, turn: d.turn, on }] })) };
  let healed = 0;
  let dealt = 0;
  const hurt = hits.map((h): Hurt => {
    const r = crit ? h.hard : h.normal;
    const n = !r ? 0 : roll ? Math.min(r.max, r.min + Math.floor(luck * (r.max - r.min + 1))) : r.avg + (h.hard ? (h.hard.avg - r.avg) * chance : 0);
    healed += (n * h.steals) / 2;
    dealt += n;
    const blow = hurtIn(next, h.id, n + h.push);
    next = blow.duel;
    return { id: h.id, at: h.at, n: n + h.push, push: h.push, soak: blow.soak };
  }).filter((h) => h.n > 0);
  if (healed) next = { ...next, sides: alter(next.sides, who, (x) => ({ ...x, hp: Math.min(x.max, x.hp + Math.floor(healed)) })) };
  if (s.id === MUTATION) next = { ...next, sides: next.sides.map((t) => ({ ...t, mates: t.mates.map((m) => (m.n === who ? { ...m, changed: true as const } : m)) })) as Duel["sides"] };
  const hit = new Set(hurt.map((h) => h.id));
  next = { ...next, active: stack(next.active.filter((a) => !(a.once && hit.has(a.who))), gave, s) };
  const notes: Note[] = [];
  const then = (r: Told) => { next = r.duel; notes.push(...r.notes); };
  if (end?.sprung.length) then(blast(next, u, end.sprung, roll));
  if (s.extras.length) then(apply(next, u, s, s.extras, { from: u.at, aim, where: unitsOf(d), dealt }, roll));
  if (s.trap) next = { ...next, last: next.last + 1, traps: [...next.traps, { n: next.last + 1, spell: s.id, at: aim, kind: s.trap, side: u.side }] };
  // Cast again, a glyph takes the place of the one before.
  if (s.glyphs.length) next = { ...next, last: next.last + s.glyphs.length, grounds: [...next.grounds.filter((g) => g.side !== u.side || g.spell !== s.id), ...s.glyphs.map((g, i): Ground => ({ ...g, n: next.last + 1 + i, side: u.side, spell: s.id, at: aim }))] };

  const change = (side: Side, f: (l: Mate[]) => Mate[]) => { next = { ...next, sides: next.sides.map((t, i) => (i === side ? { ...t, mates: f(t.mates) } : t)) as Duel["sides"] }; };
  const before = new Set(unitsOf(d).map((x) => x.id));
  const { duel, gone } = bury(next);
  next = duel;
  if (s.clears) change(u.side, (l) => whole(next.sides[u.side], leave(l, l.map((a) => a.n))));
  const b = s.summon ? birthsIn(next, { ...u, at: end?.me ?? u.at }, s, aim) : null;
  let born: number[] = [];
  if (b && typeof b !== "string") {
    const t = next.sides[u.side];
    const list = whole(t, arrive(t.mates, b, { spell: s.id, turn: d.turn, bonus: bonusOf(d.active, own), summoning: s.summon!, last: next.last }));
    born = list.filter((m) => !before.has(m.n)).map((m) => m.n);
    change(u.side, () => list);
    next = { ...next, last: Math.max(next.last, ...born) };
  }
  if (s.dies) change(u.side, (l) => whole(next.sides[u.side], leave(l, [who])));
  next = tidied(next);
  return {
    duel: next,
    event: {
      who, spell: s, from: u.at, aim, el: hits.find((h) => h.el)?.el ?? null, ap: cost, crit, melee: hits.some((h) => h.melee), hurt, healed: Math.floor(healed), born, gave, dead: gone, notes, sprung: end?.sprung ?? [], laid: !!s.trap || s.glyphs.length > 0,
      moved: !!end && (!same(end.me, u.at) || unitsOf(d).some((x) => { const y = unitOf(next, x.id); return !!y && !same(x.at, y.at); })),
    },
  };
}

/** Gives its life to a summon that just arrived, or that came back in the place of another. */
function whole(t: Team, list: Ally[]): Mate[] {
  return list.map((a) => {
    const m = a as Mate;
    if (m.max !== undefined) return m;
    const max = Math.max(1, worth(t, a).life);
    return { ...m, hp: max, max, casts: m.casts ?? [] };
  });
}

/** Walks to a cell, or null when it is out of reach. A trap on the way ends the walk there. `ap`, `held`: AP and MP lost to the enemies it leaves; `to`: where it stopped. */
export function walkIn(d: Duel, who: number, to: Cell, roll: Roll = null): Told & { mp: number; ap: number; held: number; to: Cell; sprung: Sprung[]; dead: number[] } | null {
  const u = unitOf(d, who);
  if (!u || same(u.at, to)) return null;
  const roads = roadsOf(d, who);
  let stop = roads.get(key(to));
  if (!stop) return null;
  for (let s: typeof stop | undefined = stop; s && s.from !== null; s = roads.get(s.from)) if (d.traps.some((t) => covers(t, s!.c))) stop = s;
  const { c, n, ap, cells } = stop;
  const end = stepTo("me", c, seenFrom(d, u));
  const walked: Duel = { ...d, sides: alter(placed(d, u, end), who, (x) => ({ ...x, spent: { ap: x.spent.ap + ap, mp: x.spent.mp + n } })) };
  const burst = end.sprung.length ? blast(walked, u, end.sprung, roll) : { duel: walked, notes: [] };
  const soaked = d.grounds.length ? drain(burst.duel, who, roll, u.at) : { duel: burst.duel, notes: [] };
  const { duel, gone } = bury(soaked.duel);
  return { duel, notes: [...burst.notes, ...soaked.notes], mp: n, ap, held: n - cells, to: c, sprung: end.sprung, dead: gone };
}

/**
 * The other player's turn. In order: what works at the end of a turn, then the AP and MP come back; what works at the start of the next one; then what the player
 * who starts had cast wears off by a turn, and its summons follow the clock.
 */
export function passTurn(d: Duel, roll: Roll = null): Told {
  const notes: Note[] = [];
  const last = tick(d, d.playing, "end", roll);
  notes.push(...last.notes);
  let next = bury(last.duel).duel;
  if (next.over !== null) return { duel: next, notes };
  next = { ...next, sides: next.sides.map((t, i) => (i === d.playing ? { ...t, spent: { ap: 0, mp: 0 }, mates: t.mates.map((m) => ({ ...m, spent: { ap: 0, mp: 0 } })) } : t)) as Duel["sides"] };
  const playing = otherSide(d.playing);
  const first = tick(next, playing, "start", roll);
  notes.push(...first.notes);
  next = bury(first.duel).duel;
  const turn = d.turn + (playing === d.first ? 1 : 0);
  if (next.over !== null) return { duel: { ...next, turn, playing }, notes };
  const active = [...next.active.filter((a) => a.side !== playing), ...(nextTurn(next.active.filter((a) => a.side === playing)) as Held[])];
  const grounds = next.grounds.flatMap((g) => (g.side !== playing || g.turns < 0 ? [g] : g.turns > 1 ? [{ ...g, turns: g.turns - 1 }] : []));
  const t = next.sides[playing];
  // While such a bonus lasts, the summons of the player leave at each turn.
  const clears = active.some((a) => a.who === heroId(playing) && t.hero.spells.find((s) => s.id === a.spell)?.clears);
  const stay = clears ? leave(t.mates, t.mates.map((a) => a.n)) : t.mates;
  const { allies, gone } = nextRound(stay, turn);
  const changed = new Set(gone.filter((g) => g.into).map((g) => g.ally.n));
  const mates = whole(t, allies).map((m) => {
    if (!changed.has(m.n)) return m;
    const max = Math.max(1, worth(t, m).life);
    return { ...m, max, hp: Math.max(1, Math.round((m.hp / m.max) * max)) };
  });
  const sides = next.sides.map((x, i) => (i === playing ? { ...x, spent: { ap: 0, mp: 0 }, mates } : x)) as Duel["sides"];
  next = tidied({ ...next, sides, turn, playing, active, grounds });
  for (const x of friendsOf(next, playing)) { const r = drain(next, x.id, roll); next = r.duel; notes.push(...r.notes); }
  return { duel: next, notes };
}
export const endTurn = (d: Duel) => passTurn(d).duel;
/** The cell a spell goes off on: always the caster's for one cast on oneself, unless a friend it can reach is chosen. */
export const aimIn = (d: Duel, u: Unit, s: SimSpell, c: Cell): Cell => {
  if (!homeOnly(s)) return c;
  const there = unitAt(d, c);
  return s.range.max > 0 && there && there.id !== u.id && there.side === u.side && reachIn(d, u, s, c) === "ok" ? c : u.at;
};
