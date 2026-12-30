import { BOUND_TO } from "../model";
import type { BuffStat } from "../spell-damage";
import { bestElement, hit, pushHit, type Element } from "./damage";
import { blast, healIn, suffer, type Roll, type Told } from "./duel-effects";
import { FRESH, IVORY, LAVASMITH, type Deeds } from "./duel-relics";
import { across, alter, crowd, heroId, placed, seenFrom, sideOf, unitAt, unitOf, unitsOf, type Duel, type Held, type Note, type Seat, type Unit } from "./duel-state";
import { RES_OF } from "./feca";
import { dist, inside, key, sees } from "./grid";
import { shoveMe, stepTo } from "./moves";

/**
 * What Dofus, legendary items and prysmaradites do during a fight, as their own texts tell it (data/passives.json): at the start and at the end of a turn, after a cast, a blow,
 * a step, a kill. Each gives bonuses like those of a spell, whose `spell` is the item, below zero. Without dice, what luck decides counts for its chance.
 */
type Blow = { /** Its caster. */ who: number; /** The fight before it. */ was: Duel; /** Chance that it was a critical hit: 0 or 1 once the dice rolled. */ crit: number; hurt: { id: number; n: number; push: number; melee: boolean; ranged: boolean; el: Element | null }[]; dead: Unit[]; notes: Note[]; /** Those it teleported, or made swap places. */ ported?: number[] };
type Kit = {
  d: Duel; u: Unit; seat: Seat; level: number; deeds: Deeds; roll: Roll; first: boolean;
  foes: Unit[]; near: Unit[]; mates: Unit[];
  /** A bonus of the item. `cap`: the most its stacks give together. */
  give: (stat: BuffStat, value: number, turns: number, o?: { cap?: number; to?: number }) => void;
  shield: (pct: number, turns?: number, cap?: number) => void; heal: (pct: number, to?: number) => void; lose: (pct: number) => void; use: (when: "now" | "once", which?: number) => void; drop: (stat: BuffStat) => void;
  /** A poison of this base damage, `cap` of them at most. No element: the best one. */ poison: (base: number, el: Element | null, turns: number, to: number, cap: number) => void;
  /** Pushed away from who wears it, an obstacle hurting as usual. */ shove: (x: Unit, cells: number) => void;
  /** Teleported beside itself at random, or swapped with who is there. False when it cannot move. */ hop: () => boolean;
  /** Works again from this turn on (0: right away). */ rest: (turn: number) => void; ready: boolean;
};
type Rule = Partial<{
  start: (k: Kit) => void; end: (k: Kit) => void; walk: (k: Kit, cells: number) => void;
  /** After its own attack that dealt damage; after an attack it took; after a cast that struck one of its summons. */
  strike: (k: Kit, b: Blow, on: Blow["hurt"]) => void; struck: (k: Kit, b: Blow, own: Blow["hurt"][number]) => void; cast: (k: Kit, b: Blow) => void;
  /** Whatever the life left asks for. */ life: (k: Kit) => void;
}>;

const RES = "res" as BuffStat;
const by = (k: Kit, first: number[]) => first[k.d.turn - 1] ?? 0;
const shields = (...pct: number[]): Rule => ({ start: (k) => k.shield(by(k, pct)) });
const spread = (stats: BuffStat[], ...n: number[]): Rule => ({ start: (k) => stats.forEach((s) => k.give(s, by(k, n), 1)) });
/** The stats of a first turn, for some turns. */
const opening = (turns: number, ...gifts: [BuffStat, number][]): Rule => ({ start: (k) => { if (k.first) for (const [s, n] of gifts) k.give(s, n, turns); } });
/** A state that holds until damage is dealt, or taken: it then lasts one more turn. */
const until = (stat: BuffStat, what: "strike" | "struck"): Rule => {
  const ends = (k: Kit) => { if (k.deeds.once.includes(1)) return; k.use("once"); k.drop(stat); k.give(stat, 1, 1); };
  return { start: (k) => { if (k.first) k.give(stat, 1, -1); }, [what]: ends };
};
const fighters = (l: Unit[]) => l.filter((x) => x.hero);
const half = (u: Unit) => u.hp / u.max;
/** The fighters it reaches in % of life, or the ones who just fell. */
const fell = (k: Kit, b: Blow, only: "hero" | "all" = "hero") => b.dead.filter((x) => x.side !== k.u.side && (only === "all" || x.hero));

