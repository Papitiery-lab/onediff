import creaturesData from "../data/creatures.json";
import type { Birth, Summoning } from "../spell-damage";
import type { Active } from "./bonus";
import type { Attacker, PerElement } from "./damage";
import { inZone, key, TRAINING, type Cell } from "./grid";
import { LANTERN } from "./feca";
import { LANCE } from "./lance";
import type { Body } from "./moves";
import { NO_AID, type Aid } from "./sheet";

/**
 * Summons on the Poutch: what they are worth, from the game data. A creature has its own characteristics and takes a share of its summoner's.
 * PROVISIONAL, to check in the game: the shares are taken once, when it is summoned, with the bonuses its summoner has at that moment.
 */
type Share = Partial<Record<"str" | "int" | "cha" | "agi" | "power" | "dmg" | "dmgNeutral" | "dmgEarth" | "dmgFire" | "dmgWater" | "dmgAir" | "critDmg" | "crit" | "pushDmg" | "range" | keyof Aid, number>>;
type Rank = { hp: number; ap: number; mp: number; b: Share; p: Share; /** Its % resistances: neutral, earth, fire, water, air. */ r?: [number, number, number, number, number] };
type Raw = { n: [string, string]; slot?: number; bomb?: 1; nt?: 1; np?: 1; ns?: 1; /** No turn of its own: bombs, trees, walls. */ no?: 1; max?: number; s: number[]; g: Record<string, Rank> };
const DATA = creaturesData as unknown as Record<string, Raw>;

/** `slot`: how many of the player's summons it counts for. `max`: how many can stand at once. `double`: a copy of the caster. */
export type Creature = { id: number; rank: number; name: [string, string]; slot: number; bomb: boolean; max: number | null; spells: number[]; double: boolean; /** It holds nobody back, cannot be pushed, cannot swap places. */ loose?: true; rooted?: true; still?: true; /** It never has a turn. */ idle?: true; /** Only an image: it falls at the first blow. */ illusion?: true } & Rank;
/** What the summoner brings: its sheet at the moment of the summoning. */
export type Summoner = { atk: Attacker; life: number; mp: number; crit: number; range: number; aid?: Aid; res?: PerElement };
export type Worth = { atk: Attacker; life: number; ap: number; mp: number; crit: number; range: number; aid: Aid; res: PerElement };

export const TREE = 5894;
export const MAX_BOMBS = 3;

export function creatureOf(id: number, rank: number): Creature | null {
  if (id === 0) return { id, rank, name: ["Double", "Double"], slot: 0, bomb: false, max: null, spells: [], double: true, hp: 100, ap: 0, mp: 0, b: {}, p: {} };
  const c = DATA[id];
  const g = c?.g[rank];
  // Planted by Poinçon, the Lance has twice the life for a turn, and holds back whoever is beside it. Else it holds nobody.
  if (id === LANCE && g) return { id, rank, name: c.n, slot: 0, bomb: false, max: 1, spells: [], double: false, rooted: true, idle: true, ...(rank === 1 ? { loose: true as const } : {}), ...g, ...(rank === 2 ? { hp: g.hp * 2, b: { lock: 100 } } : {}) };
  return g ? { id, rank, name: c.n, slot: c.slot ?? 0, bomb: !!c.bomb, max: c.max ?? null, spells: c.s, double: false, ...(c.nt || id === LANTERN ? { loose: true as const } : {}), ...(c.np ? { rooted: true as const } : {}), ...(c.ns ? { still: true as const } : {}), ...(c.no ? { idle: true as const } : {}), ...g } : null;
}

/** Left behind by a Gobgob: the first blow ends it. */
export const ILLUSION: Creature = { id: -1, rank: 1, name: ["Illusion", "Illusion"], slot: 0, bomb: false, max: null, spells: [], double: false, loose: true, idle: true, illusion: true, hp: 0, ap: 0, mp: 0, b: {}, p: {} };

