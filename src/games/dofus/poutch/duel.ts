import type { Buff, Hit } from "../spell-damage";
import { bonusOf, boosted, nextTurn, total, type Active } from "./bonus";
import { stack } from "./chain";
import { elementOf, pushHit, spellHit, type Attacker, type Element, type Target } from "./damage";
import { dist, inZone, key, reach, same, TRAINING, walk, type Cell, type Field, type Reach } from "./grid";
import { play, stepTo, type Moved, type Places } from "./moves";
import type { Sheet } from "./sheet";
import { creatureSpellsOf, forSelf, gets, isUsable, limitOf, type Limit, type SimSpell } from "./spells";
import { arrive, leave, nextRound, plan, slotsUsed, standing, worthOf, type Ally, type Refused, type Summoner } from "./summons";

/**
 * A fight between two players, each with its summons. Pure: every function gives a new fight and leaves the old one alone, so that the
 * computer can try things out. Same formulas as the Poutch, and just as provisional.
 *
 * Not played, and said on the screen: traps, glyphs, heals other than stolen life, shields, AP and MP taken away, tackling, carrying,
 * and damage to one's own side.
 */
export type Side = 0 | 1;
/** Who a player is: its class, what its gear is worth, and its spells (weapon included). */
export type Hero = { cls: string; sheet: Sheet; spells: SimSpell[] };
type Done = { spell: number; turn: number; /** Who stood on the aimed cell. */ on: number | null };
type Alive = { at: Cell; before: Cell | null; hp: number; max: number; spent: { ap: number; mp: number }; casts: Done[] };
/** A summon in a duel: it has life, and its own casts. */
export type Mate = Ally & Alive;
export type Team = Alive & { hero: Hero; mates: Mate[] };
/** A bonus, and whose turns it lasts. */
export type Held = Active & { side: Side };
export type Duel = {
  field: Field; walls: ReadonlySet<string>; sides: [Team, Team]; active: Held[];
  /** The round, and who plays in it. The round ends when both have played. */
  turn: number; playing: Side; first: Side;
  /** The last number given to a summon. */
  last: number;
  /** The side that won. */
  over: Side | null;
};
/** Anyone on the board, as it is now, bonuses included. Heroes are 0 and -1, summons count from 1. */
export type Unit = { id: number; side: Side; hero: boolean; at: Cell; before: Cell | null; hp: number; max: number; ap: number; mp: number; range: number; crit: number; atk: Attacker; res: Target; spells: SimSpell[]; casts: Done[]; mate: Mate | null };
export type Hurt = { id: number; at: Cell; n: number; /** The share of it due to a push against an obstacle. */ push: number };
/** What a cast did, to show it. */
export type Event = { who: number; spell: SimSpell; from: Cell; aim: Cell; el: Element | null; ap: number; crit: boolean; melee: boolean; hurt: Hurt[]; healed: number; born: number[]; gave: Held[]; dead: number[]; moved: boolean };
export type Why = Exclude<Reach, "ok"> | Limit | Refused | "nosim" | "state" | "noally" | "variant";

export const heroId = (s: Side) => (s ? -1 : 0);
export const otherSide = (s: Side): Side => (s ? 0 : 1);
const CARRY = new Set(["carry", "throw"]);
/** Spells that work in a duel. */
export const usable = (s: SimSpell) => isUsable(s) && !s.trap && !s.moves.some((m) => CARRY.has(m.kind));
/** The Lapino spell that changes what it can cast. */
const MUTATION = 25787;

export function newDuel({ heroes, cells, walls, field = TRAINING, first }: { heroes: [Hero, Hero]; cells: [Cell, Cell]; walls: ReadonlySet<string>; field?: Field; /** The one with the most initiative unless said. */ first?: Side }): Duel {
  const team = (i: Side): Team => ({ hero: heroes[i], at: cells[i], before: null, hp: heroes[i].sheet.life, max: heroes[i].sheet.life, spent: { ap: 0, mp: 0 }, casts: [], mates: [] });
  const starts = first ?? (heroes[1].sheet.init > heroes[0].sheet.init ? 1 : 0);
  return { field, walls, sides: [team(0), team(1)], active: [], turn: 1, playing: starts, first: starts, last: 0, over: null };
}

const summonerOf = (s: Sheet, bonus: Active[]): Summoner => ({ atk: boosted(s.atk, bonus), life: s.life, mp: s.mp + total(bonus, "mp"), crit: s.crit + total(bonus, "crit"), range: s.range + total(bonus, "range") });
const worth = (t: Team, a: Ally) => worthOf(a.creature, summonerOf(t.hero.sheet, a.bonus));

