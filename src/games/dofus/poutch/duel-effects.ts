import { isState, type BuffStat, type Extra } from "../spell-damage";
import { bonusOf, total } from "./bonus";
import { PAIN } from "./blood";
import { stack } from "./chain";
import { bestElement, elementOf, hit, trapHits } from "./damage";
import { shaken } from "./duel-relics";
import { alter, crowd, heroId, onGround, reaches, sideOf, TAKES, unitOf, unitsOf, type Duel, type Held, type LaidBy, type Note, type Odds, type Seat, type Side, type Unit } from "./duel-state";
import { dist, inZone, key, type Cell } from "./grid";
import { sprungIn } from "./duel-script";
import { armorOf } from "./lance";
import { covers, type Sprung } from "./moves";
import type { SimSpell } from "./spells";

/**
 * What a duel has beside plain damage: shields, heals, AP and MP taken away, poisons, traps going off, and tackling.
 * PROVISIONAL, to check in the game: a shield takes the damage first, whole; a heal is base x (1 + characteristic / 100) + heal bonus; a poison is worth what its
 * caster was when casting it. Removal and tackling: raceko.wifeo.com/formules-en-combat-de-dofus.php, the second told by Ankama too (dofus.jeuxonline.info/actualite/30452).
 */
/** Draws a number from 0 to 1; null = everything is worth its average, which is how the computer thinks ahead. */
export type Roll = (() => number) | null;
/** The fight, and what happened on the way. */
export type Told = { duel: Duel; notes: Note[] };
export const draw = (min: number, max: number, roll: Roll) => (roll ? Math.min(max, min + Math.floor(roll() * (max - min + 1))) : (min + max) / 2);

/** Some of the damage never heals: the most life someone can have goes down by this share of what it loses, more with some spells, never above half. From memory of the game, TO CHECK. */
const EROSION = 10;
const EROSION_MAX = 50;
/** Takes life away, the shields first: those that end soonest are used first. */
export function hurtIn(d: Duel, id: number, n: number): { duel: Duel; soak: number } {
  let left = n;
  const order = d.active.filter((a) => a.who === id && a.stat === "shield" && a.wait === 0).sort((a, b) => (a.turns < 0 ? 99 : a.turns) - (b.turns < 0 ? 99 : b.turns));
  const worn = new Map<Held, number>();
  for (const a of order) { const took = Math.min(left, a.value); left -= took; worn.set(a, a.value - took); if (left <= 0) break; }
  const active = !worn.size ? d.active : d.active.flatMap((a) => (!worn.has(a) ? [a] : worn.get(a)! > 0 ? [{ ...a, value: worn.get(a)! }] : []));
  const eroded = Math.floor((left * Math.min(EROSION_MAX, EROSION + total(d.active.filter((a) => a.who === id), "erosion"))) / 100);
  return { duel: { ...d, active, players: alter(d.players, id, (x) => ({ ...x, hp: x.hp - left, max: Math.max(1, x.max - eroded), /* A blow shows where it stands. */ ...(x.last ? { last: x.at } : {}) })) }, soak: n - left };
}
/** The same, once the blow is split among those a Communion Animale binds together. */
export function suffer(d: Duel, id: number, n: number): { duel: Duel; parts: { id: number; at: Cell; n: number; soak: number }[] } {
  const tie = d.active.find((a) => a.who === id && a.stat === "communion" && a.wait === 0);
  const bound = tie ? unitsOf(d).filter((x) => x.id === id || d.active.some((a) => a.who === x.id && a.stat === "communion" && a.seat === tie.seat && a.wait === 0)) : [];
  let next = d;
  const one = (x: number, share: number) => { const at = unitOf(next, x)?.at ?? { x: 0, y: 0 }; const r = hurtIn(next, x, share); next = r.duel; return { id: x, at, n: share, soak: r.soak }; };
  const parts = bound.length < 2 ? [one(id, n)] : bound.sort((a, b) => Number(b.id === id) - Number(a.id === id)).map((x) => one(x.id, Math.floor(n / bound.length)));
  return { duel: next, parts };
}
export function healIn(d: Duel, id: number, n: number): { duel: Duel; n: number } {
  const u = unitOf(d, id);
  const got = u && u.hp > 0 && !u.is.unhealable ? Math.min(Math.floor(n * Math.max(0, 1 + u.healed / 100)), u.max - u.hp) : 0;
  return got > 0 ? { duel: { ...d, players: alter(d.players, id, (x) => ({ ...x, hp: x.hp + got })) }, n: got } : { duel: d, n: 0 };
}