/** The life a character has from its level alone. The data keep "life" and "Vitality" apart, and a creature takes its share of the first: gear and Vitality change nothing to it. */
export const bareLife = (level: number) => 50 + 5 * level;
/** A creature's life, AP, MP and characteristics: its own, plus its share of the summoner's. A double has the summoner's, but does not attack. */
export function worthOf(c: Creature, by: Summoner): Worth {
  const a = by.atk;
  const life = Math.floor(((c.double ? by.life : bareLife(a.level ?? 200)) * c.hp) / 100);
  const aid = by.aid ?? NO_AID;
  const [neutral, earth, fire, water, air] = c.r ?? [0, 0, 0, 0, 0];
  if (c.double) return { atk: a, life, ap: 0, mp: by.mp, crit: by.crit, range: by.range, aid, res: by.res ?? { neutral, earth, fire, water, air } };
  const v = (k: keyof Share, of: number) => (c.b[k] ?? 0) + Math.floor((of * (c.p[k] ?? 0)) / 100);
  const str = v("str", a.chars.earth);
  return {
    life, ap: c.ap, mp: c.mp, crit: v("crit", by.crit), range: v("range", by.range), res: { neutral, earth, fire, water, air },
    aid: Object.fromEntries((Object.keys(NO_AID) as (keyof Aid)[]).map((k) => [k, v(k, aid[k])])) as Aid,
    atk: {
      chars: { neutral: str, earth: str, fire: v("int", a.chars.fire), water: v("cha", a.chars.water), air: v("agi", a.chars.air) },
      power: v("power", a.power), damage: v("dmg", a.damage),
      elementDamage: { neutral: v("dmgNeutral", a.elementDamage.neutral), earth: v("dmgEarth", a.elementDamage.earth), fire: v("dmgFire", a.elementDamage.fire), water: v("dmgWater", a.elementDamage.water), air: v("dmgAir", a.elementDamage.air) },
      critDamage: v("critDmg", a.critDamage), pushDamage: v("pushDmg", a.pushDamage ?? 0), level: a.level,
      spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0,
    },
  };
}

/** A creature standing on the board, as far as summoning another one is concerned. */
export type Standing = { n: number; id: number; at: Cell; leaf: boolean };
export type Refused = "summons" | "bombs" | "occupied" | "tree" | "leaf";
/** What casting a summoning spell on a cell does: `put` = the cells that get the creature, `out` = the ones that leave (replaced, or too many of a kind). */
export type Plan = { creature: Creature; put: Cell[]; out: number[]; over: boolean };

/**
 * @param room summons the player can still have: characteristic "Invocations", minus those that count
 * @returns the plan, why it is refused, or null when the spell simply does something else on this cell (it is occupied)
 */
export function plan(rows: Birth[], from: Cell, aim: Cell, standing: Standing[], busy: (c: Cell) => boolean, room: number, field = TRAINING): Plan | Refused | null {
  const there = standing.find((s) => key(s.at) === key(aim));
  if (rows[0].over.length) {
    const target = there && rows.some((r) => r.over.includes(there.id)) ? there : null;
    if (!target) return "tree";
    const row = rows.find((r) => r.leaf === 0 || (r.leaf === 1) === target.leaf);
    const creature = row && creatureOf(row.id, row.rank);
    if (!creature) return "leaf";
    return creature.slot && creature.slot > room ? "summons" : { creature, put: [aim], out: [target.n], over: true };
  }
  // With two shapes, the first is for a free cell and the second for somebody's.
  const row = busy(aim) && rows.length > 1 ? rows[1] : rows[0];
  const creature = creatureOf(row.id, row.rank);
  if (!creature) return null;
  const same = standing.filter((s) => s.id === creature.id);
  // The one it replaces leaves its cell free.
  const leaving = creature.max === 1 ? same.map((s) => s.n) : [];
  const gone = new Set(standing.filter((s) => leaving.includes(s.n)).map((s) => key(s.at)));
  const free = (c: Cell) => !busy(c) || gone.has(key(c));
  const far = (c: Cell) => Math.abs(c.x - aim.x) + Math.abs(c.y - aim.y);
  const put = (row.many === 1 ? [aim] : field.cells.filter((c) => inZone(row.shape, row.p1, row.p2, from, aim, c)).sort((a, b) => far(a) - far(b))).filter(free).slice(0, row.many);
  if (!put.length) return null;
  if (creature.bomb && standing.filter((s) => creatureOf(s.id, creature.rank)?.bomb).length >= MAX_BOMBS) return "bombs";
  if (creature.slot && creature.slot > room + (leaving.length ? creature.slot : 0)) return "summons";
  const extra = creature.max && creature.max > 1 ? Math.max(0, same.length + put.length - creature.max) : 0;
  return { creature, put, out: [...leaving, ...same.slice(0, extra).map((s) => s.n)], over: false };
}