const seenUnits = new WeakMap<Duel, Unit[]>();
/** Everybody still standing. */
export function unitsOf(d: Duel): Unit[] {
  const known = seenUnits.get(d);
  if (known) return known;
  const list = ([0, 1] as const).flatMap((side): Unit[] => {
    const t = d.sides[side];
    const of = (id: number, own: Pick<Sheet, "atk" | "ap" | "mp" | "range" | "crit">, x: Alive, mate: Mate | null): Unit => {
      const bonus = bonusOf(d.active, id);
      const r = t.hero.sheet.res;
      return {
        id, side, hero: !mate, at: x.at, before: x.before, hp: x.hp, max: x.max, ap: own.ap + total(bonus, "ap") - x.spent.ap, mp: own.mp + total(bonus, "mp") - x.spent.mp,
        range: own.range + total(bonus, "range"), crit: own.crit + total(bonus, "crit"), atk: boosted(own.atk, bonus), casts: x.casts, mate,
        // The data does not give the resistances of the creatures.
        res: { ...(mate ? NO_RES : { resistPct: r.pct, resistFlat: r.flat, resistPush: r.push }), taken: total(bonus, "taken") },
        spells: mate ? creatureSpellsOf(mate.creature.spells) : t.hero.spells,
      };
    };
    return [...(t.hp > 0 ? [of(heroId(side), t.hero.sheet, t, null)] : []), ...t.mates.map((m) => of(m.n, worth(t, m), m, m))];
  });
  seenUnits.set(d, list);
  return list;
}
const ZERO = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
const NO_RES: Target = { resistPct: ZERO, resistFlat: ZERO, resistPush: 0 };
export const unitOf = (d: Duel, id: number) => unitsOf(d).find((u) => u.id === id);
export const foesOf = (d: Duel, side: Side) => unitsOf(d).filter((u) => u.side !== side);
export const friendsOf = (d: Duel, side: Side) => unitsOf(d).filter((u) => u.side === side);
export const unitAt = (d: Duel, c: Cell) => unitsOf(d).find((u) => same(u.at, c));
export const spellIn = (d: Duel, who: number, id: number) => unitOf(d, who)?.spells.find((s) => s.id === id);

/** The board as one of the fighters sees it. The hero across is the "dummy" of the movements, even when it is not the one aimed at. */
function seenFrom(d: Duel, u: Unit): Places {
  const across = d.sides[otherSide(u.side)];
  return {
    me: u.at, meBefore: u.before, dummy: across.at, dummyBefore: across.before, carried: false, walls: d.walls, field: d.field,
    allies: unitsOf(d).filter((x) => x.id !== u.id && x.id !== heroId(otherSide(u.side))).map((x) => ({ n: x.id, at: x.at, before: x.before, ...(x.side !== u.side ? { foe: true as const } : {}) })),
  };
}
/** Puts everybody where the movements left them. */
function placed(d: Duel, u: Unit, m: Moved): Duel["sides"] {
  const spots = new Map<number, { at: Cell; before: Cell | null }>([[u.id, { at: m.me, before: m.meBefore }], [heroId(otherSide(u.side)), { at: m.dummy, before: m.dummyBefore }], ...m.allies.map((a) => [a.n, { at: a.at, before: a.before }] as const)]);
  return d.sides.map((t, i) => ({ ...t, ...spots.get(heroId(i as Side)), mates: t.mates.map((x) => ({ ...x, ...spots.get(x.n) })) })) as Duel["sides"];
}
/** Applies a change to one of the fighters. */
const alter = (sides: Duel["sides"], id: number, f: <T extends Alive>(x: T) => T): Duel["sides"] =>
  sides.map((t, i) => (id === heroId(i as Side) ? f(t) : { ...t, mates: t.mates.map((m) => (m.n === id ? f(m) : m)) })) as Duel["sides"];