const lossChance = (by: Unit, x: Unit, stat: "ap" | "mp", left: number) =>
  Math.min(0.9, Math.max(0.1, (Math.max(1, by.aid[stat === "ap" ? "apLoss" : "mpLoss"]) / Math.max(1, x.aid[stat === "ap" ? "apDodge" : "mpDodge"]) / 2) * (left / Math.max(1, x.full[stat]))));
/** What `drained` can take, told before the dice roll. */
export const oddsOf = (by: Unit, x: Unit, stat: "ap" | "mp", n: number, roll: Roll): Odds | undefined => (roll || x[stat] <= 0 ? undefined : { max: Math.min(n, Math.ceil(x[stat])), chance: lossChance(by, x, stat, x[stat]) });
/** The notes, with those that leave the same thing to luck for the same fighter made into one. */
export function joined(notes: Note[]): Note[] {
  const out: Note[] = [];
  for (const x of notes) {
    const i = out.findIndex((o) => o.odds && x.odds && o.id === x.id && o.kind === x.kind && o.n > 0 === x.n > 0);
    if (i < 0) out.push(x);
    else out[i] = { ...out[i], n: out[i].n + x.n, odds: { max: out[i].odds!.max + x.odds!.max, chance: 1 - (1 - out[i].odds!.chance) * (1 - x.odds!.chance) } };
  }
  return out;
}

/** AP or MP that go, one by one: each has half a chance, more or less with the removal of one and the dodge of the other, and less as they run out. Never under 10 % nor over 90 %. */
export function drained(by: Unit, x: Unit, stat: "ap" | "mp", n: number, roll: Roll): number {
  let left = x[stat];
  let lost = 0;
  for (let i = 0; i < n && left > 0; i++) {
    const chance = lossChance(by, x, stat, left);
    const gone = roll ? (roll() < chance ? 1 : 0) : Math.min(left, chance);
    left -= gone;
    lost += gone;
  }
  return lost;
}

/** The same on the board. Without dice the computer weighs averages, parts of a point included; in the training they become whole points, as in the game. */
export function drainedIn(d: Duel, by: Unit, x: Unit, stat: "ap" | "mp", n: number, roll: Roll): { duel: Duel; n: number } {
  const lost = drained(by, x, stat, n, roll);
  if (roll || !d.owed) return { duel: d, n: lost };
  const id = `${x.id}.${stat}`;
  const due = (d.owed[id] ?? 0) + lost;
  const gone = Math.max(0, Math.min(n, Math.floor(x[stat]), Math.floor(due + 0.5)));
  return { duel: { ...d, owed: { ...d.owed, [id]: due - gone } }, n: gone };
}

const HARMS = new Set(["noa", "condemned", "storm", "massacre"]);
const bad = (e: Extra) => TAKES.test(e.kind) || e.kind.startsWith("d.") || (e.kind === "taken" ? e.min > 0 : e.kind === "erosion" || HARMS.has(e.kind) || e.min < 0);
/** What reaches whoever the data says, friend or foe: the states, and what shortens effects or shows the hidden. */
const blunt = (e: Extra) => isState(e.kind) || e.kind === "torment" || e.kind === "leash" || e.kind === "pillory" || e.kind === "penance" || e.kind === "friction" || e.kind === "sentence" || e.kind === "barrier" || e.kind === "shorten" || e.kind === "reveal";
const ALLIES = 2 | 4 | 8;
const ACROSS = 16 | 32;
const ONE_CELL = 80;
/** Is this line for this fighter? What harms is never turned against one's own side, unless it is only for it; what helps reaches an enemy only when aimed at it. */
function meant(e: Extra, by: Unit, x: Unit, inside: boolean): boolean {
  if (e.only && !(x.mate && x.seat === by.seat && e.only.includes(x.mate.creature.id))) return false;
  if (!reaches(e.to, by, x, inside)) return false;
  if (blunt(e)) return true;
  if (bad(e)) return x.side !== by.side || !(e.to & ACROSS);
  return x.side === by.side || !(e.to & ALLIES) || e.zone.shape === ONE_CELL;
}
/** Rank of the lines among the bonuses of a spell, after the plain ones. */
export const AFTER = 50;

