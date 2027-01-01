import type { Portal } from "./duel-portals";
import { STATE_KINDS, type BuffStat, type Glyph, type LanceRule, type State } from "../spell-damage";
import { bonusOf, boosted, per, tally, total, type Active } from "./bonus";
import type { Attacker, Element, PerElement, Target } from "./damage";
import { PAIN, painOf, SACRIER, SWORDS } from "./blood";
import { ARMOUR, ELEMENT, FECA, RES_OF, STARRY, UNCOVERED } from "./feca";
import type { Deeds } from "./duel-relics";
import { inZone, key, same, type Cell, type Field } from "./grid";
import { BANNER_LESS, ETENDARD, GUARD, GUARD_LESS, LANCE } from "./lance";
import type { Hold, Laid, Moved, Places, Sprung, Who } from "./moves";
import { aidOf, type Aid, type Sheet } from "./sheet";
import { creatureSpellsOf, type SimSpell } from "./spells";
import { worthOf, type Ally, type Summoner, type Worth } from "./summons";

/**
 * A fight between two sides of one to three players, each with its summons. Pure: every function gives a new fight and leaves the old one alone, so that the
 * computer can try things out. Same formulas as the Poutch, and just as provisional.
 *
 * This file: who is on the board and what they are worth. duel-effects.ts: heals, shields, AP and MP taken, poisons, traps. duel.ts: what a player can do.
 */
