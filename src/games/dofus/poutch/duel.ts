import type { Buff, Hit } from "../spell-damage";
import { bonusOf, nextTurn, total } from "./bonus";
import { stack } from "./chain";
import { isGift } from "./vials";
import { elementOf, pushHit, spellHit, type Element, type Range3 } from "./damage";
import { answered, bounced, caught, crosses, gripIn, heldIn, homeHits, lanceIn, lanceNote, recalled } from "./duel-lance";
import { isState } from "../spell-damage";
import { AFTER, apply, blast, drain, filled, healIn, hurtIn, suffer, laidFor, roadsOf, tick, type Roll, type Told } from "./duel-effects";
import { across, alter, coverOf, crowd, foesOf, friendsOf, heroId, only, otherSide, placed, seenFrom, sideOf, unitAt, unitOf, unitsOf, worth, type Duel, type Event, type Ground, type Held, type Hero, type Hurt, type Mate, type Note, type Seat, type Side, type Team, type Unit } from "./duel-state";
import { BLED, CHASTISE, costOf } from "./blood";
import { bled, calmed, given, maimed, offered, paid } from "./duel-blood";
import { barred, besieged, exchanged, fencedOff, laidAt, shepherded, stirred, trespassed } from "./duel-feca";
import { ANYWHERE, DEFIANCE, MUSTER, SINGULAR } from "./feca";
import { bestial, herded, led, loosened, mourned, pledged, reborn, relayOf, unbound } from "./duel-osa";
import { COPY, GOBS, isBeast, isCall, MARTINET, movedBy, ON_ITS_OWN, RELAY, WHIPPED } from "./osa";
import { linesOn, lostIn, rubbed, rushed, sentenced, shared, stormed } from "./duel-marks";
import { gateOf, mayPass, wayFrom } from "./duel-portals";
import { aurasIn, crowdedOut, bearing, dueIn, fateOf, firedIn, heldUp, missing, openedIn, passedIn, ranIn, searedIn, softly, struckIn, turnedIn } from "./duel-script";
import { ivory, shaken } from "./duel-relics";
import { dawnIn, duskIn, walkedIn, workedIn } from "./duel-worn";
import { rankOf } from "./script";
import { dist, inZone, key, reach, same, TRAINING, type Cell, type Field, type Reach } from "./grid";
import { calledAfter, calledFirst, CRESCENT, DISC, lanceStops, onLanceOnly, type LanceWhy } from "./lance";
import { covers, play, stepTo, type Moved, type Sprung } from "./moves";
import { creatureSpellsOf, forSelf, gets, headsIn, isUsable, limitOf, type Limit, type SimSpell } from "./spells";
import { arrive, leave, nextRound, plan, slotsUsed, standing, type Ally, type Refused } from "./summons";

export * from "./duel-state";
export { laidFor, roadsOf } from "./duel-effects";
export { gripIn, heldIn, lanceIn } from "./duel-lance";

/** What a player can do in a duel: cast, walk, end its turn. Who is on the board: duel-state.ts. */
export type Why = Exclude<Reach, "ok"> | Limit | Refused | "nosim" | "state" | "noally" | "variant" | "trapped" | "glyph" | "grounded" | "fixed" | "rooted" | "disarmed" | LanceWhy | "taken" | "gob" | "mask" | "mute";

/** `taken`: the spell needs somebody on its cell. */
const CARRY = new Set(["carry", "throw"]);
/** Spells that work in a duel. */
export const usable = (s: SimSpell) => !!s.script || (isUsable(s) || SINGULAR.has(s.id) || ON_ITS_OWN.has(s.id) || !!s.lance || ((s.extras.length > 0 || s.glyphs.length > 0) && s.needs !== "evolved")) && !s.moves.some((m) => CARRY.has(m.kind));
/** The fight as one side knows it: without the traps of the other one, and with its hidden fighters where they were last seen, or beside when somebody stands there. */
export function veiled(d: Duel, side: Side): Duel {
  const known = d.traps.every((t) => sideOf(t.seat) === side) ? d : { ...d, traps: laidFor(d, side) };
  const away = foesOf(d, side).filter((u) => u.is.hidden && !same(u.last, u.at));
  return away.reduce((k, u) => {
    const free = (c: Cell) => !k.walls.has(key(c)) && !unitsOf(k).some((x) => x.id !== u.id && same(x.at, c));
    const at = free(u.last) ? u.last : [...k.field.cells].filter(free).sort((a, b) => dist(a, u.last) - dist(b, u.last))[0];
    return at ? { ...k, players: alter(k.players, u.id, (x) => ({ ...x, at })) } : k;
  }, known);
}
/** A hidden fighter was bumped into on the way to this cell: the other side now knows where it stands. */
export function bumped(d: Duel, who: number, to: Cell): Duel | null {
  const u = unitOf(d, who);
  const hidden = u ? foesOf(d, u.side).filter((x) => x.is.hidden && !same(x.last, x.at)) : [];
  if (!u || !hidden.length) return null;
  const near = [...hidden].sort((a, b) => dist(a.at, to) + dist(a.at, u.at) - dist(b.at, to) - dist(b.at, u.at))[0];
  return { ...d, players: alter(d.players, near.id, (x) => ({ ...x, last: x.at })) };
}
/** A spell only for oneself or one's own: not when it can also take something from an enemy. */
export const homeOnly = (s: SimSpell) => forSelf(s) && !(s.range.max > 0 && s.extras.some((e) => e.to & 48 && !(e.to & 14)));
/** The Lapino spell that changes what it can cast. */
const MUTATION = 25787;

export function newDuel({ heroes, cells, walls, field = TRAINING, first, roll = null }: { /** By seat, with their cells. */ heroes: Hero[]; cells: Cell[]; walls: ReadonlySet<string>; field?: Field; /** Who starts: the one with the most initiative unless said. */ first?: Seat; /** Draws what luck decides from the start. */ roll?: Roll }): Duel {
  const team = (_: Hero, i: number): Team => ({ hero: heroes[i], at: cells[i], before: null, hp: heroes[i].sheet.life, max: heroes[i].sheet.life, spent: { ap: 0, mp: 0 }, casts: [], mates: [] });
  // The two sides play in turns, the quickest of each first.
  const quick = [0, 1].map((side) => heroes.map((_, i) => i).filter((i) => sideOf(i) === side).sort((a, b) => (a === first ? -1 : b === first ? 1 : heroes[b].sheet.init - heroes[a].sheet.init)));
  const lead = first !== undefined ? sideOf(first) : heroes[quick[1][0]].sheet.init > heroes[quick[0][0]].sheet.init ? 1 : 0;
  const order = quick[lead].flatMap((s, i) => [s, ...quick[1 - lead].slice(i, i + 1)]);
  const fight = openedIn({ field, walls, players: heroes.map(team), active: [], traps: [], grounds: [], turn: 1, playing: order[0], order, last: 0, out: [], over: null }, roll);
  return dawnIn(fight, fight.playing, roll).duel;
}