/**
 * Plays the extra lines of a spell, a glyph or the like. `where`: who stood where when it was cast. `dealt`: the damage it did; `foes`: the enemies in its zone.
 * `by` lays claims on the numbers: its heals, its level, its removal.
 */
export function apply(d: Duel, by: Unit, s: Pick<SimSpell, "id" | "maxStack"> & { firm?: string[] }, list: Extra[], at: { from: Cell; aim: Cell; where: Unit[]; dealt?: number; source?: Note["by"] }, roll: Roll): Told {
  const notes: Note[] = [];
  let next = d;
  const gave: Held[] = [];
  const more = 1 + total(bonusOf(d.active, by.id), "finalHeal") / 100;
  const source = at.source ?? "spell";
  const note = (x: Unit, kind: Note["kind"], n: number, odds?: Odds) => { if (n) notes.push({ id: x.id, at: x.at, kind, n, spell: s.id, by: source, ...(odds && { odds }) }); };
  list.forEach((e, i) => {
    const inside = (c: Cell) => inZone(e.zone.shape, e.zone.p1, e.zone.p2, at.from, at.aim, c);
    const to = at.where.filter((x) => meant(e, by, x, inside(x.at)));
    if (!to.length) return;
    const luck = draw(e.min, e.max, roll);
    const give = (x: Unit, stat: BuffStat, value: number, turns = e.turns, wait = e.wait) => {
      if (value) gave.push({ who: x.id, seat: by.seat, stat, value, turns: turns < 0 ? -1 : Math.max(1, turns), wait, spell: s.id, n: AFTER + i, ...(s.firm?.includes(stat) ? { firm: true as const } : {}), ...(e.when === "end" ? { end: true as const } : e.when === "late" ? { late: true as const } : {}) });
    };
    const heal = (x: Unit, base: number) => {
      const n = Math.floor(base * more);
      if (e.when !== "now") return give(x, "regen", n);
      // "Again next turn": it comes at the start of that turn.
      if (e.wait > 0) return give(x, "regen", n, 1, e.wait - 1);
      const r = healIn(next, x.id, n);
      next = r.duel;
      note(x, "heal", r.n);
    };
    const [k, el] = e.kind.split(".") as [string, "f" | "w" | "a" | "e" | "b" | undefined];
    if (k === "h" && el) {
      const char = by.atk.chars[el === "b" ? bestElement(by.atk.chars) : elementOf(el, by.atk.chars)];
      for (const x of to) heal(x, Math.floor(luck * (1 + char / 100) + by.aid.heal));
    } else if (k === "hp") for (const x of to) heal(x, Math.floor((x.max * luck) / 100));
    else if (k === "hd") { for (const x of to) heal(x, Math.floor(((at.dealt ?? 0) * luck) / 100)); }
    else if (k === "hg") {
      // Life goes from the caster to the others.
      const others = to.filter((x) => x.id !== by.id);
      const n = Math.floor((by.hp * luck) / 100);
      if (!others.length || n <= 0) return;
      next = { ...next, players: alter(next.players, by.id, (x) => ({ ...x, hp: x.hp - n })) };
      notes.push({ id: by.id, at: by.at, kind: "hurt", n, spell: s.id, by: source, own: true });
      for (const x of others) heal(x, n);
    } else if (k === "sl" || k === "sm") {
      const times = e.each ? at.where.filter((x) => x.side !== by.side && inside(x.at)).length : 1;
      for (const x of to) {
        const n = Math.floor((times * luck * (k === "sl" ? (by.atk.level ?? 200) : x.max)) / 100);
        give(x, "shield", n);
        if (!e.wait) note(x, "shield", n);
      }
    } else if (TAKES.test(e.kind)) {
      const stat = k.slice(0, 2) as "ap" | "mp";
      for (const x of to) {
        const now = unitOf(next, x.id);
        if (!now) continue;
        // What cannot be dodged takes what there is; later, whatever there will be.
        const sure = k.endsWith("!") || x.side === by.side;
        const odds = sure ? undefined : oddsOf(by, now, stat, e.min, roll);
        const went = sure ? { duel: next, n: e.wait ? e.min : Math.min(now[stat], e.min) } : drainedIn(next, by, now, stat, e.min, roll);
        const { n } = went;
        next = went.duel;
        if (!n) continue;
        // At once, so that a second line of the same spell starts from what is left.
        next = { ...next, active: stack(next.active, [{ who: x.id, seat: by.seat, stat, value: -n, turns: Math.max(1, e.turns), wait: e.wait, spell: s.id, n: AFTER + i }], s) };
        if (!e.wait) note(x, stat, -n, odds);
        if (k.endsWith("+")) { give(by, stat, n, 1); note(by, stat, n, odds); }
      }
    } else if (k === "reveal") {
      for (const x of to) if (unitOf(next, x.id)?.is.hidden) { next = { ...next, active: next.active.filter((a) => a.who !== x.id || a.stat !== "hidden") }; notes.push({ id: x.id, at: x.at, kind: "state", state: "seen", n: 1, spell: s.id, by: source }); }
    } else if (k === "shorten") {
      for (const x of to) {
        const mine = next.active.filter((a) => a.who === x.id && !a.firm && !a.late && a.turns > 0);
        if (!mine.length) continue;
        next = { ...next, active: next.active.flatMap((a) => (!mine.includes(a) ? [a] : a.turns > e.min ? [{ ...a, turns: a.turns - e.min }] : [])) };
        notes.push({ id: x.id, at: x.at, kind: "state", state: "shorten", n: e.min, spell: s.id, by: source });
      }
    } else if (k === "lose") { /* Paid before, or after: see duel-blood.ts. */ }
    else if (k === "pace") for (const x of to) { give(x, "mp", luck); note(x, "mp", luck); }
    else if (k === "vit") for (const x of to) give(x, "vit", Math.floor((x.max * luck) / 100));
    else if (isState(k)) {
      for (const x of to) {
        give(x, k, 1);
        if (!e.wait) notes.push({ id: x.id, at: x.at, kind: "state", state: k, n: 1, spell: s.id, by: source });
      }
    } else if (k === "d" && el) { if (!by.is.peaceful) for (const x of to) give(x, "poison", hit(luck, elementOf(el, by.atk.chars), by.atk, { ...x.res, taken: 0 })); }
    else {
      const times = e.each ? at.where.filter((x) => x.side !== by.side && inside(x.at)).length : 1;
      for (const x of to) give(x, e.kind as BuffStat, times * (e.kind === "armor" ? armorOf(Math.round(luck), by.atk.level ?? 200) : Math.round(luck)));
    }
  });
  return { duel: filled(d, gave.length ? { ...next, active: stack(next.active, gave, s) } : next), notes };
}