export type Side = 0 | 1;
/** Where a player sits: 0 and 1 face each other, then 2 (with 0), 3 (with 1), and so on. */
export type Seat = number;
export const sideOf = (seat: Seat): Side => (seat % 2 ? 1 : 0);
/** Who a player is: its class, what its gear is worth, and its spells (weapon included). */
export type Hero = { cls: string; sheet: Sheet; spells: SimSpell[]; /** The items it wears that do something during a fight (duel-worn.ts), by id. */ worn?: number[]; /** Its life is no matter: the training dummy never strikes. */ safe?: true };
type Done = { spell: number; /** The rank of a spell set off by another one. */ grade?: number; turn: number; /** Who stood on the aimed cell. */ on: number | null };
type Alive = { at: Cell; before: Cell | null; hp: number; max: number; spent: { ap: number; mp: number }; casts: Done[]; /** Where the other side saw it last, while hidden. */ last?: Cell; /** Who carries it, on the same cell. */ on?: number };
/** A summon in a duel: it has life, and its own casts. */
export type Mate = Ally & Alive;
export type Team = Alive & { hero: Hero; mates: Mate[] };
/** A bonus, and the player whose turns it lasts: the one who cast it. */
export type Held = Active & { seat: Seat; /** The summon that gave it for the whole fight: it ends with that one. */ from?: number };
/** A trap, or a glyph on the ground. `n`: in the order they were laid, both kinds together. */
export type LaidBy = Laid & { seat: Seat };
/** `edge`: whoever crosses its edge is pulled back and struck, once (Holmgang); `done`: those it has caught. Of the Féca: `lit`: the turn it was last set off by hand; `cover`: who takes the blows for the friends inside; `swap`: a friend who comes there swaps places with the caster; `fence`: a Barrière, around a foe or a friend; `of`: it goes away with this one. */
export type Ground = Glyph & { n: number; seat: Seat; spell: number; at: Cell; edge?: NonNullable<LanceRule["circle"]> & { done: number[] }; lit?: number; cover?: number; swap?: true; fence?: { of: number; foe: boolean }; of?: number; /** The spell it casts, played line by line, and for an aura who stands in it. */ script?: [number, number]; within?: number[]; /** Goes off when its caster says so. */ rune?: true };
export type Duel = {
  field: Field; walls: ReadonlySet<string>; /** By seat. Who fell keeps its place, with no life left. */ players: Team[]; active: Held[]; traps: LaidBy[]; grounds: Ground[];
  /** The round, who plays in it, and the order of the seats. The round ends when everybody has played. */
  turn: number; playing: Seat; order: Seat[];
  /** The summon whose turn it is: each plays after its summoner, the last one called first. None while the player itself plays. */
  acting?: number;
  /** The last number given to a summon. */
  last: number;
  /** The seats of those who fell. */
  out: Seat[];
  /** The side that won. */
  over: Side | null;
  /** The cells on which an Éclipse will work at the next turn of its caster, whose Lance is away until then. */
  later?: { seat: Seat; at: Cell; spell: number }[];
  /** Where everybody stood when the turn began. */
  began?: Record<number, Cell>;
  /** The portals of the Eliotropes, the oldest first. */
  portals?: Portal[];
  /** Who the walls between bombs already burnt this turn. */
  seared?: string[];
  /** Who stands in each aura worn by a fighter, by player and aura (duel-bells.ts). */
  bells?: Record<string, number[]>;
  /** What the items of each player remember, by seat (duel-relics.ts). */
  deeds?: Record<number, Deeds>;
  /** Only where nothing is left to luck, in the training: AP and MP still go one whole point at a time, and what the average leaves over counts for the next try. By fighter and stat. */
  owed?: Record<string, number>;
};
/** Anyone on the board, as it is now, bonuses included. Heroes are 0, -1, -2 and so on by seat, summons count from 1. */
export type Unit = { /** Who carries it. */ on: number | null; /** Level of Souffrance, 0 for whoever is no Sacrieur nor one of its Swords. */ pain: number; /** Life that no heal gives back any more. */ eroded: number; id: number; side: Side; /** Its own, or that of its summoner. */ seat: Seat; hero: boolean; at: Cell; before: Cell | null; hp: number; max: number; /** Life points its shields still take. */ shield: number; ap: number; mp: number; /** AP and MP of a full turn, before any loss. */ full: { ap: number; mp: number }; range: number; crit: number; atk: Attacker; res: Target; /** % less damage from beside, and from afar. */ guard: { melee: number; ranged: number }; aid: Aid; /** Its states. */ is: Readonly<Record<State, boolean>>; /** Where the other side believes it is. */ last: Cell; /** Heals it gets, in % more or less. */ healed: number; /** Flat resistance to critical hits. */ critRes: number; spells: SimSpell[]; casts: Done[]; mate: Mate | null };
export type Hurt = { id: number; at: Cell; n: number; /** The share of it due to a push against an obstacle. */ push: number; /** The share its shields took. */ soak: number };
/** Something that happened to someone, beside the damage of the spell: life, shield, AP or MP given or taken. `by`: what did it. */
export type Note = { id: number; at: Cell; /** Life given up by its owner: no blow. */ own?: true; kind: "hurt" | "heal" | "shield" | "ap" | "mp" | "state"; n: number; /** The state it got; "seen" = it no longer hides, "shorten" = its effects end sooner, "lanceBack" and "lanceLaid" = its Lance is in its hand again, or on the ground. */ /** The state of the game it is about. */ mark?: number; state?: State | "mark" | "seen" | "shorten" | "lanceBack" | "lanceLaid"; spell: number; by: "spell" | "trap" | "glyph" | "turn"; /** Before the dice roll, for AP and MP that can be dodged: how many at most, and the chance of taking at least one. */ odds?: Odds };
export type Odds = { max: number; chance: number };
/** What a cast did, to show it. */
export type Event = { who: number; spell: SimSpell; from: Cell; aim: Cell; el: Element | null; ap: number; crit: boolean; melee: boolean; hurt: Hurt[]; healed: number; born: number[]; gave: Held[]; dead: number[]; moved: boolean; notes: Note[]; /** The traps set off, and what was laid. */ sprung: Sprung[]; laid: boolean };
export const heroId = (s: Seat) => (s ? -s : 0);
export const otherSide = (s: Side): Side => (s ? 0 : 1);
const summonerOf = (s: Sheet, bonus: Active[]): Summoner => ({ atk: boosted(s.atk, bonus), life: s.life, mp: s.mp + total(bonus, "mp"), crit: s.crit + total(bonus, "crit"), range: s.range + total(bonus, "range"), aid: s.aid });
/** Set once and for all when it is summoned: kept with the bonuses it came with. */
const worths = new WeakMap<Active[], WeakMap<Sheet, Map<Ally["creature"], Worth>>>();
export function worth(t: Team, a: Ally): Worth {
  let sheets = worths.get(a.bonus);
  if (!sheets) worths.set(a.bonus, (sheets = new WeakMap()));
  let known = sheets.get(t.hero.sheet);
  if (!known) sheets.set(t.hero.sheet, (known = new Map()));
  let w = known.get(a.creature);
  if (!w) known.set(a.creature, (w = worthOf(a.creature, summonerOf(t.hero.sheet, a.bonus))));
  return w;
}