export const roomOf = (d: Duel, seat: Seat) => d.players[seat].hero.sheet.summons + total(bonusOf(d.active, heroId(seat)), "summons") - slotsUsed(d.players[seat].mates);
export const costIn = (d: Duel, u: Unit, s: SimSpell) => s.ap + (s.summon?.dearer && !s.script ? d.players[u.seat].mates.filter((a) => a.creature.id === s.summon!.rows[0].id).length : 0) - (isCall(s.id) && d.active.some((a) => a.stat === "cortege" && a.who === u.id && a.wait === 0) ? 1 : 0);
export const maxRange = (d: Duel, u: Unit, spell: SimSpell) => { const s = heldIn(d, u, spell); return Math.max(s.range.min, s.range.max + (s.rangeBoost ? u.range : 0) + total(bonusOf(d.active, u.id), "reach", s.id)); };
export function reachIn(d: Duel, u: Unit, spell: SimSpell, c: Cell): Reach {
  const s = heldIn(d, u, spell);
  // Only the Lance is within reach, wherever it lies; or oneself, for Jormun.
  if (onLanceOnly(s, gripIn(d, u)) || (s.lance?.use === "home" && !same(c, u.at) && lanceIn(d, u.seat))) { const l = lanceIn(d, u.seat); if (!l || !same(l.at, c)) return "range"; }
  if (same(c, u.at) && s.range.min === 0) return "ok";
  if (d.walls.has(key(c))) return "sight";
  return reach({ ...s.range, max: maxRange(d, u, s) }, u.at, c, crowd(d, u.id));
}
/** Who a hit reaches: only the other side. */
const struck = (hits: Hit[], from: Cell, aim: Cell, c: Cell) => hits.filter((h) => inZone(h.shape, h.p1, h.p2, from, aim, c));
const within = (z: Buff["zone"], from: Cell, aim: Cell, c: Cell) => !z || inZone(z.shape, z.p1, z.p2, from, aim, c);
/** What a summoning spell puts on this cell, once everybody stands where `d` says. */
export const birthsIn = (d: Duel, u: Unit, s: SimSpell, aim: Cell) =>
  // Aimed at the Lance where it lies: it stays there, or comes back.
  s.summon && !(s.lance && lanceIn(d, u.seat) && same(lanceIn(d, u.seat)!.at, aim)) && plan(s.summon.rows, u.at, aim, standing(d.players[u.seat].mates, d.turn), (c) => d.walls.has(key(c)) || !!unitAt(d, c), roomOf(d, u.seat), d.field);

/** Why this limit stops the spell, whatever the cell: AP, casts of the turn, cooldown, or its variant already played. */
export function limitIn(d: Duel, u: Unit, s: SimSpell, on: number | null = null): Why | null {
  if (!usable(s)) return "nosim";
  if (s.weapon && u.is.disarmed) return "disarmed";
  if (GOBS[s.id] && d.players[u.seat].mates.some((m) => m.creature.id === GOBS[s.id])) return "gob";
  const stops = lanceStops(s, gripIn(d, u));
  if (stops) return stops;
  if (d.active.some((a) => a.who === u.id && a.stat === "mute" && a.value > 0 && a.wait === 0 && !bearing(a, s))) return "mute";
  if (missing(d, u, s)) return "mask";
  const no = !s.script && s.barred.find((k) => u.is[k]);
  if (no) return no as "grounded";
  if (!s.script && s.needs && (s.needs === "changed") !== !!u.mate?.changed) return "state";
  if (s.elemental && u.casts.some((c) => c.turn === d.turn && c.spell !== s.id && u.spells.find((x) => x.id === c.spell)?.elemental)) return "glyph";
  // A fighter has a spell or its variant, never both.
  if (u.casts.some((c) => { const o = c.spell !== s.id && u.spells.find((x) => x.id === c.spell); return o && (o.variantOf === s.id || s.variantOf === o.id || (o.lineage && s.lineage)); })) return "variant";
  return limitOf(s, { ap: u.ap, turn: d.turn, casts: u.casts.some((c) => c.spell === s.id) ? u.casts.map((c) => ({ ...c, onTarget: on !== null && c.on === on })) : [], onTarget: on !== null }, costIn(d, u, s));
}
/** Why a cast on this cell is refused, or null. */
export function refusalIn(d: Duel, who: number, spell: SimSpell, c: Cell): Why | null {
  const u = unitOf(d, who);
  if (!u) return "nosim";
  const s = heldIn(d, u, spell);
  const lance = s.lance ? lanceIn(d, u.seat) : undefined;
  const gate = gateOf(d, u, s, c);
  const there = unitAt(d, gate?.aim ?? c);
  const lim = limitIn(d, u, s, there?.id ?? null);
  if (lim) return lim;
  if (onLanceOnly(s, gripIn(d, u)) && !(lance && same(lance.at, c))) return "lanceAim";
  if (s.lance?.use === "home" && !same(c, u.at) && lance && !same(lance.at, c)) return "lanceAim";
  const r = reachIn(d, u, spell, c);
  if (r !== "ok") return r;
  if (s.script) {
    if (s.takenCell && !there) return "taken";
    if (s.trap && laidFor(d, u.side).some((t) => same(t.at, c))) return "trapped";
    if (rankOf(s.id)?.bare && d.portals?.some((p) => same(p.at, c))) return "trapped";
    return crowdedOut(d, u, s, gate?.aim ?? c, roomOf(d, u.seat));
  }
  if (s.lance) {
    // The Lance itself leaves its cell when it is called back first.
    const back = there && there.id === lance?.n && calledFirst(s, gripIn(d, u));
    if (s.freeCell && there && !back) return "occupied";
    if (s.takenCell && (!there || back)) return "taken";
    if (s.lance.use === "fetch" && gripIn(d, u) !== "ground" && there && !back) return "occupied";
  } else if (s.status === "summon") {
    const b = birthsIn(d, u, s, c);
    // The rest of the spell works on whoever stands there.
    const foes = ANYWHERE.get(s.id);
    if (b === null && !(there && (there.side === u.side ? foes !== undefined || s.extras.length > 0 : foes))) return "occupied";
    if (typeof b === "string") return b;
  }
  if (s.id === RELAY && !(there && (there.id === who ? relayOf(d, u.seat) : there.mate && there.seat === u.seat))) return "noally";
  if (s.id === COPY && !(there?.mate && there.seat === u.seat && isBeast(there.mate.creature))) return "noally";
  if (s.id === MUSTER && (!there || there.id === who || there.side !== u.side)) return "noally";
  // A trap needs a cell with nobody on it, nor another trap one knows of.
  if (s.trap) { if (there) return "occupied"; if (laidFor(d, u.side).some((t) => same(t.at, c))) return "trapped"; }
  if (s.status === "gift" && !s.extras.length && !friendsOf(d, u.side).some((b) => b.id !== who && s.gifts.some((g) => within(g.zone, u.at, c, b.at)))) return "noally";
  // A jump needs a free cell, unless the spell does something else with whoever stands there.
  if (there && there.id !== who && s.moves.some((m) => m.kind === "jump" && m.shape !== 108) && !s.moves.some((m) => m.kind === "swap" || m.kind === "mirror")) return "occupied";
  return null;
}