/** More life comes with its points, and goes with them: nobody falls when it ends. */
export function filled(before: Duel, after: Duel): Duel {
  if (before.active === after.active) return after;
  const sum = (d: Duel, id: number) => total(d.active.filter((a) => a.who === id), "vit");
  const ids = new Set([...before.active, ...after.active].filter((a) => a.stat === "vit").map((a) => a.who));
  let { players } = after;
  for (const id of ids) {
    const n = sum(after, id) - sum(before, id);
    if (n) players = alter(players, id, (x) => (x.hp <= 0 ? x : { ...x, max: Math.max(1, x.max + n), hp: Math.max(1, x.hp + n) }));
  }
  return players === after.players ? after : { ...after, players };
}

/** The traps set off by a movement, one after the other. `mover`: who was the "me" of the movement; `facing`: the player who was its "dummy". */
export function blast(d: Duel, mover: Unit, facing: Seat, sprung: Sprung[], roll: Roll): Told {
  const notes: Note[] = [];
  let next = d;
  for (const s of sprung) {
    const laid = d.traps.find((t) => t.n === s.trap.n);
    if (!laid) continue;
    if (laid.script) { const r = sprungIn(next, [laid.n], mover.id, roll); next = r.duel; notes.push(...r.notes); continue; }
    next = { ...next, traps: next.traps.filter((t) => t.n !== laid.n) };
    const owner = unitOf(next, heroId(laid.seat));
    if (!owner) continue;
    for (const [id, cells] of [[mover.id, s.meWent], [heroId(facing), s.went]]) if (cells > 0) { const w = shaken(next, id, owner.side, "shift"); next = w.duel; notes.push(...w.notes); }
    for (const r of s.reached) {
      const x = unitOf(next, r.who === "me" ? mover.id : r.who === "dummy" ? heroId(facing) : r.who);
      if (!x) continue;
      const note = (kind: Note["kind"], n: number, odds?: Odds) => { if (n) notes.push({ id: x.id, at: r.at, kind, n, spell: laid.spell, by: "trap", ...(odds && { odds }) }); };
      const [h] = trapHits([{ hits: r.hits, melee: dist(owner.at, r.at) <= 1, away: r.away, crash: r.crash, taken: null }], owner.atk, x.res, { left: x.hp, full: x.max });
      const n = owner.is.peaceful ? 0 : (h.range ? draw(h.range.min, h.range.max, roll) : 0) + h.push;
      if (n > 0) { const w = suffer(next, x.id, n); next = w.duel; for (const p of w.parts) notes.push({ id: p.id, at: p.id === x.id ? r.at : p.at, kind: "hurt", n: p.n, spell: laid.spell, by: "trap" }); }
      const odds = r.mp ? oddsOf(owner, x, "mp", r.mp, roll) : undefined;
      if (h.push > 0 && n > 0) { const w = shaken(next, x.id, owner.side, "crash"); next = w.duel; notes.push(...w.notes); }
      const went = r.mp ? drainedIn(next, owner, x, "mp", r.mp, roll) : { duel: next, n: 0 };
      const lost = went.n;
      next = went.duel;
      const gave: Omit<Held, "seat">[] = [
        ...(lost ? [{ who: x.id, stat: "mp" as const, value: -lost, turns: 1, wait: 0, spell: laid.spell, n: AFTER }] : []),
        ...(r.taken ? [{ who: x.id, stat: "taken" as const, value: r.taken.n, turns: Math.max(1, r.taken.turns), wait: 0, spell: laid.spell, n: AFTER + 1 }] : []),
        ...r.states.map((st, i) => ({ who: x.id, stat: st.state, value: 1, turns: Math.max(1, st.turns), wait: 0, spell: laid.spell, n: AFTER + 2 + i })),
      ];
      if (gave.length) next = { ...next, active: [...next.active, ...gave.map((g) => ({ ...g, seat: laid.seat }))] };
      note("mp", -lost, odds);
      for (const st of r.states) notes.push({ id: x.id, at: r.at, kind: "state", state: st.state, n: 1, spell: laid.spell, by: "trap" });
    }
  }
  return { duel: next, notes };
}