const NONE: PerElement = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
const gains = (l: Active[], stat: BuffStat) => l.filter((b) => b.stat === stat && b.wait === 0 && b.value > 0).reduce((n, b) => n + b.value, 0);

/** Is this fighter one of those a line of a spell reaches? `inside`: it stands in the zone. */
export const reaches = (to: number, by: { id: number; side: Side }, x: { id: number; side: Side; hero: boolean }, inside: boolean) =>
  (x.id === by.id && !!(to & 1)) || (inside && !!(to & (x.id === by.id ? 2 : x.side === by.side ? (x.hero ? 4 : 8) : x.hero ? 16 : 32)));
export const onGround = (g: Pick<Ground, "at" | "zone">, c: Cell) => inZone(g.zone.shape, g.zone.p1, g.zone.p2, g.at, g.at, c);
/** The AP and MP a glyph takes are lost for the turn: see `drain`. All the rest lasts as long as one stands there. */
export const TAKES = /^(ap|mp)[!+]?$/;
/** Does the state let someone be moved? Rooted and fixed forbid it all, Gravity the teleports and the swaps, "steady" the pushes and the pulls. */
export const holdOf = (is: Unit["is"]): Hold => ({ push: is.rooted || is.fixed || is.steady, port: is.rooted || is.fixed || is.grounded });
/** What the glyphs under someone's feet give or take. */
const auraOf = (d: Duel, x: { id: number; side: Side; hero: boolean; at: Cell }): Active[] => d.grounds.flatMap((g) => (g.when !== "aura" || !onGround(g, x.at) ? []
  : g.extras.filter((e) => !TAKES.test(e.kind) && e.kind !== "reveal" && e.kind !== "shorten" && reaches(e.to, { id: heroId(g.seat), side: sideOf(g.seat) }, x, true)).map((e, n) => ({ who: x.id, stat: e.kind as BuffStat, value: e.min, turns: 0, wait: 0, spell: g.spell, n }))));

/** A Forgelance with its Lance takes less damage, and so do its friends around the Lance on the ground. */
const guardOf = (d: Duel, x: { id: number; side: Side; hero: boolean; at: Cell }): Active[] => d.players.flatMap((t, seat) => {
  if (t.hp <= 0 || sideOf(seat) !== x.side || !t.hero.spells.some((s) => s.lance)) return [];
  const lance = t.mates.find((m) => m.creature.id === LANCE);
  const less = (spell: number, value: number): Active[] => [{ who: x.id, stat: "taken", value: -value, turns: 0, wait: 0, spell, n: 0 }];
  if (lance) return x.id !== lance.n && Math.max(Math.abs(lance.at.x - x.at.x), Math.abs(lance.at.y - x.at.y)) <= 1 ? less(ETENDARD, BANNER_LESS) : [];
  const away = d.later?.some((l) => l.seat === seat) || d.active.some((a) => a.who === heroId(seat) && a.stat === "parade") || d.grounds.some((g) => g.seat === seat && g.edge);
  return x.id === heroId(seat) && !away ? less(GUARD, GUARD_LESS) : [];
});