const around = (k: Kit) => k.mates.filter((x) => dist(x.at, k.u.at) <= 3).forEach((x) => k.heal(6, x.id));

export const WORN: Record<number, Rule> = {
  // Dofus
  694: { struck: (k) => k.give("finalDmg", 1, 2, { cap: 10 }) },
  737: { end: (k) => k.near.slice(0, 4).forEach((x) => k.shield(x.hero ? 100 : 50, 1, 400)) },
  739: { strike: (k, b) => k.give("finalDmg", b.crit, 3, { cap: 10 }) },
  958: { start: (k) => k.give((["cha", "str", "agi", "int"] as const)[(k.d.turn - 1) % 4], 400, 1) },
  972: { cast: (k, b) => { for (const s of ["ap", "mp"] as const) if (b.who !== k.u.id && b.notes.some((n) => n.id === k.u.id && n.kind === s && (n.n < 0 || n.odds))) k.give(s === "ap" ? "apDodge" : "mpDodge", 25, 1, { cap: 25 }); } },
  6980: { start: (k) => (k.deeds.hurt ? k.give("lock", 20, 1) : k.give("finalDmg", 10, 1)) },
  7112: { strike: (k) => k.give("dmg", 20, 1, { cap: 20 }), end: (k) => { if (!k.deeds.blows) k.shield(100); } },
  7114: { strike: (k, b, on) => {
    // Both at once this turn: the next attack poisons, every other turn, or sooner when it brings down who it poisoned.
    const did = (s: BuffStat) => k.d.active.some((a) => a.who === k.u.id && a.spell === -7114 && a.stat === s && a.turns === 3);
    if (k.ready && did("rangedDmg") && did("meleeDmg")) { on.forEach((h) => k.poison(16, h.el, 2, h.id, 2)); k.rest(k.d.turn + 2); }
    if (b.dead.some((x) => b.was.active.some((a) => a.who === x.id && a.spell === -7114 && a.stat === "poison"))) k.rest(0);
    if (on.some((h) => h.melee)) k.give("rangedDmg", 2, 3, { cap: 10 }); if (on.some((h) => h.ranged)) k.give("meleeDmg", 2, 3, { cap: 10 }); } },
  // Played while the blow lands: duel-relics.ts.
  [IVORY]: {}, [LAVASMITH]: {},
  7754: { start: (k) => (k.deeds.hurt ? k.give("flee", 20, 1) : k.give("ap", 1, 1)) },
  8698: { start: (k) => { const odd = k.d.turn % 2 === 1; k.give("finalDmg", odd ? 20 : -10, 1); k.give("finalHeal", odd ? -10 : 20, 1); } },
  16061: { end: (k) => k.mates.filter((x) => x.at.x === k.u.at.x || x.at.y === k.u.at.y).forEach((x) => k.heal(7, x.id)) },
  17078: { start: (k) => { if (k.d.turn % 3 === 0) k.heal(10); } },
  18043: { start: (k) => k.give(k.near.length ? "ap" : "mp", 1, 1) },
  19629: { life: (k) => { if (half(k.u) < 0.2 && !k.deeds.once.includes(1)) k.use("once"); }, start: (k) => { if (k.deeds.once.includes(1) && !k.deeds.once.includes(2)) { k.use("once"); k.heal(20); } } },
  20286: { life: (k) => { if (half(k.u) < 0.2 && !k.deeds.once.includes(1)) k.use("once"); }, start: (k) => { if (k.deeds.once.includes(1) && !k.deeds.once.includes(2)) { k.use("once"); k.heal(30); k.give("finalDmg", 20, 1); } } },
  // Struck from afar with an enemy beside it: a shield when its turn comes.
  20987: { struck: (k, b, h) => { const at = unitOf(b.was, k.u.id)?.at; if (h.ranged && at && !k.deeds.now.includes(1) && unitsOf(b.was).some((x) => x.side !== k.u.side && dist(x.at, at) === 1)) k.use("now"); }, start: (k) => { if (k.deeds.now.includes(1)) k.shield(35); } },
  23237: { end: (k) => { const n = k.d.turn > 4 ? 0 : [16, 8][k.deeds.blows] ?? 0; for (const x of [k.u, ...k.mates.filter((m) => !m.hero && m.seat === k.seat)]) k.give("dmg", n, -1, { to: x.id }); } },
  26066: { cast: (k, b) => { if (!k.deeds.now.includes(1) && b.hurt.some((h) => h.push > 0 && (h.id === k.u.id || (b.who === k.u.id && unitOf(k.d, h.id)?.side !== k.u.side)))) { k.use("now"); k.give("power", 100, 1, { cap: 100 }); } } },
  29136: { walk: (k, n) => k.give("power", 8 * n, 2), end: (k) => { if (!k.deeds.mp) k.heal(8); } },
  31794: { cast: (k, b) => { const n = b.who === k.u.id || unitOf(k.d, b.who)?.side === k.u.side ? 0 : b.hurt.filter((h) => { const x = unitOf(k.d, h.id); return x && !x.hero && x.seat === k.seat; }).length; k.give("finalDmg", n, 2, { cap: 10 }); } },
  34577: { life: (k) => { if (half(k.u) < 0.5 && !k.deeds.once.includes(1)) { k.use("once"); k.give(RES, 30, 2); } } },
  // Legendary items
  20354: { end: (k) => k.foes.filter((x) => Math.abs(x.at.x - k.u.at.x) <= 1 && Math.abs(x.at.y - k.u.at.y) <= 1).forEach((x) => { k.give("taken", 6, 2, { cap: 6, to: x.id }); k.give("lock", 10, 1); }) },
  20355: { end: (k) => k.near.forEach((x) => k.give("ap", -1, 1, { to: x.id })), cast: (k, b) => k.give("ap", fell(k, b).length, 1, { cap: 2 }) },
  20356: { strike: (k, b) => k.give("pushDmg", 10 * b.crit, 3, { cap: 10 }) },
  20358: { start: (k) => { if (half(k.u) > 0.5) k.lose(10); }, life: (k) => { const [over, was] = [k.u.hp * 2 > k.u.max, k.d.active.find((a) => a.who === k.u.id && a.spell === -20358)]; if (was?.stat === (over ? "finalDmg" : "taken")) return; k.drop("finalDmg"); k.drop("taken"); if (over) k.give("finalDmg", 7, -1); else k.give("taken", -20, -1); } },
  20359: { cast: (k, b) => { const tries = b.notes.filter((n) => (n.kind === "ap" || n.kind === "mp") && (n.n < 0 || (n.odds && n.id !== b.who)) && (b.who === k.u.id ? unitOf(k.d, n.id)?.side !== k.u.side : n.id === k.u.id && unitOf(k.d, b.who)?.side !== k.u.side)); k.give("finalDmg", 2 * tries.length, 2, { cap: 10 }); } },
  20360: { start: (k) => { if (k.d.turn % 2) { k.give("ap", -1, 1); k.give("mp", -1, 1); } else k.give("ap", 2, 1); } },
  20361: { struck: (k, b, h) => { const far = h.ranged ? Math.min(11, dist(k.u.at, unitOf(k.d, b.who)?.at ?? k.u.at)) : 0; k.shield(10 * far); k.give("rangedDmg", -far, 1); } },
  20362: { struck: (k, _, h) => { if (!h.el || h.el === "neutral") return; const worn = k.d.active.filter((a) => a.who === k.u.id && a.spell === -20362).reduce((n, a) => n + a.value, 0); if (worn < 20) k.give(RES_OF[h.el], 4, 2, { cap: 20 }); } },
  20363: { start: (k) => { if (k.d.turn % 2) k.give("mp", 2, 1); } },
  20364: { start: (k) => [...k.near, ...k.mates.filter((x) => dist(x.at, k.u.at) === 1)].forEach((x) => k.shove(x, 2)), end: (k) => [...k.near, ...k.mates.filter((x) => dist(x.at, k.u.at) === 1)].forEach((x) => k.shove(x, 2)) },
  20365: { start: (k) => { if (k.hop()) { k.give("mp", 1, 1); k.give("crit", 10, 1); } else { k.give("flee", 40, 1); k.give("pushDmg", 40, 1); } } },
  // Its glyph is played as what it gives to those who stand in it when the turn ends.
  20357: { end: (k) => { if (k.foes.some((x) => !x.is.hidden && sees(k.u.at, x.at, new Set([...crowd(k.d, k.u.id)].filter((c) => c !== key(x.at)))))) [k.u, ...k.mates].filter((x) => Math.abs(x.at.x - k.u.at.x) <= 1 && Math.abs(x.at.y - k.u.at.y) <= 1).forEach((x) => k.give("taken", -10, 1, { cap: 10, to: x.id })); } },
  20366: { end: (k) => k.near.slice(0, 4).forEach((x) => { k.give("flee", -60, 2, { cap: 60, to: x.id }); k.give("spellDmg", 1, 2, { cap: 4 }); }) },
  // Back over 90% of its life after having been under.
  22412: { life: (k) => { if (half(k.u) < 0.9) { if (k.ready) k.rest(999); } else if (!k.ready) { k.rest(0); k.foes.filter((x) => dist(x.at, k.u.at) <= 2).forEach((x) => k.poison(18, null, 2, x.id, 1)); } } },
  22368: { end: (k) => k.near.forEach((x) => k.give("mp", -2, 1, { to: x.id })), cast: (k, b) => k.give("mp", fell(k, b).length, -1, { cap: 5 }) },
  23408: { start: (k) => { if (k.d.turn <= 5) k.shield(100); }, cast: (k, b) => { if (k.d.turn <= 5 && b.who === k.u.id) for (const x of fell(k, b, "all")) k.shield(x.hero ? 300 : 100, 2); } },
  32114: { start: (k) => [k.u, ...k.mates].forEach((x) => k.give("finalDmg", Math.min(4, fighters(k.foes).length), 1, { to: x.id })) },
  32116: { walk: (k, n) => k.give("pushDmg", 6 * n, 2), end: (k) => k.mates.forEach((x) => k.give("mp", 1, 1, { to: x.id })) },
  32117: { start: (k) => [k.u, ...k.mates, ...k.foes].forEach((x) => { k.give("erosion", 4, 1, { to: x.id }); k.give("taken", 4, 1, { to: x.id }); }), cast: (k, b) => { if (b.who === k.u.id) for (const x of fell(k, b, "all")) { k.heal(x.hero ? 20 : 5); k.give("finalDmg", 10, 1, { cap: 10 }); } } },
  // Once a turn for its shields, once for its blows at close range.
  32118: { cast: (k, b) => { if (b.who === k.u.id && !k.deeds.now.includes(2) && b.notes.some((n) => n.kind === "shield" && unitOf(k.d, n.id)?.side === k.u.side)) { k.use("now", 2); around(k); } }, strike: (k, _, on) => { if (!k.deeds.now.includes(1) && on.some((h) => h.melee)) { k.use("now", 1); around(k); } } },
  32119: { cast: (k, b) => { if (!k.deeds.now.includes(1) && b.ported?.includes(k.u.id)) { k.use("now", 1); k.give("ap", 1, 1); } } },
  32121: { strike: (k, _, on) => new Set(on.map((h) => h.el)).forEach((el) => { if (el && el !== "neutral") k.give(el === "earth" || el === "water" ? "mpLoss" : "apLoss", 5, 2, { cap: 40 }); }) },
  32163: { start: (k) => [k.u, ...k.mates].forEach((x) => k.give(RES, Math.min(4, fighters(k.foes).length), 1, { to: x.id })) },
  // Prysmaradites, all about the first turns
  21451: shields(550, 200, 100), 21452: shields(150, 450, 150), 21453: shields(100, 200, 350),
  21995: until("free", "strike"), 22025: until("grounded", "struck"), 32164: until("fixed", "struck"),
  21996: opening(3, ["finalDmg", -10], ["ap", 1]), 21997: opening(2, ["finalDmg", -35], ["ap", 2]), 21998: opening(1, ["finalDmg", -50], ["ap", 3]),
  22001: spread(["crit"], 100, 35, 15),
  22004: { start: (k) => { k.give("finalDmg", by(k, [10, 3, -10]), 1); k.give(RES, by(k, [-10, 3, 10]), 1); } },
  22007: { start: (k) => { if (k.d.turn <= 3) k.give("mp", Math.min(3, fighters(k.foes).filter((x) => dist(x.at, k.u.at) > 9).length), 1); } },
  22010: { struck: (k, _, h) => { const u = k.u; k.heal((h.n * by(k, [60, 30, 10])) / u.max); } },
  22011: opening(1, ["ap", 2]), 22012: opening(1, ["mp", -2], ["ap", 3]), 22013: opening(1, ["mp", -4], ["ap", 4]),
  22014: spread(["apLoss", "mpLoss"], 100, 50, 25), 22015: spread(["apDodge", "mpDodge"], 200, 100, 50),
  22022: { start: (k) => { if (k.first) k.shield(200 * k.d.order.slice(0, k.d.order.indexOf(k.seat)).filter((s) => sideOf(s) !== k.u.side).length, -1); } },
  22023: (() => { const close = (k: Kit) => { if (k.first) k.give("meleeDmg", 2 * fighters(k.foes).filter((x) => dist(x.at, k.u.at) <= 3).length, 3); }; return { start: close, end: close }; })(),
  22024: { start: (k) => { if (k.first) k.give("taken", -80, 1); } },
};
/** Items of which only a part is played, or whose rest has no use here. The others of data/passives.json are not played at all. */
const PARTLY = new Set([7112, 20354, 20355, 20357, 26066, 31794, 32119]);
export const playedHow = (item: number): "all" | "part" | "no" => (!WORN[item] ? "no" : PARTLY.has(item) ? "part" : "all");
/** What a build brings of them. */
export const wornOf = (slots: Partial<Record<string, number | null>> | undefined) => [...new Set(Object.values(slots ?? {}).map((i) => (i == null ? i : BOUND_TO[i] ?? i)).filter((i): i is number => i != null && !!WORN[i]))];
export const hasWorn = (items: number[] | undefined) => !!items?.some((i) => WORN[i]);