/** The board once the Lance has been called back, or laid, before the spell goes off. */
function readied(d: Duel, u: Unit, spell: SimSpell, aim: Cell): { d: Duel; s: SimSpell; u: Unit; notes: Note[] } {
  if (BLED.has(spell.id)) {
    // The life given up makes the pain that this very spell is worth.
    const s = heldIn(d, u, spell);
    if (s.id === CHASTISE) return { d, s, u, notes: [] };
    const r = paid(d, u, spell);
    return { d: r.duel, s, u: unitOf(r.duel, u.id) ?? u, notes: r.notes };
  }
  if (!spell.lance) return { d, s: movedBy(heldIn(d, u, spell), !!unitAt(d, aim)?.mate), u, notes: [] };
  const s = heldIn(d, u, spell);
  const held = calledFirst(s, gripIn(d, u)) ? recalled(d, u.seat) : d;
  return { d: s.lance!.first ? (born(held, held, u, s, aim)?.duel ?? held) : held, s, u, notes: [] };
}
/** Puts on the board what a spell summons. `d`: the fight when it was cast. */
function born(d: Duel, next: Duel, u: Unit, s: SimSpell, aim: Cell): { duel: Duel; list: Mate[] } | null {
  const b = s.summon ? birthsIn(next, u, s, aim) : null;
  if (!b || typeof b === "string") return null;
  const t = next.players[u.seat];
  const list = whole(t, arrive(t.mates, b, { spell: s.id, turn: d.turn, bonus: bonusOf(d.active, heroId(u.seat)), summoning: s.summon!, last: next.last }));
  return { duel: { ...next, last: Math.max(next.last, ...list.map((m) => m.n)), players: next.players.map((x, i) => (i === u.seat ? { ...x, mates: list } : x)) }, list };
}

export type Struck = { id: number; at: Cell; away: number; melee: boolean; normal: Range3 | null; hard: Range3 | null; steals: number; push: number; el: Element | null };
export type Strike = { hits: Struck[]; end: Moved | null; crashes: Moved["crashes"]; crit: number };
const critOf = (u: Unit, s: SimSpell) => (rankOf(s.id)?.crit || s.crit.length ? Math.max(0, Math.min(100, s.critChance + u.crit)) / 100 : 0);
/** The same for a spell played line by line: tried out at its least and at its most, critical apart. */
function previewed(d: Duel, u: Unit, s: SimSpell, aim: Cell): Strike {
  const crit = critOf(u, s);
  const tries = [[0, false], [0.9999, false], ...(crit ? [[0, true], [0.9999, true]] : [])].map(([n, hard]) => ranIn(d, u.id, s.id, aim, hard as boolean, 0, () => n as number).hurt.filter((h) => unitOf(d, h.id)));
  const of = (i: number, id: number) => { const h = tries[i]?.find((x) => x.id === id); return h ? h.n - h.push : 0; };
  const hits = [...new Set(tries.flat().map((h) => h.id))].map((id): Struck => {
    const x = unitOf(d, id)!;
    const range = (a: number, b: number): Range3 => { const [min, max] = [Math.min(of(a, id), of(b, id)), Math.max(of(a, id), of(b, id))]; return { min, max, avg: Math.round((min + max) / 2) }; };
    return { id, at: x.at, away: dist(aim, x.at), melee: dist(u.at, x.at) <= 1, normal: range(0, 1), hard: crit ? range(2, 3) : null, steals: 0, push: tries[1].find((h) => h.id === id)?.push ?? 0, el: null };
  });
  return { hits, end: null, crashes: [], crit };
}

/** The cells of push somebody takes: its own push cut short, and its share of those it stopped. The caster is counted apart. */
export const crashOn = (end: Moved | null, id: number | "me", facing: number) => {
  const own = (end?.crashes ?? []).filter((x) => (x.who === "dummy" ? facing : x.who) === id);
  return (own.find((x) => !x.lined)?.cells ?? 0) + own.reduce((n, x) => n + (x.lined ? x.cells : 0), 0);
};

/** What a cast on `aim` would deal to each fighter it reaches, from the least to the most, and where everybody would end up. */
export function strikeIn(all: Duel, caster: Unit, spell: SimSpell, aim: Cell): Strike {
  if (spell.script) return previewed(all, caster, heldIn(all, caster, spell), aim);
  const { d, s, u } = readied(all, caster, spell, aim);
  const lance = s.lance ? (lanceIn(d, u.seat)?.at ?? null) : null;
  const seen = { ...seenFrom(d, u), ...(lance && !s.lance!.first ? { pullTo: lance } : {}) };
  // A caster who jumps in before the damage strikes from beside the target.
  const early = s.moves.filter((m) => m.before);
  const first = early.length ? play(early, seen, aim) : null;
  const end = s.moves.length ? play(s.moves, seen, aim) : null;
  const facing = heroId(across(d, u.side));
  const from = first?.me ?? u.at;
  const base = total(bonusOf(d.active, u.id), "base", s.id) + headsIn(s, u.at, aim, foesOf(d, u.side).map((x) => x.at), friendsOf(d, u.side).map((x) => x.at));
  const mp = u.full.mp > 0 ? Math.min(1, u.mp / u.full.mp) : 0;
  const next = s.lance?.bounce ? bounced(foesOf(d, u.side), aim, s.lance.bounce) : undefined;
  // Most blows of the game do not choose: an ally in the zone takes them too.
  // A push hurts whoever it throws or crushes, friends included.
  const hits = [...foesOf(d, u.side), ...friendsOf(d, u.side).filter((f) => s.reach === "all" || f.id !== u.id)].flatMap((f) => {
    const reached = (hits: Hit[]) => (s.lance?.line ? homeHits(s, hits, u.at, aim, lance, f.at) : f.id === next?.id ? hits : struck(hits, u.at, aim, f.at));
    const lines = f.side === u.side && s.reach === "foes" ? [] : reached((!f.hero && s.onSummons?.hits) || s.hits);
    const cells = crashOn(end, f.id, facing);
    if (!lines.length && !cells) return [];
    const now = f.id === u.id ? from : first ? (f.id === facing ? first.dummy : (first.allies.find((a) => a.n === f.id)?.at ?? f.at)) : f.at;
    const by = { melee: dist(from, now) <= 1, weapon: !!s.weapon, away: f.id === next?.id ? 0 : s.lance?.line && lance && same(aim, u.at) ? Math.min(dist(aim, f.at), dist(lance, f.at)) : dist(aim, f.at), base, mp };
    const hard = reached((!f.hero && s.onSummons?.crit) || s.crit);
    const kept = 1 - (by.melee ? f.guard.melee : f.guard.ranged) / 100;
    const deal = (l: Hit[], crit: boolean) => {
      const r = spellHit(l, s.status === "random", u.atk, f.res, { ...by, crit });
      const less = (n: number) => (u.is.peaceful ? 0 : Math.max(0, Math.floor(n * kept) - (crit ? f.critRes : 0)));
      const soft = (n: number) => ivory(d, f.id, u.side, softly(d, f, less(n), { by: u.id, melee: by.melee, el: lines[0] ? elementOf(lines[0].el, u.atk.chars) : null, weapon: !!s.weapon }), u.id);
      return r && { min: soft(r.min), avg: soft(r.avg), max: soft(r.max) };
    };
    const steals = lines.filter((h) => h.kind === "steal").length / Math.max(1, lines.length);
    return [{ id: f.id, at: f.at, away: by.away, melee: by.melee, normal: deal(lines, false), hard: hard.length ? deal(hard, true) : null, steals, push: u.is.peaceful || (f.guard.melee >= 100 && f.guard.ranged >= 100) ? 0 : ivory(d, f.id, u.side, pushHit(cells, u.atk, f.res), u.id), el: lines[0] ? elementOf(lines[0].el, u.atk.chars) : null }];
  });
  return { hits, end, crashes: end?.crashes ?? [], crit: s.crit.length ? Math.max(0, Math.min(100, s.critChance + u.crit)) / 100 : 0 };
}