/** The armours of a Féca in the glyphs of its side: a share of the damage of their element. Its friends have them too under the Star. */
const armoursOf = (d: Duel, x: { id: number; side: Side; at: Cell }, feca: boolean, bonus: Active[]): Active[] => {
  const here = d.grounds.filter((g) => g.when === "aura" && sideOf(g.seat) === x.side && onGround(g, x.at));
  if (!feca && !bonus.some((b) => b.stat === "star" && b.wait === 0) && !here.some((g) => STARRY.has(g.spell))) return [];
  return here.flatMap((g) => (ELEMENT[g.spell] ? [{ who: x.id, stat: RES_OF[ELEMENT[g.spell]], value: ARMOUR, turns: 0, wait: 0, spell: g.spell, n: 0 }] : [])).filter((a, i, all) => all.findIndex((o) => o.stat === a.stat) === i);
};
/** The pain of a Sacrieur, shared with its Swords. */
const painIn = (t: Team, mate: Mate | null) => (t.hero.cls === SACRIER && (!mate || SWORDS.includes(mate.creature.id)) ? painOf(t.hp, t.max) : 0);
const painful = (who: number, level: number): Active[] => (level ? (["finalDmg", "taken"] as const).map((stat, n) => ({ who, stat, value: stat === "taken" ? -PAIN[level] : PAIN[level], turns: 0, wait: 0, spell: 0, n })) : []);
/** Who takes the blows meant for this one, under an Égide or a Sacrifice. */
export function coverOf(d: Duel, id: number): number {
  // Gobédience: the one who took it on, as long as it stands.
  const kept = d.active.find((a) => a.who === id && a.stat === "guarded" && a.wait === 0);
  if (kept && kept.value !== id && unitOf(d, kept.value)) return kept.value;
  const taker = d.active.find((a) => a.who === id && a.stat === "shelter" && a.wait === 0);
  if (taker && d.players[taker.seat].hp > 0) return heroId(taker.seat);
  const x = d.grounds.some((g) => g.cover !== undefined) ? unitOf(d, id) : undefined;
  if (!x || (x.mate && UNCOVERED.includes(x.mate.creature.id))) return id;
  return d.grounds.find((g) => g.cover !== undefined && g.cover !== id && onGround(g, x.at) && unitOf(d, g.cover)?.side === x.side)?.cover ?? id;
}