const NOTHING: number[] = [];
const kept = new WeakMap<number[], number[]>();
/** The items of this player that do something in a fight: always the same for a whole fight. */
const wearing = (d: Duel, seat: Seat): number[] => {
  const { worn } = d.players[seat].hero;
  if (!worn) return NOTHING;
  let l = kept.get(worn);
  if (!l) kept.set(worn, (l = worn.filter((i) => WORN[i])));
  return l;
};
const nobody = (d: Duel) => !d.players.some((t) => hasWorn(t.hero.worn));
/** The older stacks go first when there are too many. */
function piled(active: Held[], a: Held, cap: number): Held[] {
  const mine = active.filter((o) => o.who === a.who && o.spell === a.spell && o.stat === a.stat);
  let over = mine.reduce((n, o) => n + Math.abs(o.value), 0) + Math.abs(a.value) - cap;
  const left = new Map<Held, number>();
  for (const o of [...mine].sort((x, y) => (x.turns < 0 ? 99 : x.turns) - (y.turns < 0 ? 99 : y.turns))) { if (over <= 1e-9) break; const cut = Math.min(over, Math.abs(o.value)); left.set(o, o.value - Math.sign(o.value) * cut); over -= cut; }
  // Those that end together are one.
  const twin = mine.find((o) => o.turns === a.turns);
  // The others stay as they are: many of them wait with no value of their own.
  const kept = active.flatMap((o) => { if (o !== twin && !left.has(o)) return [o]; const v = (left.get(o) ?? o.value) + (o === twin ? a.value : 0); return Math.abs(v) < 1e-9 ? [] : v === o.value ? [o] : [{ ...o, value: v }]; });
  return twin ? kept : [...kept, a];
}

