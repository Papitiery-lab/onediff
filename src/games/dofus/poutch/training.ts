import { SACRIER } from "./blood";
import { nextTurn, type Active } from "./bonus";
import type { Best } from "./chain";
import type { PerElement, Range3 } from "./damage";
import { castIn, crashOn, heroId, homeOnly, limitIn, newDuel, passTurn, putIn, stepTurn, refusalIn, roadsOf, strikeIn, unitOf, unitsOf, usable, walkIn, worth, type Duel, type Event, type Ground, type Held, type Mate, type Note } from "./duel";
import { lanceIn } from "./duel-lance";
import { dawnIn, duskIn, walkedIn } from "./duel-worn";
import { dist, inZone, key, same, type Cell, type Field } from "./grid";
import type { Laid, Moved } from "./moves";
import { NO_AID, type Sheet } from "./sheet";
import type { Cast, SimSpell } from "./spells";
import type { Ally } from "./summons";

/**
 * The training dummy, played with the rules of the fight: the dummy is a player across who does nothing and never falls. It gives the training all that the fight knows
 * beside plain damage: the Lance, shields, heals, poisons, glyphs, states, AP and MP taken away.
 */
export const DUMMY = heroId(1);
/** `who` of a bonus: as in a fight, -1 for the dummy. But "more damage taken" by the dummy is under who gave it, as the training always had it. */
export type Training = {
  cls: string; sheet: Sheet; spells: SimSpell[]; field: Field; walls: ReadonlySet<string>;
  me: Cell; dummy: Cell; trail: { meBefore: Cell | null; dummyBefore: Cell | null; carried: boolean };
  turn: number; spent: { ap: number; mp: number }; active: Active[]; traps: Laid[]; allies: Ally[];
  /** `n`: its line in the log. `by`: who cast it. */
  casts: (Cast & { n: number; by: number })[];
  res: { pct: PerElement; flat: PerElement; push: number; crit?: number; melee?: number; ranged?: number };
  grounds: Ground[]; later: NonNullable<Duel["later"]>;
  /** What the player has left, for a Sacrieur, who gives up life and is worth more without it. Whole unless said. */
  life?: Life;
  /** What else the rules of the fight keep from one play to the next. Left out at the start of a fight: `active` then gets what the class starts with. */
  rest?: Rest;
  /** The items worn that do something during a fight. */
  worn?: number[];
  /** The summon whose turn it is, none while the player itself plays. */
  acting?: number;
};
/** `last`: the last number given. `on`: who carries the player, and the dummy. */
export type Rest = Pick<Duel, "portals" | "bells" | "seared" | "began" | "last" | "deeds" | "owed"> & { on: (number | undefined)[] };
export type Life = { hp: number; max: number };
/** A player brought down to this share of its life by blows: a tenth of what they took does not come back. */
export function lifeAt(full: number, pct: number): Life {
  const lost = (full * (1 - pct / 100)) / (1 - pct / 1000);
  return { hp: Math.max(1, Math.round(full - lost)), max: Math.round(full - lost / 10) };
}
/** Damage taken by the dummy outside of a cast: a poison, a mark, the end of an Éclipse. */
export type Struck = { spell: number; n: number; by: Note["by"]; /** It came at the start of the next turn. */ next?: true };
/** What is left of the training once something was played. */
export type After = Pick<Training, "me" | "dummy" | "trail" | "turn" | "spent" | "active" | "traps" | "allies" | "grounds" | "later" | "life" | "rest">;

/** A life the dummy never loses. The player is half hurt, so that the heals show. */
const ENDLESS = 1e9;
const onDummy = (a: Active) => a.stat === "taken" && a.value > 0 && a.who >= 0;