type Own = Pick<Sheet, "atk" | "ap" | "mp" | "range" | "crit" | "aid"> & { res: unknown };
/** What a sheet becomes under these bonuses. */
function figure(own: Own, bonus: Active[], r: Sheet["res"] | null) {
  const sum = tally(bonus);
  const atk = boosted(own.atk, bonus);
  const aid = aidOf(own.aid, atk.chars.air);
  const all = sum("res");
  const armor = sum("armor");
  const pct = r ? r.pct : (own as Worth).res;
  return {
    atk, ap: own.ap + sum("ap"), mp: own.mp + sum("mp"), full: { ap: own.ap + gains(bonus, "ap"), mp: own.mp + gains(bonus, "mp") }, range: own.range + sum("range"), crit: own.crit + sum("crit"), vit: sum("vit"), shield: sum("shield"),
    aid: { ...aid, heal: aid.heal + sum("heal"), lock: aid.lock + sum("lock"), flee: aid.flee + sum("flee"), apDodge: aid.apDodge + sum("apDodge"), mpDodge: aid.mpDodge + sum("mpDodge"), apLoss: aid.apLoss + sum("apLoss"), mpLoss: aid.mpLoss + sum("mpLoss") },
    is: Object.fromEntries(STATE_KINDS.map((k) => [k, sum(k) > 0])) as Record<State, boolean>, healed: sum("healTaken"), critRes: (r?.crit ?? 0) + sum("critRes"), guard: { melee: (r?.melee ?? 0) + sum("meleeRes"), ranged: (r?.ranged ?? 0) + sum("rangedRes") },
    res: { resistPct: bonus.length ? per((e) => pct[e] + all + (e === "neutral" ? 0 : sum(RES_OF[e]))) : pct, resistFlat: armor ? per((e) => (r?.flat[e] ?? 0) + armor) : r ? r.flat : NONE, resistPush: (r?.push ?? 0) + sum("pushRes"), taken: sum("taken") },
  };
}
/** The last figures of each sheet: most casts change the bonuses of nobody, and the computer tries thousands of them a turn. */
const drawn = new WeakMap<object, { bonus: Active[]; f: ReturnType<typeof figure> }[]>();
function figures(own: Own, bonus: Active[], r: Sheet["res"] | null) {
  let l = drawn.get(own);
  if (!l) drawn.set(own, (l = []));
  const known = l.find((o) => o.bonus.length === bonus.length && o.bonus.every((b, i) => b === bonus[i]));
  if (known) return known.f;
  const f = figure(own, bonus, r);
  l.unshift({ bonus, f });
  if (l.length > 16) l.pop();
  return f;
}
const seenUnits = new WeakMap<Duel, Unit[]>();
/** The same fighter under the same bonuses, from one fight to the next. */
const shown = new WeakMap<Alive, { active: Duel["active"]; grounds: Duel["grounds"]; hp: number; id: number; unit: Unit }>();
/** Everybody still standing. */
export function unitsOf(d: Duel): Unit[] {
  const known = seenUnits.get(d);
  if (known) return known;
  // A Lance on the ground protects those around it: there, who stands where counts for everybody.
  const armed = d.players.some((t) => t.hero.cls === "forgelance");
  const list = d.players.flatMap((t, seat): Unit[] => {
    const side = sideOf(seat);
    const of = (id: number, own: Own, x: Alive, mate: Mate | null): Unit => {
      const last = shown.get(x);
      if (last && last.active === d.active && last.grounds === d.grounds && last.hp === t.hp && last.id === id && !armed) return last.unit;
      const unit = draw(id, own, x, mate);
      shown.set(x, { active: d.active, grounds: d.grounds, hp: t.hp, id, unit });
      return unit;
    };
    const draw = (id: number, own: Own, x: Alive, mate: Mate | null): Unit => {
      const pain = painIn(t, mate);
      const worn = [...bonusOf(d.active, id), ...painful(id, pain), ...auraOf(d, { id, side, hero: !mate, at: x.at }), ...guardOf(d, { id, side, hero: !mate, at: x.at })];
      const bonus = [...worn, ...(d.grounds.length ? armoursOf(d, { id, side, at: x.at }, !mate && t.hero.cls === FECA, worn) : [])];
      const f = figures(own, bonus, mate ? null : t.hero.sheet.res);
      return {
        on: x.on ?? null, pain, eroded: mate ? 0 : Math.max(0, t.hero.sheet.life + f.vit - x.max), id, side, seat, hero: !mate, at: x.at, before: x.before, hp: x.hp, max: x.max, shield: f.shield, full: f.full, ap: Math.max(0, f.ap - x.spent.ap), mp: Math.max(0, f.mp - x.spent.mp),
        range: f.range, crit: f.crit, atk: f.atk, casts: x.casts, mate, aid: f.aid, is: f.is, last: f.is.hidden && x.last ? x.last : x.at, healed: f.healed, critRes: f.critRes, guard: f.guard, res: f.res,
        spells: mate ? creatureSpellsOf(mate.creature.spells) : t.hero.spells,
      };
    };
    return [...(t.hp > 0 ? [of(heroId(seat), t.hero.sheet, t, null)] : []), ...t.mates.map((m) => of(m.n, worth(t, m), m, m))];
  });
  seenUnits.set(d, list);
  return list;
}
/** Nothing changed that a unit shows: what was worked out for one fight holds for the other. */
export const sameUnits = (a: Duel, b: Duel) => { const known = seenUnits.get(a); if (known) seenUnits.set(b, known); return b; };
export const unitOf = (d: Duel, id: number) => unitsOf(d).find((u) => u.id === id);
export const foesOf = (d: Duel, side: Side) => unitsOf(d).filter((u) => u.side !== side);
export const friendsOf = (d: Duel, side: Side) => unitsOf(d).filter((u) => u.side === side);
/** Who stands on a cell: the one below, when somebody is carried there. */
export const unitAt = (d: Duel, c: Cell) => { const l = unitsOf(d).filter((u) => same(u.at, c)); return l.find((u) => u.on === null) ?? l[0]; };
/** Those two are one on top of the other. */
export const stacked = (a: { id: number; on: number | null }, b: { id: number; on: number | null }) => a.on === b.id || b.on === a.id;
export const spellIn = (d: Duel, who: number, id: number) => unitOf(d, who)?.spells.find((s) => s.id === id);