/** The AP and MP that the glyphs under someone's feet take, dodge included: when its turn starts there, or when it walks in. `not`: where it was, whose glyphs have done their work. */
export function drain(d: Duel, id: number, roll: Roll, not?: Cell): Told {
  let next = d;
  const notes: Note[] = [];
  for (const g of d.grounds) {
    const x = unitOf(next, id);
    const by = unitOf(next, heroId(g.seat));
    if (g.when !== "aura" || !x || !by || !onGround(g, x.at) || (not && onGround(g, not))) continue;
    const lines = g.extras.filter((e) => TAKES.test(e.kind)).map((e) => ({ ...e, turns: 1 }));
    if (!lines.length) continue;
    const r = apply(next, by, { id: g.spell, maxStack: null }, lines, { from: g.at, aim: g.at, where: [x], source: "glyph" }, roll);
    next = r.duel;
    notes.push(...r.notes);
  }
  return { duel: next, notes };
}

/** Some of the fighters of a seat. */
export type Only = (u: Unit) => boolean;
/** What works at the start or the end of a turn: the poisons and heals of who plays, and the glyphs it stands in. `only`: who plays, among those of the seat. */
export function tick(d: Duel, seat: Seat, when: "start" | "end", roll: Roll, only: Only = () => true): Told {
  let next = d;
  const notes: Note[] = [];
  const hurts = (x: Unit, n: number, spell: number, by: Note["by"]) => { if (n <= 0) return; const r = suffer(next, x.id, n); next = r.duel; for (const p of r.parts) notes.push({ id: p.id, at: p.at, kind: "hurt", n: p.n, spell, by }); };
  for (const x of unitsOf(d).filter((u) => u.seat === seat && only(u))) {
    for (const a of d.active) {
      if (a.who !== x.id || a.wait > 0 || a.late || !!a.end !== (when === "end")) continue;
      if (a.stat === "poison") hurts(x, Math.floor(a.value * (1 + (x.res.taken ?? 0) / 100)), a.spell, "turn");
      if (a.stat === "libation") { const now = unitOf(next, x.id); const r = healIn(next, x.id, now ? Math.floor((now.max * PAIN[now.pain]) / 100) : 0); next = r.duel; if (r.n) notes.push({ id: x.id, at: x.at, kind: "heal", n: r.n, spell: a.spell, by: "turn" }); }
      if (a.stat === "regen") { const r = healIn(next, x.id, a.value); next = r.duel; if (r.n) notes.push({ id: x.id, at: x.at, kind: "heal", n: r.n, spell: a.spell, by: "turn" }); }
    }
    for (const g of d.grounds) {
      const by = unitOf(d, heroId(g.seat));
      if (g.when !== when || !by || !onGround(g, x.at)) continue;
      if (x.side !== sideOf(g.seat) && !by.is.peaceful) hurts(x, g.hits.reduce((n, h) => n + (inZone(h.shape, h.p1, h.p2, g.at, g.at, x.at) ? hit(draw(h.min, h.max, roll), elementOf(h.el, by.atk.chars), by.atk, x.res, { melee: dist(by.at, x.at) <= 1 }) : 0), 0), g.spell, "glyph");
      const r = apply(next, by, { id: g.spell, maxStack: null }, g.extras, { from: g.at, aim: g.at, where: [x], source: "glyph" }, roll);
      next = r.duel;
      notes.push(...r.notes);
    }
  }
  return { duel: next, notes };
}