/** Lets each item one wears do its part. */
function each(all: Duel, seat: Seat, roll: Roll, notes: Note[], f: (r: Rule, k: Kit) => void, /** Those that have something to do now: the others are not even asked. */ has: (r: Rule) => unknown): Duel {
  let d = all;
  for (const item of wearing(all, seat)) {
    if (!has(WORN[item])) continue;
    const u = unitOf(d, heroId(seat));
    if (!u || d.over !== null) break;
    const others = unitsOf(d).filter((x) => x.id !== u.id);
    const foes = others.filter((x) => x.side !== u.side);
    const deeds = d.deeds?.[seat] ?? FRESH;
    // What was used is told apart by item: its rank among them, then how many times.
    const mine = (l: number[]) => l.filter((x) => Math.floor(x / 10) === item).map((x) => x % 10);
    const note = (id: number, kind: Note["kind"], n: number) => { const x = unitOf(d, id); if (x && Math.round(n)) notes.push({ id, at: x.at, kind, n: Math.round(n), spell: -item, by: "turn" }); };
    const k: Kit = {
      get d() { return d; }, u, seat, level: u.atk.level ?? 200, deeds: { ...deeds, now: mine(deeds.now), once: mine(deeds.once) }, roll, first: d.turn === 1, foes, near: foes.filter((x) => dist(x.at, u.at) === 1), mates: others.filter((x) => x.side === u.side),
      give: (stat, value, turns, { cap = Infinity, to = u.id } = {}) => {
        if (Math.abs(value) < 1e-9) return;
        d = { ...d, active: piled(d.active, { who: to, seat, stat, value, turns, wait: 0, spell: -item, n: 0, firm: true }, cap) };
        if (stat === "ap" || stat === "mp") note(to, stat, value);
      },
      shield: (pct, turns = 1, cap) => { const n = Math.floor((pct * k.level) / 100); k.give("shield", n, turns, { cap: cap && (cap * k.level) / 100 }); note(u.id, "shield", n); },
      heal: (pct, to = u.id) => { const x = unitOf(d, to); if (!x || pct <= 0) return; const r = healIn(d, to, Math.floor((x.max * pct) / 100)); d = r.duel; note(to, "heal", r.n); },
      lose: (pct) => { const n = Math.floor((u.max * pct) / 100); d = { ...d, players: d.players.map((t, i) => (i === seat ? { ...t, hp: Math.max(1, t.hp - n) } : t)) }; notes.push({ id: u.id, at: u.at, kind: "hurt", n, spell: -item, by: "turn", own: true }); },
      use: (when, which) => { const now = d.deeds?.[seat] ?? FRESH; const n = which ?? mine(now[when]).length + 1; d = { ...d, deeds: { ...d.deeds, [seat]: { ...now, [when]: [...now[when], item * 10 + n] } } }; },
      drop: (stat) => { d = { ...d, active: d.active.filter((a) => !(a.who === u.id && a.spell === -item && a.stat === stat)) }; },
      poison: (base, el, turns, to, cap) => { const x = unitOf(d, to); const n = x && hit(base, el ?? bestElement(u.atk.chars), u.atk, { ...x.res, taken: 0 }); if (n) k.give("poison", n, turns, { cap: n * cap, to }); },
      shove: ({ id }, cells) => {
        const x = unitOf(d, id);
        if (!x || x.on !== null || x.mate?.creature.rooted || d.over !== null) return;
        const { end, crash } = shoveMe("push", cells, u.at, seenFrom(d, x));
        d = { ...d, players: placed(d, x, end) };
        if (end.sprung.length) { const r = blast(d, x, across(d, x.side), end.sprung, roll); d = r.duel; notes.push(...r.notes); }
        const n = x.side === u.side ? 0 : pushHit(crash, u.atk, x.res);
        if (n) { const r = suffer(d, id, n); d = r.duel; for (const p of r.parts) notes.push({ id: p.id, at: p.at, kind: "hurt", n: p.n, spell: -item, by: "turn" }); }
      },
      hop: () => {
        if (!roll || u.on !== null || u.is.rooted || u.is.fixed || u.is.grounded) return false;
        const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.min(3, Math.floor(roll() * 4))];
        const to = { x: u.at.x + dx, y: u.at.y + dy };
        if (!inside(to, d.field) || d.walls.has(key(to))) return false;
        const there = unitAt(d, to);
        if (there) {
          if (there.is.rooted || there.is.fixed || there.is.grounded || there.mate?.creature.still) return false;
          d = { ...d, players: alter(alter(d.players, u.id, (x) => ({ ...x, before: x.at, at: to })), there.id, (x) => ({ ...x, before: x.at, at: u.at })) };
          return true;
        }
        const end = stepTo("me", to, seenFrom(d, u));
        d = { ...d, players: placed(d, u, end) };
        if (end.sprung.length) { const r = blast(d, u, across(d, u.side), end.sprung, roll); d = r.duel; notes.push(...r.notes); }
        return true;
      },
      rest: (turn) => { const now = d.deeds?.[seat] ?? FRESH; d = { ...d, deeds: { ...d.deeds, [seat]: { ...now, rest: { ...now.rest, [item]: turn } } } }; },
      ready: (deeds.rest?.[item] ?? 0) <= d.turn,
    };
    f(WORN[item], k);
  }
  return d;
}
const did = (d: Duel, seat: Seat, f: (x: Deeds) => Partial<Deeds>): Duel => { const x = d.deeds?.[seat] ?? FRESH; return { ...d, deeds: { ...d.deeds, [seat]: { ...x, ...f(x) } } }; };
/** Looks at the life of everybody who wears something about it. In the training, a player whose life is no matter is as good as whole. */
function living(d: Duel, roll: Roll, notes: Note[]): Duel {
  return d.players.reduce((n, t, seat) => (!t.hero.safe && wearing(n, seat).some((i) => WORN[i].life) ? each(n, seat, roll, notes, (r, k) => r.life?.(k), (r) => r.life) : t.hero.safe && t.hero.worn?.includes(20358) && !n.active.some((a) => a.spell === -20358) ? each(n, seat, roll, notes, (r, k) => { if (r === WORN[20358]) k.give("finalDmg", 7, -1); }, (r) => r === WORN[20358]) : n), d);
}