/** Those with no life left go, a tree comes back where its doll stood, and a side loses when its last player falls. Who falls takes along its summons, its traps, its glyphs and the bonuses it gave. */
function bury(d: Duel): { duel: Duel; gone: number[] } {
  const gone = d.players.flatMap((t) => t.mates.filter((m) => m.hp <= 0).map((m) => m.n));
  // Who fell before has nothing left on the board.
  const down = d.players.flatMap((t, i) => (t.hp <= 0 && !d.out.includes(i) ? [i] : []));
  if (!gone.length && !down.length) return { duel: d, gone };
  const out = [...d.out, ...down];
  const beaten = ([0, 1] as const).find((side) => d.players.every((_, i) => sideOf(i) !== side || out.includes(i)));
  const players = d.players.map((t, i) => (down.includes(i) ? { ...t, mates: [] } : gone.length ? { ...t, mates: whole(t, leave(t.mates, gone)) } : t));
  const by = <T extends { seat: Seat; from?: number }>(l: T[]) => (down.length || l.some((x) => x.from && gone.includes(x.from)) ? l.filter((x) => !down.includes(x.seat) && !(x.from && gone.includes(x.from))) : l);
  // The last blow of the fight leaves the board as it is.
  const left = beaten === undefined ? { players, active: by(d.active), traps: by(d.traps), grounds: by(d.grounds), ...(d.portals ? { portals: by(d.portals) } : {}) } : { players: gone.length ? d.players.map((t) => ({ ...t, mates: whole(t, leave(t.mates, gone)) })) : d.players };
  return { duel: filled(d, tidied({ ...d, ...left, out, over: beaten === undefined ? d.over : otherSide(beaten) })), gone: [...gone, ...down.map(heroId)] };
}
/** Whoever has just been hidden was last seen where it stood before. */
function noted(before: Duel, after: Duel): Duel {
  if (!after.active.some((a) => a.stat === "hidden") && !after.grounds.some((g) => g.extras.some((e) => e.kind === "hidden"))) return after;
  return unitsOf(after).reduce((d, u) => { const was = unitOf(before, u.id); return !u.is.hidden || was?.is.hidden ? d : { ...d, players: alter(d.players, u.id, (x) => ({ ...x, last: was?.at ?? u.at })) }; }, after);
}
/** Without the bonuses of those who left. */
function tidied(d: Duel): Duel {
  const still = new Set(d.players.flatMap((t, i) => [heroId(i), ...t.mates.map((m) => m.n)]));
  if (d.grounds.some((g) => g.of !== undefined && !still.has(g.of))) d = { ...d, grounds: d.grounds.filter((g) => g.of === undefined || still.has(g.of)) };
  return d.active.every((a) => still.has(a.who)) ? d : { ...d, active: d.active.filter((a) => still.has(a.who)) };
}

/**
 * Casts a spell that `refusalIn` allows. `roll` draws a number from 0 to 1 (critical hit, then damage); without it everything is worth
 * its average, which is how the computer thinks ahead.
 */