/** One cell of a walk: MP and AP gone when it is reached (tackling included), how many cells away it is, and the cell before. */
export type Step = { c: Cell; n: number; ap: number; cells: number; from: string | null };
/** The share of its AP and MP someone keeps when leaving the side of these enemies: (flee + 2) / (2 x (lock + 2)) for each, never more than all. */
const kept = (flee: number, locks: number[]) => locks.reduce((k, lock) => k * Math.min(1, Math.max(0, flee + 2) / (2 * (Math.max(0, lock) + 2))), 1);
const walks = new WeakMap<Duel, Map<number, Map<string, Step>>>();
/** The traps one knows of: those of its own side. */
export const laidFor = (d: Duel, side: Side): LaidBy[] => d.traps.filter((t) => sideOf(t.seat) === side);

/** Where someone can walk with its MP. Leaving the side of an enemy costs AP and MP, each time; the road that leaves the most MP is taken, around the traps one knows of. */
export function roadsOf(d: Duel, id: number): Map<string, Step> {
  let known = walks.get(d);
  if (!known) walks.set(d, (known = new Map()));
  const old = known.get(id);
  if (old) return old;
  const out = new Map<string, Step>();
  known.set(id, out);
  const u = unitOf(d, id);
  if (!u) return out;
  const busy = crowd(d, id);
  const holders = u.is.free || u.is.rooted ? [] : unitsOf(d).filter((x) => x.side !== u.side && x.on === null && x.id !== u.on && !x.is.rooted && !d.active.some((a) => a.who === x.id && a.stat === "loose" && a.wait === 0) && (!x.mate?.creature.loose || d.active.some((a) => a.who === x.id && a.stat === "lock" && a.value > 0 && a.wait === 0)));
  const traps = laidFor(d, u.side);
  type Spot = Step & { done?: true };
  const start: Spot = { c: u.at, n: 0, ap: 0, cells: 0, from: null };
  const seen = new Map<string, Spot>([[key(u.at), start]]);
  // The cheapest first; few cells are open at once, a plain list will do.
  const open = [start];
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].n < open[best].n || (open[i].n === open[best].n && open[i].ap < open[best].ap)) best = i;
    const [s] = open.splice(best, 1);
    if (s.done) continue;
    s.done = true;
    const here = key(s.c);
    out.set(here, { c: s.c, n: s.n, ap: s.ap, cells: s.cells, from: s.from });
    // A trap ends the walk.
    if (s.from !== null && traps.some((t) => covers(t, s.c))) continue;
    const mp = u.mp - s.n;
    const locks = holders.filter((x) => dist(x.at, s.c) === 1).map((x) => x.aid.lock);
    const lost = locks.length ? 1 - kept(u.aid.flee, locks) : 0;
    const n = s.n + Math.round(mp * lost) + 1;
    if (n > u.mp) continue;
    const ap = s.ap + Math.round((u.ap - s.ap) * lost);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: s.c.x + dx, y: s.c.y + dy };
      const k = key(c);
      if (busy.has(k) || !d.field.on.has(k)) continue;
      const was = seen.get(k);
      if (was && (was.done || was.n < n || (was.n === n && was.ap <= ap))) continue;
      const spot: Spot = { c, n, ap, cells: s.cells + 1, from: here };
      if (was) was.done = true;
      seen.set(k, spot);
      open.push(spot);
    }
  }
  return out;
}