export function duelOf(t: Training): Duel {
  const { res } = t;
  const still: Sheet = { ap: 12, mp: 6, range: 0, crit: 0, summons: 0, life: ENDLESS, init: 0, atk: { ...t.sheet.atk, chars: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 } }, aid: NO_AID, res: { pct: res.pct, flat: res.flat, push: res.push, crit: res.crit ?? 0, melee: res.melee ?? 0, ranged: res.ranged ?? 0 } };
  const d = newDuel({ heroes: [{ cls: t.cls, sheet: t.sheet, spells: t.spells, ...(t.worn ? { worn: t.worn } : {}), ...(t.cls === SACRIER ? {} : { safe: true as const }) }, { cls: "", sheet: still, spells: [] }], cells: [t.me, t.dummy], walls: t.walls, field: t.field, first: 0 });
  const castsOf = (n: number) => t.casts.filter((c) => c.by === n).map((c) => ({ spell: c.spell, turn: c.turn, on: c.onTarget ? DUMMY : null }));
  const [me, dummy] = d.players;
  const mates = t.allies.map((a): Mate => {
    const own = a as Partial<Mate> & Ally;
    const max = own.max ?? Math.max(1, worth(me, a).life);
    return { ...a, hp: own.hp ?? max, max, casts: castsOf(a.n) };
  });
  const { on = [], last = 0, ...rest } = t.rest ?? { last: 0 };
  const carried = (n: number) => (on[n] === undefined ? {} : { on: on[n] });
  return {
    ...d, ...(t.rest ? { bells: undefined, deeds: undefined } : {}), ...rest, owed: t.rest?.owed ?? {}, ...(t.acting ? { acting: t.acting } : {}), turn: t.turn, last: Math.max(last, ...t.allies.map((a) => a.n), ...t.traps.map((l) => l.n), ...t.grounds.map((g) => g.n)),
    players: [{ ...me, before: t.trail.meBefore, ...(t.cls === SACRIER ? (t.life ?? { hp: me.max }) : { hp: Math.ceil(me.max / 2) }), spent: t.spent, casts: castsOf(0), mates, ...carried(0) }, { ...dummy, before: t.trail.dummyBefore, ...carried(1) }],
    active: [...(t.rest ? [] : d.active), ...t.active.map((a): Held => ({ ...a, seat: (a as Partial<Held>).seat ?? 0, ...(onDummy(a) ? { who: DUMMY } : {}) }))], traps: t.traps.map((l) => ({ ...l, seat: 0 })), grounds: t.grounds, later: t.later,
  };
}
function trainingOf(d: Duel): After {
  const [me, dummy] = d.players;
  return {
    me: me.at, dummy: dummy.at, trail: { meBefore: me.before, dummyBefore: dummy.before, carried: false }, turn: d.turn, spent: me.spent, allies: me.mates, traps: d.traps, grounds: d.grounds, later: d.later ?? [], ...(me.hero.cls === SACRIER ? { life: { hp: me.hp, max: me.max } } : {}),
    rest: { last: d.last, on: [me.on, dummy.on], ...(d.portals ? { portals: d.portals } : {}), ...(d.bells ? { bells: d.bells } : {}), ...(d.seared ? { seared: d.seared } : {}), ...(d.began ? { began: d.began } : {}), ...(d.deeds ? { deeds: d.deeds } : {}), ...(d.owed ? { owed: d.owed } : {}) },
    // The player never takes damage here: "more damage taken" of theirs would be read as the dummy's.
    active: d.active.filter((a) => !(a.who === 0 && a.stat === "taken" && a.value > 0)).map((a) => (a.who === DUMMY && a.stat === "taken" && a.value > 0 ? { ...a, who: 0 } : a)),
  };
}
/** What a class starts the fight with: its passives, the Bellaura of a Bellaphone, its counters. */
export const openingOf = (t: Training): { active: Active[]; rest: Rest } => { const { active, rest } = trainingOf(duelOf({ ...t, active: [], rest: undefined })); return { active, rest: rest! }; };
const struckBy = (notes: Note[]): Struck[] => notes.filter((n) => n.id === DUMMY && n.kind === "hurt" && n.n >= 1).map((n) => ({ spell: n.spell, n: Math.round(n.n), by: n.by }));

/** Casts that now count as older, whose spell comes back sooner. */
type Sooner = { n: number; turn: number }[];
const soonerOf = (t: Training, d: Duel): Sooner => {
  const own = t.casts.filter((c) => c.by === 0);
  return d.players[0].casts.flatMap((c, i) => (own[i] && own[i].turn !== c.turn ? [{ n: own[i].n, turn: c.turn }] : []));
};

export type Outcome = {
  after: After; event: Event; sooner: Sooner; /** The damage of the spell itself on the dummy, critical apart. */ range: Range3 | null; crit: Range3 | null; push: number; crash: number; melee: boolean;
  /** Its lines that reach the dummy, and how far it stands from the centre: to play the same hit with another build. */ away: number;
  struck: Struck[]; /** The bonuses and states it put on anyone. */ gave: Active[]; /** Where everybody ends up, as the movements tell it. */ end: Moved; /** Where the caster ends up. */ self: Cell; put: Cell[];
};
/** Plays a cast that `refusalIn` allows, everything at its average. */
export function castOn(t: Training, who: number, s: SimSpell, aim: Cell): Outcome {
  const d = duelOf(t);
  const u = unitOf(d, who)!;
  const { hits, end } = strikeIn(d, u, s, aim);
  const { duel, event } = castIn(d, who, s, aim, null);
  const h = hits.find((x) => x.id === DUMMY);
  const after = trainingOf(duel);
  const landed = unitOf(duel, who)?.at ?? u.at;
  return {
    gave: event.gave, after, event, sooner: soonerOf(t, duel), range: h?.normal ?? null, crit: h?.hard ?? null, push: h?.push ?? 0, crash: crashOn(end, DUMMY, DUMMY), melee: h?.melee ?? dist(landed, t.dummy) <= 1, away: h?.away ?? 0,
    struck: struckBy(event.notes), self: landed, put: event.born.map((n) => unitOf(duel, n)!.at),
    end: { ...after.trail, me: after.me, dummy: after.dummy, walls: t.walls, field: t.field, traps: after.traps, allies: after.allies.map((a) => ({ n: a.n, at: a.at, before: a.before })), sprung: [], crash: 0, went: 0, crashes: [] },
  };
}