export function castIn(all: Duel, who: number, spell: SimSpell, aim: Cell, roll: Roll): { duel: Duel; event: Event } {
  const caster = unitOf(all, who)!;
  const scripted = !!spell.script;
  const { hits, end, crashes, crit: chance }: Strike = scripted ? { hits: [], end: null, crashes: [], crit: critOf(caster, heldIn(all, caster, spell)) } : strikeIn(all, caster, spell, aim);
  const grip = spell.lance ? gripIn(all, caster) : null;
  const { d, s, u, notes: spent } = readied(all, caster, spell, aim);
  const crit = !!roll && chance > 0 && roll() < chance;
  const fate = fateOf(d, who);
  const luck = roll?.() ?? 0.5;
  const cost = costIn(d, u, s);
  const gate = scripted ? gateOf(all, caster, spell, aim) : null;
  const on = unitAt(all, gate?.aim ?? aim)?.id ?? null;
  const inside = (b: Buff, c: Cell) => within(b.zone, u.at, aim, c);
  let gave = scripted ? [] : [...s.buffs, ...s.gifts].flatMap((b, n) => (b.on === "target" ? foesOf(d, u.side).filter((f) => inside(b, f.at)).map((f) => f.id)
    : gets(s, b, who, friendsOf(d, u.side).filter((x) => inside(b, x.at)).map((x) => x.id)))
    .map((to): Held => ({ who: to, seat: u.seat, stat: b.stat, value: b.stat === "crit" ? Math.min(100, b.min) : b.min, turns: b.duration, wait: b.delay, spell: s.id, n, ...(b.spell ? { of: b.spell } : {}), ...(s.firm.includes(b.stat) ? { firm: true as const } : {}), ...(b.on === "target" && s.once ? { once: true } : {}) })));

  let next: Duel = { ...d, players: alter(end ? placed(d, u, end) : d.players, who, (x) => ({ ...x, spent: { ...x.spent, ap: x.spent.ap + cost }, casts: [...x.casts, { spell: s.id, turn: d.turn, on }], /* A cast is seen, wherever it comes from. */ ...(u.is.hidden ? { last: u.at } : {}) })) };
  let healed = 0;
  let dealt = 0;
  let hurt = hits.flatMap((h): Hurt[] => {
    const r = crit ? h.hard : h.normal;
    const n = !r ? 0 : fate ? (fate > 0 ? r.max : r.min) : roll ? Math.min(r.max, r.min + Math.floor(luck * (r.max - r.min + 1))) : r.avg + (h.hard ? (h.hard.avg - r.avg) * chance : 0);
    healed += (n * h.steals) / 2;
    dealt += n;
    const to = coverOf(next, h.id);
    const blow = suffer(next, to, n + h.push);
    next = blow.duel;
    return blow.parts.map((p, i) => ({ id: p.id, at: p.id === h.id ? h.at : p.at, n: p.n, push: i ? 0 : Math.min(h.push, p.n), soak: p.soak }));
  }).filter((h) => h.n > 0).reduce<Hurt[]>((l, h) => { const i = l.findIndex((o) => o.id === h.id); return i < 0 ? [...l, h] : l.map((o, j) => (j === i ? { ...o, n: o.n + h.n, push: o.push + h.push, soak: o.soak + h.soak } : o)); }, []);
  const ran = scripted ? ranIn(next, who, s.id, aim, crit, chance, roll, gate) : null;
  if (ran) {
    next = ran.duel;
    hurt = ran.hurt;
    healed = ran.healed * 2;
    gave = ran.gave.filter((a) => !["shield", "ap", "mp"].includes(a.stat));
    hits.push(...hurt.map((h): Struck => ({ id: h.id, at: h.at, away: 0, melee: ran.melee.has(h.id), normal: null, hard: null, steals: 0, push: h.push, el: ran.el })));
    crashes.push(...hurt.filter((h) => h.push > 0).map((h) => ({ who: h.id === heroId(across(d, u.side)) ? ("dummy" as const) : h.id === who ? ("me" as const) : h.id, cells: 1 })));
  }
  const spill = stormed(next, u, s, aim, crit, roll);
  next = spill.duel;
  if (ran) healed = ran.healed;
  else if (healed) { const r = healIn(next, who, healed); next = r.duel; healed = r.n; }
  if (s.id === MUTATION) next = { ...next, players: next.players.map((t) => ({ ...t, mates: t.mates.map((m) => (m.n === who ? { ...m, changed: true as const } : m)) })) };
  const hit = new Set(hurt.map((h) => h.id));
  next = { ...next, active: ran ? only(next.active, (a) => !(a.once && hit.has(a.who))) : stack(only(next.active, (a) => !(a.once && hit.has(a.who))), gave, s) };
  const notes: Note[] = [...spent, ...(ran?.notes ?? []), ...spill.notes];
  const then = (r: Told) => { next = r.duel; notes.push(...r.notes); };
  // Its own way back stopped short, or somebody thrown against it: the caster takes its own push.
  const bumped = pushHit(crashOn(end, "me", heroId(across(d, u.side))), u.atk, u.res);
  if (bumped) then({ duel: hurtIn(next, who, bumped).duel, notes: [{ id: who, at: end!.me, kind: "hurt", n: bumped, spell: s.id, by: "spell" }] });
  if (end?.sprung.length) then(blast(next, u, across(d, u.side), end.sprung, roll));
  if (s.extras.length && !ran) then(apply(next, u, s, s.id === DEFIANCE ? besieged(d, u, s, aim) : linesOn(d, u, s, aim), { from: u.at, aim: s.lance?.eclipse ? u.at : aim, where: unitsOf(d), dealt }, roll));
  // The marks of a Forgelance: whoever strikes its bearer, or pushes it against an obstacle.
  const facing = heroId(across(d, u.side));
  if (hits.length) then(answered(next, who, hurt.filter((h) => h.n > h.push).map((h) => ({ id: h.id, melee: !!hits.find((x) => x.id === h.id)?.melee })), crashes.map((x) => (x.who === "me" ? who : x.who === "dummy" ? facing : x.who)), roll));
  // Those who bear waiting lines feel the blows of any spell.
  if (!ran) then(struckIn(next, hurt.map((h) => { const x = hits.find((o) => o.id === h.id); return { id: h.id, n: h.n, soak: h.soak, by: who, melee: !!x?.melee, el: x?.el ?? null, push: h.push >= h.n, weapon: !!s.weapon }; }), roll));
  next = stirred(all, next, hurt.map((h) => ({ id: h.id, melee: hits.find((x) => x.id === h.id)?.melee })));
  next = rubbed(next, who, hurt.filter((h) => h.n > h.push).map((h) => h.id));
  then(shared(all, next, [...hurt.filter((h) => h.id !== who), ...lostIn(notes)]));
  if (s.id === CHASTISE) then(given(next, u, costOf(s), s.id));
  then(offered(next, u, s, aim));
  then(bled(all, next, [...hurt.map((h) => ({ id: h.id, n: h.n, by: who, melee: hits.find((x) => x.id === h.id)?.melee })), ...lostIn(notes)]));
  if (s.lance?.eclipse) next = { ...next, later: [...(next.later ?? []), { seat: u.seat, at: aim, spell: s.id }] };
  if (s.lance?.circle) {
    const { circle } = s.lance;
    next = { ...next, last: next.last + 1, grounds: [...next.grounds.filter((g) => g.seat !== u.seat || g.spell !== s.id), { when: "aura", turns: 1, zone: circle.zone, hits: [], extras: [], n: next.last + 1, seat: u.seat, spell: s.id, at: u.at, edge: { ...circle, done: [] } }] };
    // It ends the turn: nothing is left to spend.
    const spent = unitOf(next, who)!;
    next = { ...next, players: alter(next.players, who, (x) => ({ ...x, spent: { ap: x.spent.ap + Math.max(0, spent.ap), mp: x.spent.mp + Math.max(0, spent.mp) } })) };
  }
  if (next.grounds.length) { next = exchanged(all, next); then(trespassed(all, next, roll)); then(caught(all, next, roll)); }
  if (s.trap && !ran) next = { ...next, last: next.last + 1, traps: [...next.traps, { n: next.last + 1, spell: s.id, at: aim, kind: s.trap, seat: u.seat }] };
  // Cast again, a glyph takes the place of the one before.
  const spot = ran ? null : laidAt(d, u, s, aim);
  if (s.glyphs.length && spot) next = { ...next, last: next.last + s.glyphs.length, grounds: [...next.grounds.filter((g) => g.seat !== u.seat || g.spell !== s.id), ...s.glyphs.map((g, i): Ground => ({ ...g, n: next.last + 1 + i, seat: u.seat, spell: s.id, at: spot }))] };

  const change = (seat: Seat, f: (l: Mate[]) => Mate[]) => { next = { ...next, players: next.players.map((t, i) => (i === seat ? { ...t, mates: f(t.mates) } : t)) }; };
  const before = new Set(unitsOf(all).map((x) => x.id));
  const { duel, gone } = bury(next);
  next = duel;
  if (calledAfter(s, grip, lanceIn(all, u.seat)?.at ?? null, aim)) next = recalled(next, u.seat);
  // Aimed at where it lies, it is not thrown again.
  const there = grip === "ground" && lanceIn(all, u.seat);
  const came = ran || s.lance?.first || (there && same(there.at, aim)) ? null : born(d, next, { ...u, at: end?.me ?? u.at }, s, aim);
  if (came) next = came.duel;
  if (next.over === null) then(herded(next, unitOf(next, who) ?? u, s, aim));
  const pledge = next.over === null && u.hero ? pledged(next, u, s, bestial(all, u.seat)) : null;
  if (pledge) { then(pledge); gone.push(...pledge.dead); }
  const fresh = next.players[u.seat].mates.filter((m) => !before.has(m.n)).map((m) => m.n);
  if (next.over === null) then(shepherded(d, next, u, s, aim, fresh, roll));
  if (s.lance && next.over === null) {
    const [was, now] = [lanceIn(all, u.seat), lanceIn(next, u.seat)];
    if (now && now.n !== was?.n) notes.push(lanceNote(next, u.seat, "lanceLaid", s.id));
    else if (was && !now) notes.push(lanceNote(next, u.seat, "lanceBack", s.id));
  }
  if (s.id === MARTINET && next.over === null) { const r = whipped(next, u, on, roll); then(r); gone.push(...r.dead); }
  if (s.dies && !ran) change(u.seat, (l) => whole(next.players[u.seat], leave(l, [who])));
  then(heldUp(all, next, roll));
  then(aurasIn(all, next, roll));
  then(searedIn(all, next, roll));
  if (!ran) {
    for (const h of hurt) if (h.push > 0) then(shaken(next, h.id, u.side, "crash"));
    const kinds = s.moves.map((m) => m.kind);
    if (end) for (const x of foesOf(all, u.side)) { const to = x.id === facing ? end.dummy : end.allies.find((a) => a.n === x.id)?.at; if (to && !same(to, x.at)) then(shaken(next, x.id, u.side, kinds.some((k) => k === "push" || k === "pull" || k === "pushTo") ? "shift" : kinds.includes("carry") ? "carry" : "port")); }
  }
  const jumped = !ran && s.moves.some((m) => ["jump", "swap", "mirror", "mirrorTarget", "mirrorCenter", "back"].includes(m.kind));
  const ported = ran ? [...ran.ported] : jumped ? unitsOf(next).filter((x) => { const was = unitOf(all, x.id)?.at; return was && !same(was, x.at); }).map((x) => x.id) : [];
  if (next.over === null) then(workedIn(next, { ported, who, was: all, crit: roll ? Number(crit) : chance, dead: unitsOf(all).filter((x) => gone.includes(x.id)), notes: [...notes],
    hurt: hurt.map((h) => { const x = hits.find((o) => o.id === h.id); return { id: h.id, n: h.n, push: h.push, melee: h.n > h.push && !!x?.melee, ranged: h.n > h.push && !x?.melee, el: x?.el ?? null }; }) }, roll));
  // What an item sends back, or a creature that bursts, may bring somebody down.
  if (next.over === null && next.players.some((t, i) => (t.hp <= 0 && !next.out.includes(i)) || t.mates.some((m) => m.hp <= 0))) { const more = bury(next); next = more.duel; gone.push(...more.gone); }
  next = mourned(all, loosened(all, calmed(noted(all, tidied(next)))));
  // What the notes do not tell: erosion, range, resistances, poisons to come.
  const told = new Set(all.active);
  const lasting = ran ? [] : next.active.filter((a) => (a.spell === s.id || isGift(a.spell)) && a.n >= AFTER && !told.has(a) && !isState(a.stat) && (a.wait > 0 || !["shield", "ap", "mp"].includes(a.stat)));
  return {
    duel: next,
    event: {
      who, spell: s, from: u.at, aim, el: hits.find((h) => h.el)?.el ?? null, ap: cost, crit, melee: hits.some((h) => h.melee), hurt, healed: Math.floor(healed), born: fresh, gave: [...gave, ...lasting], dead: gone, notes, sprung: end?.sprung ?? [], laid: !!s.trap || !!ran?.laid || next.grounds.some((g) => g.spell === s.id && !all.grounds.some((o) => o.n === g.n)),
      moved: ((!!end && !same(end.me, u.at)) || unitsOf(all).some((x) => { const y = unitOf(next, x.id); return !!y && !same(x.at, y.at); })),
    },
  };
}