export const roomOf = (d: Duel, side: Side) => d.sides[side].hero.sheet.summons + total(bonusOf(d.active, heroId(side)), "summons") - slotsUsed(d.sides[side].mates);
export const costIn = (d: Duel, u: Unit, s: SimSpell) => s.ap + (s.summon?.dearer ? d.sides[u.side].mates.filter((a) => a.creature.id === s.summon!.rows[0].id).length : 0);
export const maxRange = (d: Duel, u: Unit, s: SimSpell) => Math.max(s.range.min, s.range.max + (s.rangeBoost ? u.range : 0) + total(bonusOf(d.active, u.id), "reach", s.id));
const crowds = new WeakMap<Duel, Map<number, ReadonlySet<string>>>();
/** Cells nobody walks through: blocks and fighters, all but this one. */
function crowd(d: Duel, but: number): ReadonlySet<string> {
  let known = crowds.get(d);
  if (!known) crowds.set(d, (known = new Map()));
  let set = known.get(but);
  if (!set) known.set(but, (set = new Set([...d.walls, ...unitsOf(d).filter((x) => x.id !== but).map((x) => key(x.at))])));
  return set;
}
export const blockedFor = crowd;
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
  if (s.status === "gift" && !friendsOf(d, u.side).some((b) => b.id !== who && s.gifts.some((g) => within(g.zone, u.at, c, b.at)))) return "noally";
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
    const kept = 1 - (by.melee ? (guard?.melee ?? 0) : (guard?.ranged ?? 0)) / 100;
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

/**
 * Casts a spell that `refusalIn` allows. `roll` draws a number from 0 to 1 (critical hit, then damage); without it everything is worth
 * its average, which is how the computer thinks ahead.
 */