/** The end of a turn: the next summon plays, or the dummy lets its own go by and the player is back. `acting`: the summon whose turn comes. */
export function roundOn(t: Training): { after: After; struck: Struck[]; notes: Note[]; sooner: Sooner; acting?: number } {
  const d = duelOf(t);
  const theirs = stepTurn(d);
  if (theirs.duel.acting !== undefined) return { after: trainingOf(theirs.duel), struck: struckBy(theirs.notes), notes: theirs.notes, sooner: soonerOf(t, theirs.duel), acting: theirs.duel.acting };
  const mine = passTurn(theirs.duel);
  const notes = [...theirs.notes, ...mine.notes];
  return { after: trainingOf(mine.duel), struck: [...struckBy(theirs.notes), ...struckBy(mine.notes).map((x) => ({ ...x, next: true as const }))], notes, sooner: soonerOf(t, mine.duel) };
}
/** Steps to a cell with the rules of the fight, for what follows its master. */
export function walkOn(t: Training, who: number, to: Cell): { after: After; struck: Struck[]; notes: Note[]; mp: number } | null {
  const r = walkIn(duelOf(t), who, to);
  return r && { after: trainingOf(r.duel), struck: struckBy(r.notes), notes: r.notes, mp: r.mp };
}

/** Somebody put on a cell by hand, traps and auras included. */
export function putOn(t: Training, who: number, to: Cell): { after: After; struck: Struck[]; notes: Note[] } {
  const r = putIn(duelOf(t), who, to);
  return { after: trainingOf(r.duel), struck: struckBy(r.notes), notes: r.notes };
}

/** Something played before: a cast, as things stood then, or a walk. */
export type Played = { turn: number } & ({ was: Training; by: number; spell: SimSpell; aim: Cell } | { mp: number });
/** The same casts by someone with another gear, whose own items work all along: what each deals, in the same order, null for a walk. */
export function replayOn(plays: Played[], sheet: Sheet, worn: number[]): (Outcome | null)[] {
  const first = plays.find((p) => "was" in p);
  if (!first || !("was" in first)) return plays.map(() => null);
  let turn = 1;
  // Only what the items gave goes from one cast to the next: the rest is as it was.
  let d = dawnIn({ ...duelOf({ ...first.was, sheet, worn, turn, active: [], rest: { last: 0, on: [] } }), turn }, 0, null).duel;
  const mine = () => d.active.filter((a) => a.spell < 0);
  return plays.map((p) => {
    for (; turn < p.turn; turn++) d = dawnIn({ ...endOf(duskIn(d, 0, null).duel), turn: turn + 1 }, 0, null).duel;
    if (!("was" in p)) { d = walkedIn(d, 0, p.mp, null).duel; return null; }
    const was: Training = { ...p.was, sheet, worn, active: [...p.was.active.filter((a) => a.spell >= 0), ...mine().map((a) => (a.who === DUMMY && a.stat === "taken" ? { ...a, who: 0 } : a))], rest: { ...p.was.rest!, deeds: d.deeds } };
    const o = castOn(was, p.by, p.spell, p.aim);
    d = duelOf({ ...was, ...o.after });
    return o;
  });
}
/** What wears off when the turn of the player comes back. */
const endOf = (d: Duel): Duel => ({ ...d, active: nextTurn(d.active) as Held[] });

/** What a turn worked out without the items comes to with the rules of the fight. */
export function playedOut(t: Training, b: Best): Best {
  let d = duelOf(t);
  if (b.mp) { const w = walkIn(d, 0, b.from); if (w) d = w.duel; }
  const steps = b.steps.map((s) => {
    const aim = "aim" in s && s.aim ? (s.aim as Cell) : homeOnly(s.spell) ? d.players[0].at : d.players[1].at;
    if (refusalIn(d, 0, s.spell, aim) !== null) return s;
    const { duel, event } = castIn(d, 0, s.spell, aim, null);
    d = duel;
    return { ...s, damage: dealt(event) };
  });
  return { ...b, steps, damage: Math.round(steps.reduce((n, s) => n + s.damage, 0)) };
}

type Node = { d: Duel; damage: number; steps: Best["steps"]; seen: string };
const WIDTH = 16;
/** Damage a cast deals to the dummy, on average. */
const dealt = (e: Event) => e.hurt.reduce((n, h) => n + (h.id === DUMMY ? h.n : 0), 0) + e.notes.reduce((n, x) => n + (x.id === DUMMY && x.kind === "hurt" ? x.n : 0), 0);