/** The turn of a player begins, or ends. */
export function dawnIn(d: Duel, seat: Seat, roll: Roll): Told {
  if (nobody(d)) return { duel: d, notes: [] };
  const notes: Note[] = [];
  const safe = d.players[seat].hero.safe;
  const next = did(each(d, seat, roll, notes, (r, k) => { if (!(safe && r.life)) r.start?.(k); }, (r) => r.start), seat, () => ({ hurt: false, blows: 0, mp: 0, now: [] }));
  return { duel: living(next, roll, notes), notes };
}
export function duskIn(d: Duel, seat: Seat, roll: Roll): Told {
  if (nobody(d)) return { duel: d, notes: [] };
  const notes: Note[] = [];
  return { duel: living(each(d, seat, roll, notes, (r, k) => r.end?.(k), (r) => r.end), roll, notes), notes };
}
/** A cast went off. */
export function workedIn(d: Duel, b: Blow, roll: Roll): Told {
  if (nobody(d) || d.over !== null) return { duel: d, notes: [] };
  const notes: Note[] = [];
  const caster = unitOf(d, b.who);
  const sideAt = (id: number) => (unitOf(d, id) ?? b.dead.find((x) => x.id === id))?.side;
  let next = d;
  d.players.forEach((t, seat) => {
    const id = heroId(seat);
    if (!hasWorn(t.hero.worn) || t.hp <= 0) return;
    const on = b.who === id ? b.hurt.filter((h) => h.n > 0 && sideAt(h.id) !== sideOf(seat)) : [];
    const own = caster && caster.side !== sideOf(seat) ? b.hurt.find((h) => h.id === id) : undefined;
    if (on.length) next = did(next, seat, (x) => ({ blows: x.blows + 1 }));
    if (own) next = did(next, seat, (x) => ({ hurt: true, took: (x.took ?? 0) + 1 }));
    next = each(next, seat, roll, notes, (r, k) => { if (on.length) r.strike?.(k, b, on); if (own) r.struck?.(k, b, own); r.cast?.(k, b); }, (r) => (on.length && r.strike) || (own && r.struck) || r.cast);
  });
  return { duel: living(next, roll, notes), notes };
}
/** Somebody walked. */
export function walkedIn(d: Duel, who: number, cells: number, roll: Roll): Told {
  const u = unitOf(d, who);
  if (!u?.hero || !cells || !wearing(d, u.seat).length) return { duel: d, notes: [] };
  const notes: Note[] = [];
  const next = did(each(d, u.seat, roll, notes, (r, k) => r.walk?.(k, cells), (r) => r.walk), u.seat, (x) => ({ mp: x.mp + cells }));
  return { duel: living(next, roll, notes), notes };
}