/** Martinet: every creature within reach plays its own attack on the target, for nothing and half as strong. */
function whipped(d: Duel, u: Unit, on: number | null, roll: Roll): Told & { dead: number[] } {
  let next = d;
  const notes: Note[] = [];
  const dead: number[] = [];
  for (const { id } of unitsOf(d).filter((x) => x.seat === u.seat && !!x.mate && isBeast(x.mate.creature))) {
    const [x, target] = [unitOf(next, id), on === null ? undefined : unitOf(next, on)];
    const s = x?.spells.find((o) => o.id === WHIPPED[x.mate!.creature.id]);
    if (!x || !target || !s || target.id === id || next.over !== null) continue;
    const free: SimSpell = { ...s, ap: 0, perTurn: null, perTarget: null, cooldown: 0 };
    if (refusalIn(next, id, free, target.at) !== null) continue;
    const weak = (["finalDmg", "finalHeal"] as const).map((stat, n): Held => ({ who: id, seat: u.seat, stat, value: -50, turns: 1, wait: 0, spell: MARTINET, n: 4 * AFTER + n }));
    const r = castIn({ ...next, active: [...next.active, ...weak] }, id, free, target.at, roll);
    // Its casts of the turn stay as they were.
    next = { ...r.duel, active: r.duel.active.filter((a) => a.spell !== MARTINET || a.n < 4 * AFTER), players: alter(r.duel.players, id, (m) => ({ ...m, casts: x.casts })) };
    notes.push(...r.event.hurt.map((h): Note => ({ id: h.id, at: h.at, kind: "hurt", n: h.n, spell: s.id, by: "spell" })), ...(r.event.healed ? [{ id, at: x.at, kind: "heal" as const, n: r.event.healed, spell: s.id, by: "spell" as const }] : []), ...r.event.notes);
    dead.push(...r.event.dead);
  }
  return { duel: next, notes, dead };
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
  for (let s: typeof stop | undefined = stop; s && s.from !== null; s = roads.get(s.from)) if (d.traps.some((t) => covers(t, s!.c)) || (d.portals?.length && mayPass(d, u, s.c) && wayFrom(d, s.c, who)) || (d.grounds.some((g) => g.edge || g.fence) && roads.has(s.from) && (crosses(d, u, roads.get(s.from)!.c, s.c) || barred(d, u, roads.get(s.from)!.c, s.c)))) stop = s;
  // Whoever has something waiting for the MP it uses goes one cell at a time.
  const heavy = d.active.some((a) => a.who === who && a.stat === "hook" && a.wait === 0 && a.hook!.line.on!.some((x) => x === "CCMPARR" || x === "CMPARR"));
  if (heavy && stop.cells > 1) {
    const path: Cell[] = [];
    for (let s: typeof stop | undefined = stop; s && s.from !== null; s = roads.get(s.from)) path.unshift(s.c);
    let all: ReturnType<typeof walkIn> = null;
    for (const c of path) {
      const r = walkIn(all?.duel ?? d, who, c, roll);
      if (!r) break;
      all = all ? { ...r, notes: [...all.notes, ...r.notes], mp: all.mp + r.mp, ap: all.ap + r.ap, held: all.held + r.held, sprung: [...all.sprung, ...r.sprung], dead: [...all.dead, ...r.dead] } : r;
      const x = unitOf(r.duel, who);
      if (!x || !same(x.at, c) || r.duel.over !== null) break;
    }
    return all;
  }
  const { c, n, ap, cells } = stop;
  const end = stepTo("me", c, seenFrom(d, u));
  const walked: Duel = heldUp(d, { ...d, players: alter(placed(d, u, end), who, (x) => ({ ...x, spent: { ap: x.spent.ap + ap, mp: x.spent.mp + n } })) }, roll).duel;
  const burst = end.sprung.length ? blast(walked, u, across(d, u.side), end.sprung, roll) : { duel: walked, notes: [] };
  const soaked = d.grounds.length ? drain(burst.duel, who, roll, u.at) : { duel: burst.duel, notes: [] };
  const fenced = trespassed(d, exchanged(d, soaked.duel), roll);
  const drawn = caught(d, fenced.duel, roll);
  // Whoever holds back the one who leaves may be waiting for that.
  if (n > cells || ap) { const holders = unitsOf(d).filter((x) => x.side !== u.side && x.on === null && dist(x.at, u.at) === 1).map((x) => ({ id: x.id, names: ["CT"], source: who })); const r = firedIn(drawn.duel, holders, roll, "spell"); drawn.duel = r.duel; drawn.notes.push(...r.notes); }
  if (heavy) for (let i = 0; i < n; i++) { const r = firedIn(drawn.duel, [{ id: who, names: ["CCMPARR", "CMPARR"], source: who }], roll, "turn"); drawn.duel = r.duel; drawn.notes.push(...r.notes); }
  const path: Cell[] = [];
  for (let s: typeof stop | undefined = stop; s && s.from !== null; s = roads.get(s.from)) path.unshift(s.c);
  { const r = searedIn(d, drawn.duel, roll, { who, cells: path }); drawn.duel = r.duel; drawn.notes.push(...r.notes); }
  { const r = passedIn(d, drawn.duel, roll); drawn.duel = r.duel; drawn.notes.push(...r.notes); }
  const airs = aurasIn(d, drawn.duel, roll);
  drawn.duel = airs.duel;
  drawn.notes.push(...airs.notes);
  const told = [...burst.notes, ...soaked.notes, ...fenced.notes, ...drawn.notes];
  const split = shared(d, stirred(d, { ...drawn.duel, active: rushed(drawn.duel.active, who, cells) }, lostIn(told).map(({ id }) => ({ id }))), lostIn(told));
  const wounds = bled(d, split.duel, lostIn([...told, ...split.notes]));
  const { duel: buried, gone } = bury(wounds.duel);
  const strode = walkedIn(buried, who, cells, roll);
  const { duel } = strode;
  return { duel: calmed(mourned(d, noted(d, u.hero && duel.over === null ? led(duel, u.seat) : duel))), notes: [...told, ...split.notes, ...wounds.notes, ...strode.notes], mp: n, ap, held: n - cells, to: c, sprung: end.sprung, dead: gone };
}