/** The most damage for the turn with a Lance, which spells lay, start from and call back, or with the life of a Sacrieur, which they spend: many orders are tried, for `ms` at most. A very good turn, not a proven best one. */
export function bestIn(t: Training, walks: boolean, ms: number): Best {
  const start = duelOf(t);
  const stop = performance.now() + ms;
  const level = t.sheet.atk.level ?? 200;
  const pool = t.spells.filter((s) => usable(s) && s.level <= level && (s.script || !s.trap) && !s.moves.some((m) => m.kind === "carry" || m.kind === "throw") && (s.script || s.lance || s.hits.length || s.buffs.length || s.extras.some((e) => e.kind === "lose" || e.kind === "life")));
  const aims = (d: Duel, s: SimSpell): Cell[] => {
    const me = d.players[0].at;
    const dummy = d.players[1].at;
    const lance = lanceIn(d, 0)?.at;
    // On a free cell, the closest ones from which the dummy is struck; to lay the Lance, those around it.
    const near = s.freeCell || s.lance?.use === "fetch" ? d.field.cells.filter((c) => dist(c, dummy) <= 3 && !same(c, dummy) && (!s.hits.length || s.hits.some((h) => inZone(h.shape, h.p1, h.p2, me, c, dummy)))).sort((a, b) => dist(a, dummy) - dist(b, dummy)).slice(0, 10) : [];
    return [...new Map([dummy, me, ...(lance ? [lance] : []), ...near].map((c) => [key(c), c])).values()];
  };
  const casts = (n: Node): Node[] => pool.flatMap((s) => {
    const u = unitOf(n.d, 0)!;
    if (performance.now() > stop || limitIn(n.d, u, s)) return [];
    return aims(n.d, s).flatMap((aim): Node[] => {
      if (refusalIn(n.d, 0, s, aim) !== null) return [];
      const { duel, event } = castIn(n.d, 0, s, aim, null);
      const damage = dealt(event);
      if (!damage && !event.gave.length && !event.born.length && !event.moved && !event.notes.length) return [];
      const seen = `${key(duel.players[0].at)}|${key(duel.players[1].at)}|${unitsOf(duel).filter((x) => x.mate).map((x) => key(x.at)).join()}|${duel.players[0].casts.map((c) => c.spell).sort().join()}`;
      return [{ d: duel, damage: n.damage + damage, steps: [...n.steps, { spell: s, aim, damage }], seen }];
    });
  });
  const roads = walks ? [...roadsOf(start, 0).values()].filter((r) => r.cells > 0) : [];
  const spots = roads.sort((a, b) => dist(a.c, t.dummy) - dist(b.c, t.dummy) || a.n - b.n).filter((r, i) => i < 5 || i % Math.ceil(roads.length / 7) === 0);
  const from = [{ d: start, at: t.me, mp: 0 }, ...spots.flatMap((r) => { const w = walkIn(start, 0, r.c); return w ? [{ d: w.duel, at: w.to, mp: w.mp }] : []; })];
  let top: { n: Node; at: Cell; mp: number } | null = null;
  // Every start gets its first cast, then the most promising share the time.
  type Path = Node & { at: Cell; mp: number };
  let beam: Path[] = from.map((f) => ({ d: f.d, damage: 0, steps: [], seen: key(f.at), at: f.at, mp: f.mp }));
  const rate = (n: Node) => { const u = unitOf(n.d, 0)!; const last = Math.max(0, ...n.steps.map((x) => x.damage / Math.max(1, x.spell.ap))); return n.damage + u.ap * last * 0.8; };
  for (let depth = 0; depth < 8 && beam.length && performance.now() < stop; depth++) {
    const next = new Map<string, Path>();
    for (const b of beam) for (const c of casts(b)) {
      const path = { ...c, at: b.at, mp: b.mp };
      const old = next.get(c.seen);
      if (!old || old.damage < c.damage) next.set(c.seen, path);
      if (!top || c.damage > top.n.damage + 0.01 || (Math.abs(c.damage - top.n.damage) <= 0.01 && b.mp < top.mp)) top = { n: c, at: b.at, mp: b.mp };
    }
    beam = [...next.values()].sort((a, b) => rate(b) - rate(a)).slice(0, WIDTH);
  }
  if (!top || !top.n.damage) return { from: t.me, mp: 0, steps: [], damage: 0, ap: 0 };
  let { steps } = top.n;
  while (steps.length && steps.at(-1)!.damage === 0) steps = steps.slice(0, -1);
  return { from: top.at, mp: top.mp, steps, damage: Math.round(top.n.damage), ap: steps.reduce((n, x) => n + x.spell.ap, 0) };
}