/** The player across, for the movements: the first of the other side still standing. */
export const across = (d: Duel, side: Side): Seat => { const i = d.players.findIndex((t, seat) => sideOf(seat) !== side && t.hp > 0); return i < 0 ? otherSide(side) : i; };
/** The board as one of the fighters sees it. The hero across is the "dummy" of the movements, even when it is not the one aimed at. */
export function seenFrom(d: Duel, u: Unit): Places {
  const seat = across(d, u.side);
  const facing = d.players[seat];
  const holds = new Map<Who, Hold>();
  for (const x of unitsOf(d)) { const h = holdOf(x.is); if (h.push || h.port) holds.set(x.id === u.id ? "me" : x.id === heroId(seat) ? "dummy" : x.id, h); }
  return {
    ...(holds.size ? { holds } : {}), me: u.at, meBefore: u.before, dummy: facing.at, dummyBefore: facing.before, carried: false, walls: d.walls, field: d.field,
    traps: d.traps.map(({ seat: by, ...t }) => (sideOf(by) === u.side ? t : { ...t, foe: true as const })),
    allies: unitsOf(d).filter((x) => x.id !== u.id && x.on === null && x.id !== heroId(seat)).map((x) => ({ n: x.id, at: x.at, before: x.before, ...(x.side !== u.side ? { foe: true as const } : {}), ...(x.mate?.creature.rooted ? { rooted: true as const } : {}), ...(x.mate?.creature.still ? { still: true as const } : {}) })),
  };
}
/** The same list when nothing in it changed. */
const map = <T>(l: T[], f: (x: T) => T): T[] => { const next = l.map(f); return next.every((x, i) => x === l[i]) ? l : next; };
export const only = <T>(l: T[], f: (x: T) => boolean): T[] => (l.every(f) ? l : l.filter(f));
/** Puts everybody where the movements left them. */
export function placed(d: Duel, u: Unit, m: Moved): Duel["players"] {
  const spots = new Map<number, { at: Cell; before: Cell | null }>([[u.id, { at: m.me, before: m.meBefore }], [heroId(across(d, u.side)), { at: m.dummy, before: m.dummyBefore }], ...m.allies.map((a) => [a.n, { at: a.at, before: a.before }] as const)]);
  // Whoever has not moved stays the same object: what is known of it holds.
  const put = <T extends Alive>(x: T, id: number): T => { const s = spots.get(id); return !s || (same(s.at, x.at) && (s.before === x.before || (!!s.before && !!x.before && same(s.before, x.before)))) ? x : { ...x, ...s }; };
  return d.players.map((t, i) => { const mates = map(t.mates, (m) => put(m, m.n)); const x = put(t, heroId(i)); return mates === t.mates ? x : { ...x, mates }; });
}
/** Applies a change to one of the fighters. */
export const alter = (players: Duel["players"], id: number, f: <T extends Alive>(x: T) => T): Duel["players"] =>
  players.map((t, i) => { if (id === heroId(i)) return f(t); const mates = map(t.mates, (m) => (m.n === id ? f(m) : m)); return mates === t.mates ? t : { ...t, mates }; });

const crowds = new WeakMap<Duel, Map<number, ReadonlySet<string>>>();
/** Cells nobody walks through: blocks and fighters, all but this one. */
export function crowd(d: Duel, but: number): ReadonlySet<string> {
  let known = crowds.get(d);
  if (!known) crowds.set(d, (known = new Map()));
  let set = known.get(but);
  const me = set ? undefined : unitOf(d, but);
  if (!set) known.set(but, (set = new Set([...d.walls, ...unitsOf(d).filter((x) => x.id !== but && !(me && stacked(me, x))).map((x) => key(x.at))])));
  return set;
}