/** Somebody put on a cell without walking there: what lies on it and the auras work. */
export function putIn(d: Duel, who: number, to: Cell): Told {
  const u = unitOf(d, who)!;
  const end = stepTo("me", to, seenFrom(d, u));
  const put = heldUp(d, { ...d, players: placed(d, u, end) }, null).duel;
  const burst = end.sprung.length ? blast(put, u, across(d, u.side), end.sprung, null) : { duel: put, notes: [] };
  const airs = aurasIn(d, burst.duel, null);
  return { duel: calmed(noted(d, bury(airs.duel).duel)), notes: [...burst.notes, ...airs.notes] };
}

/** The summons of a player that have a turn, in the order they play. Bombs, trees and walls have none. PROVISIONAL, to check in the game: the order among them is the one they came in. */
export const turnsOf = (d: Duel, seat: Seat): Unit[] => unitsOf(d).filter((u) => u.seat === seat && !!u.mate && !u.mate.creature.idle).sort((a, b) => a.id - b.id);
/** Whether a summon has anything to do in its turn. The turn of the others goes by on its own. */
export const canAct = (u: Unit) => u.mp > 0 || u.spells.some(isUsable);
/** Who shares the turn of the player itself: those that have none. */
const withHero = (u: Unit) => !u.mate || !!u.mate.creature.idle;

/** What works at the end of a turn: waiting lines, poisons and glyphs, marks. */
function closing(before: Duel, d: Duel, roll: Roll, only: (u: Unit) => boolean): Told {
  const seat = d.playing;
  const done = turnedIn(d, seat, "end", roll, only);
  const last = tick(done.duel, seat, "end", roll, only);
  const late = sentenced(last.duel, seat, roll, only);
  const split = shared(before, late.duel, lostIn([...last.notes, ...late.notes]));
  return { duel: split.duel, notes: [...done.notes, ...last.notes, ...late.notes, ...split.notes] };
}
/** The turn of a summon begins: its poisons and heals, then the glyphs it stands in. */
function opening(d: Duel, id: number, roll: Roll): Told {
  const only = (u: Unit) => u.id === id;
  const dawn = turnedIn(d, d.playing, "start", roll, only);
  const first = tick(dawn.duel, d.playing, "start", roll, only);
  const more = bled(d, first.duel, lostIn(first.notes));
  const next = bury(stirred(d, more.duel, lostIn(first.notes).map((x) => ({ id: x.id })))).duel;
  const r = next.over === null ? drain(next, id, roll) : { duel: next, notes: [] };
  return { duel: r.duel, notes: [...dawn.notes, ...first.notes, ...more.notes, ...r.notes] };
}

/**
 * The turn of whoever comes next: the summons of the player, one after the other, then the next player still standing. At the change of player, in order: what works at the end of a turn,
 * then the AP and MP come back; what works at the start of the next one; then what the player who starts had cast wears off by a turn, and its summons follow the clock.
 */