export function castIn(d: Duel, who: number, s: SimSpell, aim: Cell, roll: (() => number) | null): { duel: Duel; event: Event } {
  const u = unitOf(d, who)!;
  const { hits, end, crit: chance } = strikeIn(d, u, s, aim);
  const crit = !!roll && chance > 0 && roll() < chance;
  const luck = roll?.() ?? 0.5;
  let healed = 0;
  const hurt = hits.map((h): Hurt => {
    const r = crit ? h.hard : h.normal;
    const n = !r ? 0 : roll ? Math.min(r.max, r.min + Math.floor(luck * (r.max - r.min + 1))) : r.avg + (h.hard ? (h.hard.avg - r.avg) * chance : 0);
    healed += (n * h.steals) / 2;
    return { id: h.id, at: h.at, n: n + h.push, push: h.push };
  }).filter((h) => h.n > 0);
  const cost = costIn(d, u, s);
  const on = unitAt(d, aim)?.id ?? null;
  const own = heroId(u.side);
  const inside = (b: Buff, c: Cell) => within(b.zone, u.at, aim, c);
  // The rules on who gets a bonus count the hero as 0.
  const local = (id: number) => (id === own ? 0 : id);
  const gave = [...s.buffs, ...s.gifts].flatMap((b, n) => (b.on === "target" ? foesOf(d, u.side).filter((f) => inside(b, f.at)).map((f) => f.id)
    : gets(s, b, local(who), friendsOf(d, u.side).filter((x) => inside(b, x.at)).map((x) => local(x.id))).map((id) => (id === 0 ? own : id)))
    .map((to): Held => ({ who: to, side: u.side, stat: b.stat, value: b.stat === "crit" ? Math.min(100, b.min) : b.min, turns: b.duration, wait: b.delay, spell: s.id, n, ...(b.spell ? { of: b.spell } : {}), ...(b.on === "target" && s.once ? { once: true } : {}) })));

  let sides = end ? placed(d, u, end) : d.sides;
  sides = alter(sides, who, (x) => ({ ...x, spent: { ...x.spent, ap: x.spent.ap + cost }, casts: [...x.casts, { spell: s.id, turn: d.turn, on }] }));
  if (healed) sides = alter(sides, who, (x) => ({ ...x, hp: Math.min(x.max, x.hp + Math.floor(healed)) }));
  for (const h of hurt) sides = alter(sides, h.id, (x) => ({ ...x, hp: x.hp - h.n }));
  if (s.id === MUTATION) sides = sides.map((t) => ({ ...t, mates: t.mates.map((m) => (m.n === who ? { ...m, changed: true as const } : m)) })) as Duel["sides"];
  const hit = new Set(hurt.map((h) => h.id));
  let next: Duel = { ...d, sides, active: stack(d.active.filter((a) => !(a.once && hit.has(a.who))), gave, s) as Held[] };

  const change = (side: Side, f: (l: Mate[]) => Mate[]) => { next = { ...next, sides: next.sides.map((t, i) => (i === side ? { ...t, mates: f(t.mates) } : t)) as Duel["sides"] }; };
  const before = new Set(unitsOf(d).map((x) => x.id));
  const fallen = next.sides.flatMap((t) => t.mates.filter((m) => m.hp <= 0).map((m) => m.n));
  if (fallen.length) for (const side of [0, 1] as const) change(side, (l) => whole(next.sides[side], leave(l, fallen)));
  if (s.clears) change(u.side, (l) => whole(next.sides[u.side], leave(l, l.map((a) => a.n))));
  const b = s.summon ? birthsIn(next, { ...u, at: end?.me ?? u.at }, s, aim) : null;
  let born: number[] = [];
  if (b && typeof b !== "string") {
    const t = next.sides[u.side];
    const list = whole(t, arrive(t.mates, b, { spell: s.id, turn: d.turn, bonus: bonusOf(d.active, own), summoning: s.summon!, last: d.last }));
    born = list.filter((m) => !before.has(m.n)).map((m) => m.n);
    change(u.side, () => list);
    next = { ...next, last: Math.max(d.last, ...born) };
  }
  if (s.dies) change(u.side, (l) => whole(next.sides[u.side], leave(l, [who])));
  const down = next.sides.findIndex((t) => t.hp <= 0);
  const still = new Set([0, -1, ...next.sides.flatMap((t) => t.mates.map((m) => m.n))]);
  next = { ...next, active: next.active.filter((a) => still.has(a.who)), over: down < 0 ? null : down ? 0 : 1 };
  return {
    duel: next,
    event: { who, spell: s, from: u.at, aim, el: hits.find((h) => h.el)?.el ?? null, ap: cost, crit, melee: hits.some((h) => h.melee), hurt, healed: Math.floor(healed), born, gave, dead: [...fallen, ...(down < 0 ? [] : [heroId(down as Side)])], moved: !!end && (!same(end.me, u.at) || unitsOf(d).some((x) => { const y = unitOf(next, x.id); return !!y && !same(x.at, y.at); })) },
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

/** Walks to a cell, or null when it is out of reach. */
export function walkIn(d: Duel, who: number, to: Cell): { duel: Duel; mp: number } | null {
  const u = unitOf(d, who);
  if (!u || same(u.at, to)) return null;
  const mp = walk(u.at, to, crowd(d, who), Math.max(0, u.mp), d.field);
  if (mp === null) return null;
  const sides = alter(placed(d, u, stepTo("me", to, seenFrom(d, u))), who, (x) => ({ ...x, spent: { ...x.spent, mp: x.spent.mp + mp } }));
  return { duel: { ...d, sides }, mp };
}

/** The other player's turn: what lasted for the turns of the one who just played wears off, and the summons of the next one follow the clock. */
export function endTurn(d: Duel): Duel {
  const playing = otherSide(d.playing);
  const turn = d.turn + (playing === d.first ? 1 : 0);
  const active = [...d.active.filter((a) => a.side !== d.playing), ...(nextTurn(d.active.filter((a) => a.side === d.playing)) as Held[])];
  const t = d.sides[playing];
  // While such a bonus lasts, the summons of the player leave at each turn.
  const clears = active.some((a) => a.who === heroId(playing) && t.hero.spells.find((s) => s.id === a.spell)?.clears);
  const kept = clears ? leave(t.mates, t.mates.map((a) => a.n)) : t.mates;
  const { allies, gone } = nextRound(kept, turn);
  const changed = new Set(gone.filter((g) => g.into).map((g) => g.ally.n));
  const mates = whole(t, allies).map((m) => {
    if (!changed.has(m.n)) return m;
    const max = Math.max(1, worth(t, m).life);
    return { ...m, max, hp: Math.max(1, Math.round((m.hp / m.max) * max)) };
  });
  const sides = d.sides.map((x, i) => (i === playing ? { ...x, spent: { ap: 0, mp: 0 }, mates } : x)) as Duel["sides"];
  const still = new Set([0, -1, ...sides.flatMap((x) => x.mates.map((m) => m.n))]);
  return { ...d, sides, turn, playing, active: active.filter((a) => still.has(a.who)) };
}
/** The cell a spell goes off on: always the caster's for one cast on oneself, unless a friend it can reach is chosen. */
export const aimIn = (d: Duel, u: Unit, s: SimSpell, c: Cell): Cell => {
  if (!forSelf(s)) return c;
  const there = unitAt(d, c);
  return s.range.max > 0 && there && there.id !== u.id && there.side === u.side && reachIn(d, u, s, c) === "ok" ? c : u.at;
};