/** A summon in the fight. `bonus`: the player's bonuses when it came, its characteristics follow. `spell`: the one that brought it. */
export type Ally = Body & {
  creature: Creature; spell: number; born: number; bonus: Active[]; spent: { ap: number; mp: number };
  /** The turn it goes away, and what takes its place on a given turn. */
  leaves: number | null; then: { id: number; rank: number; turn: number } | null;
  /** The tree under a doll: it comes back when the doll goes. */
  under: Ally | null;
  /** A Lapino after its Mutation. */
  changed?: true;
};
export const slotsUsed = (allies: Ally[]) => allies.reduce((n, a) => n + a.creature.slot, 0);
/** A tree is in leaf from the turn after it was planted, or at once with some spells. */
export const standing = (allies: Ally[], turn: number): Standing[] => allies.map((a) => ({ n: a.n, id: a.creature.id, at: a.at, leaf: a.creature.rank >= 2 || a.born < turn }));

/** Summons go away: a tree takes back its place where its doll stood. */
export const leave = (allies: Ally[], gone: number[]): Ally[] =>
  allies.flatMap((a) => (!gone.includes(a.n) ? [a] : a.under ? [{ ...a.under, at: a.at, before: null }] : []));

export function arrive(allies: Ally[], p: Plan, by: { spell: number; turn: number; bonus: Active[]; summoning: Summoning; /** The last number given, when the other side has summons too. */ last?: number }): Ally[] {
  const { stays, then } = by.summoning;
  const under = p.over ? (allies.find((a) => a.n === p.out[0]) ?? null) : null;
  const rest = p.over ? allies.filter((a) => a !== under) : leave(allies, p.out);
  const last = Math.max(by.last ?? 0, ...allies.map((a) => a.n));
  return [...rest, ...p.put.map((at, i): Ally => ({
    n: last + i + 1, at, before: null, creature: p.creature, spell: by.spell, born: by.turn, bonus: by.bonus, spent: { ap: 0, mp: 0 }, under,
    leaves: stays ? by.turn + stays : null, then: then && { id: then.id, rank: then.rank, turn: by.turn + then.turns },
  }))];
}

/** The start of a turn: everyone has its AP and MP back, those whose time is up go or turn into something else. */
export function nextRound(allies: Ally[], turn: number): { allies: Ally[]; gone: { ally: Ally; into: Creature | null }[] } {
  const gone: { ally: Ally; into: Creature | null }[] = [];
  const list = allies.flatMap((a): Ally[] => {
    if (a.leaves !== null && a.leaves <= turn) { gone.push({ ally: a, into: null }); return []; }
    const into = a.then && a.then.turn <= turn ? creatureOf(a.then.id, a.then.rank) : null;
    if (into) gone.push({ ally: a, into });
    return [{ ...a, spent: { ap: 0, mp: 0 }, ...(into ? { creature: into, then: null, under: null, born: turn } : {}) }];
  });
  return { allies: list, gone };
}