export function stepTurn(d: Duel, roll: Roll = null): Told {
  const notes: Note[] = [];
  const told = (r: Told) => { notes.push(...r.notes); return r.duel; };
  let next = d;
  if (d.acting === undefined) {
    next = told(duskIn(d, d.playing, roll));
    next = told(closing(d, next, roll, withHero));
    const worn = told(bled(d, next, lostIn(notes)));
    next = bury(fencedOff(stirred(d, worn, lostIn(notes).map(({ id }) => ({ id }))), d.playing, "end")).duel;
    if (next.over !== null) return { duel: next, notes };
    // Under Parade, the Lance comes back at the end of the turn too.
    const parade = next.active.find((a) => a.who === heroId(d.playing) && a.stat === "parade");
    if (parade && lanceIn(next, d.playing)) { next = recalled(next, d.playing); notes.push(lanceNote(next, d.playing, "lanceBack", parade.spell)); }
  }
  for (let last = d.acting; ;) {
    if (last !== undefined) {
      const id = last;
      const from = next;
      const r = closing(from, from, roll, (u) => u.id === id);
      const worn = bled(from, r.duel, lostIn(r.notes));
      next = bury(stirred(from, worn.duel, lostIn(r.notes).map((x) => ({ id: x.id })))).duel;
      notes.push(...r.notes, ...worn.notes);
      if (next.over !== null) return { duel: { ...next, acting: undefined }, notes };
    }
    const u = turnsOf(next, d.playing).find((x) => x.id > (last ?? 0));
    if (!u) break;
    last = u.id;
    next = told(opening({ ...next, acting: u.id }, u.id, roll));
    if (next.over !== null) return { duel: { ...next, acting: undefined }, notes };
    const now = unitOf(next, u.id);
    if (now && canAct(now)) return { duel: calmed(mourned(d, noted(d, next))), notes: notes.filter((n) => n.state !== "mark" || next.active.some((a) => a.who === n.id && a.mark === n.mark)) };
  }
  const r = nextPlayer(d, { ...next, acting: undefined }, roll);
  return { duel: r.duel, notes: [...notes, ...r.notes] };
}
/** The turn of the next player still standing: the summons left to play let theirs go by. */
export function passTurn(d: Duel, roll: Roll = null): Told {
  let r = stepTurn(d, roll);
  while (r.duel.acting !== undefined) { const then = stepTurn(r.duel, roll); r = { duel: then.duel, notes: [...r.notes, ...then.notes] }; }
  return r;
}
/** `d`: when the turn that ends was handed over. `next`: now. */
function nextPlayer(d: Duel, next: Duel, roll: Roll): Told {
  const notes: Note[] = [];
  next = { ...next, players: next.players.map((t, i) => (i === d.playing ? { ...t, spent: { ap: 0, mp: 0 }, mates: t.mates.map((m) => ({ ...m, spent: { ap: 0, mp: 0 } })) } : t)) };
  const at = d.order.indexOf(d.playing);
  const round = [...d.order.slice(at + 1), ...d.order.slice(0, at + 1)];
  const playing = round.find((s) => !next.out.includes(s))!;
  next = { ...next, seared: [], began: Object.fromEntries(unitsOf(next).map((x) => [x.id, x.at])) };
  const dawn = turnedIn(next, playing, "start", roll, withHero);
  notes.push(...dawn.notes);
  const first = tick(dawn.duel, playing, "start", roll, withHero);
  const more = bled(next, first.duel, lostIn(first.notes));
  const maim = maimed(more.duel, playing);
  next = bury(stirred(next, maim.duel, lostIn(first.notes).map(({ id }) => ({ id })))).duel;
  notes.push(...first.notes, ...more.notes, ...maim.notes);
  const turn = d.turn + (d.order.indexOf(playing) <= at ? 1 : 0);
  if (next.over !== null) return { duel: { ...next, turn, playing }, notes };
  // A poison was the end of it: on to the one after.
  if (next.out.includes(playing)) { const then = stepTurn({ ...next, turn, playing }, roll); return { duel: then.duel, notes: [...notes, ...then.notes] }; }
  const back = reborn(next, playing, roll);
  next = back.duel;
  notes.push(...back.notes);
  const before = next;
  next = { ...next, active: [...next.active.filter((a) => a.seat !== playing), ...(nextTurn(next.active.filter((a) => a.seat === playing)) as Held[])] };
  next = filled(before, next);
  { const due = dueIn(next, playing, roll); next = due.duel; notes.push(...due.notes); }
  // The turn that ends the pact opens every call again.
  if (bestial(before, playing) && !bestial(next, playing)) next = unbound({ ...next, turn }, playing);
  // What was told to come later comes now, once.
  for (const a of next.active.filter((x) => x.late && x.wait === 0)) {
    const x = unitOf(next, a.who);
    const n = x ? Math.floor(a.value * (1 + (x.res.taken ?? 0) / 100)) : 0;
    if (x && n > 0) next = hurtIn(next, x.id, n).duel;
    next = { ...next, active: next.active.filter((o) => o !== a) };
    if (x && n > 0) notes.push({ id: x.id, at: x.at, kind: "hurt", n, spell: a.spell, by: "turn" });
  }
  next = heldUp(d, bury(next).duel, roll).duel;
  if (next.over !== null) return { duel: { ...next, turn, playing }, notes };
  const active = next.active;
  const grounds = next.grounds.flatMap((g) => (g.seat !== playing || g.turns < 0 ? [g] : g.turns > 1 ? [{ ...g, turns: g.turns - 1 }] : []));
  const t = next.players[playing];
  // While such a bonus lasts, the summons of the player leave at each turn.
  const clears = before.active.some((a) => a.seat === playing && a.stat === "cortege");
  const stay = clears ? leave(t.mates, t.mates.filter((a) => isBeast(a.creature) || Object.values(GOBS).includes(a.creature.id)).map((a) => a.n)) : t.mates;
  const { allies, gone } = nextRound(stay, turn);
  const changed = new Set(gone.filter((g) => g.into).map((g) => g.ally.n));
  const mates = whole(t, allies).map((m) => {
    if (!changed.has(m.n)) return m;
    const max = Math.max(1, worth(t, m).life);
    return { ...m, max, hp: Math.max(1, Math.round((m.hp / m.max) * max)) };
  });
  const players = next.players.map((x, i) => (i === playing ? { ...x, spent: { ap: 0, mp: 0 }, mates } : x));
  next = fencedOff(tidied({ ...next, players, turn, playing, active, grounds }), playing, "start");
  if (next.portals?.some((p) => p.off && p.seat === playing)) next = { ...next, portals: next.portals.map((p) => { const { off, ...open } = p; return off && p.seat === playing ? open : p; }) };
  // An edge catches everybody once a turn.
  if (next.grounds.some((g) => g.edge)) next = { ...next, grounds: next.grounds.map((g) => (g.edge ? { ...g, edge: { ...g.edge, done: [] } } : g)) };
  { const r = dawnIn(next, playing, roll); next = r.duel.players.some((t) => t.hp <= 0 || t.mates.some((m) => m.hp <= 0)) ? bury(r.duel).duel : r.duel; notes.push(...r.notes); }
  const due = next.later?.find((l) => l.seat === playing);
  if (due) { const r = eclipsed(next, due, roll); next = r.duel; notes.push(...r.notes); }
  if (next.over !== null) return { duel: next, notes };
  { const r = aurasIn(d, next, roll); next = r.duel; notes.push(...r.notes); }
  for (const x of unitsOf(next).filter((u) => u.seat === playing && withHero(u))) { const r = drain(next, x.id, roll); next = r.duel; notes.push(...r.notes); }
  // A state that went as fast as it came is not worth a word.
  return { duel: calmed(mourned(d, noted(d, next))), notes: notes.filter((n) => n.state !== "mark" || next.active.some((a) => a.who === n.id && a.mark === n.mark)) };
}
/** An Éclipse comes to its end: a disc strikes around its cell and leaves the Lance there, or a crescent protects its caster when it stands there. */
function eclipsed(d: Duel, due: NonNullable<Duel["later"]>[number], roll: Roll): Told {
  const next: Duel = { ...d, later: d.later!.filter((l) => l !== due) };
  const u = unitOf(next, heroId(due.seat));
  if (!u) return { duel: next, notes: [] };
  const own = same(u.at, due.at);
  const [s] = creatureSpellsOf([own ? CRESCENT : DISC]);
  // Nobody pays for it: the AP and the casts stay as they are.
  const { duel, event } = castIn(next, u.id, { ...s, ap: 0, lance: null }, due.at, roll);
  const back = alter(duel.players, u.id, (x) => ({ ...x, casts: next.players[due.seat].casts.map((c) => (own && c.spell === due.spell ? { ...c, turn: c.turn - 2 } : c)) }));
  const notes: Note[] = [...event.hurt.map((h): Note => ({ id: h.id, at: h.at, kind: "hurt", n: h.n, spell: due.spell, by: "turn" })), ...event.notes.map((n) => ({ ...n, by: "turn" as const }))];
  const after = { ...duel, players: back };
  return { duel: after, notes: lanceIn(after, due.seat) && after.over === null ? [...notes, lanceNote(after, due.seat, "lanceLaid", due.spell)] : notes };
}
export const endTurn = (d: Duel) => passTurn(d).duel;
/** The cell a spell goes off on: always the caster's for one cast on oneself, unless a friend it can reach is chosen. */
export const aimIn = (d: Duel, u: Unit, s: SimSpell, c: Cell): Cell => {
  if (!homeOnly(heldIn(d, u, s))) return c;
  const there = unitAt(d, c);
  return s.range.max > 0 && there && there.id !== u.id && there.side === u.side && reachIn(d, u, s, c) === "ok" ? c : u.at;
};
