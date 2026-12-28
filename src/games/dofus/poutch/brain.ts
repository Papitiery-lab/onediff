import { bonusOf, boosted, total } from "./bonus";
import { elementOf, hit, spellHit, type Attacker, type Target } from "./damage";
import { birthsIn, castIn, costIn, foesOf, friendsOf, heroId, homeOnly, limitIn, maxRange, onGround, otherSide, refusalIn, roadsOf, unitOf, unitsOf, usable, veiled, walkIn, type Duel, type Ground, type LaidBy, type Side, type Unit } from "./duel";
import { dist, flood, key, sees, type Cell } from "./grid";
import { type SimSpell } from "./spells";
import { worthOf, type Creature } from "./summons";

/**
 * How the computer plays a duel: it tries many turns on a copy of the fight, for a limited time, and keeps the one that leaves it best off.
 * It weighs the damage dealt, its bonuses and shields for the turns to come, what the other player can still do with its AP and MP, its summons, its traps and
 * glyphs, and where it stands. It does not know the traps of the other side. A good opponent, not a perfect one.
 */
export type Act = { who: number; walk: Cell } | { who: number; spell: number; aim: Cell };
type Weapon = { avg: number; ap: number; far: number; per: number };
/** `spent`: the AP used so far. */
type Node = { d: Duel; acts: Act[]; score: number; spent: number };

const NONE: Target = { resistPct: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, resistFlat: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 } };
const FAR = 40;
const WIDTH = 14;
const STARTS = 14;

/** The attacks of someone, the best use of an AP first. */
function weaponsOf(spells: SimSpell[], atk: Attacker, far: (s: SimSpell) => number): Weapon[] {
  return spells.filter((s) => usable(s) && s.hits.length).map((s) => ({
    avg: spellHit(s.hits, s.status === "random", atk, NONE)?.avg ?? 0, ap: Math.max(1, s.ap), far: far(s), per: Math.min(s.perTurn ?? 9, s.perTarget ?? 9, s.cooldown > 0 ? 1 : 9),
  })).sort((a, b) => b.avg / b.ap - a.avg / a.ap);
}
/** Damage of a whole turn from this far, walk included. */
function burst(l: Weapon[], ap: number, mp: number, away: number) {
  let n = 0;
  for (const w of l) {
    if (w.far + mp < away) continue;
    const times = Math.min(w.per, Math.floor(ap / w.ap));
    n += w.avg * times;
    ap -= w.ap * times;
  }
  return n;
}

/** What the fight is worth for one side. */
function judge(side: Side, start: Duel) {
  const foe = otherSide(side);
  const base = start.sides[side].hero.sheet;
  const theirs = start.sides[foe].hero;
  /** What the other player can do next turn from each distance, with the AP, MP, range and power it has left. */
  const threats = new Map<string, number[]>();
  const threatIn = (d: Duel) => {
    const u = unitOf(d, heroId(foe));
    if (!u) return threats.get("") ?? Array<number>(FAR).fill(0);
    const [ap, mp] = [Math.round(u.ap), Math.round(u.mp)];
    const id = `${ap}.${mp}.${u.range}.${u.atk.power}.${u.atk.damage}.${u.atk.finalPct ?? 0}.${Object.values(u.atk.chars).join("_")}`;
    let l = threats.get(id);
    if (!l) {
      const list = weaponsOf(u.spells, u.atk, (s) => maxRange(d, u, s));
      threats.set(id, (l = Array.from({ length: FAR }, (_, n) => burst(list, ap, mp, n))));
    }
    return l;
  };
  /** What an AP of the other player is worth: taking one away counts even when no whole spell goes with it. */
  const theirAp = (() => { const u = unitOf(start, heroId(foe)); return u ? burst(weaponsOf(u.spells, u.atk, () => FAR), theirs.sheet.ap, 0, 0) / Math.max(1, theirs.sheet.ap) : 0; })();
  const mine = new Map<string, number[]>();
  const powerWith = (d: Duel) => {
    // The bonuses that will still be there next turn.
    const later = bonusOf(d.active, heroId(side)).filter((a) => a.turns !== 1 || a.wait > 0).map((a) => ({ ...a, wait: 0 }));
    const id = later.map((a) => `${a.spell}.${a.n}`).sort().join();
    let l = mine.get(id);
    if (!l) {
      const list = weaponsOf(start.sides[side].hero.spells, boosted(base.atk, later), (s) => s.range.max + (s.rangeBoost ? base.range + total(later, "range") : 0));
      const [ap, mp] = [base.ap + total(later, "ap"), base.mp + total(later, "mp")];
      mine.set(id, (l = Array.from({ length: FAR }, (_, d) => burst(list, ap, mp, d))));
    }
    return l;
  };
  const plain = burst(weaponsOf(start.sides[side].hero.spells, base.atk, () => FAR), base.ap, 0, 0);
  /** What a creature brings: a turn and a half of its hits, and the blows it takes instead of its summoner. */
  const worths = new Map<string, { hit: number; reach: number }>();
  const creature = (u: Unit) => {
    const c = u.mate!.creature as Creature;
    const id = `${u.side}.${c.id}.${c.rank}`;
    let w = worths.get(id);
    if (!w) {
      const s = start.sides[u.side].hero.sheet;
      const own = worthOf(c, { atk: s.atk, life: s.life, mp: s.mp, crit: s.crit, range: s.range });
      const l = weaponsOf(u.spells, own.atk, (x) => x.range.max + (x.rangeBoost ? own.range : 0));
      worths.set(id, (w = { hit: burst(l, own.ap, 0, 0), reach: Math.max(0, ...l.map((x) => x.far)) + own.mp }));
    }
    return w;
  };
  const roads = new Map<string, Map<string, { n: number }>>();
  const road = (to: Cell, from: Cell) => {
    let m = roads.get(key(to));
    if (!m) roads.set(key(to), (m = flood(to, start.walls, 99, start.field)));
    return m.get(key(from))?.n ?? FAR;
  };
  /** What a glyph or a trap does to someone in it. */
  const burns = new Map<string, number>();
  const burn = (d: Duel, l: Ground | LaidBy, x: Unit) => {
    const id = `${l.n}.${l.spell}.${x.id}`;
    let n = burns.get(id);
    if (n === undefined) {
      const by = unitOf(d, heroId(l.side));
      const hits = "kind" in l ? l.kind.effects.flatMap((e) => (e.do === "hit" ? [e.hit] : [])) : l.when === "aura" ? [] : l.hits;
      n = by ? hits.reduce((sum, h) => sum + hit((h.min + h.max) / 2, elementOf(h.el, by.atk.chars), by.atk, x.res), 0) : 0;
      if ("kind" in l) n += l.kind.effects.some((e) => e.do !== "hit") ? 40 : 0;
      else for (const e of l.extras) if (/^(ap|mp)/.test(e.kind)) n += e.min * theirAp * 0.5;
      burns.set(id, n);
    }
    return n;
  };
  const place = (d: Duel, me: Unit, at: Cell) => {
    const threat = threatIn(d);
    const them = d.sides[foe];
    const away = Math.min(FAR - 1, dist(at, them.at));
    const power = powerWith(d)[away];
    const danger = threat[away] * (sees(them.at, at, d.walls) ? 1 : 0.6);
    const long = road(them.at, at);
    // Close enough to act next turn, no closer than needed; otherwise, get nearer.
    return power * 0.4 - danger * (danger > me.hp + me.shield ? 0.45 : 0.22) - (power ? 0.5 : 6) * long + Math.min(me.shield, danger * 1.5) * 0.4
      - d.grounds.reduce((n, g) => n + (g.side === foe && g.when !== "end" && onGround(g, at) ? burn(d, g, me) * 0.7 : 0), 0);
  };
  const value = (d: Duel) => {
    if (d.over !== null) return d.over === side ? 1e6 : -1e6;
    let v = 0;
    for (const u of unitsOf(d)) {
      const sign = u.side === side ? 1 : -1;
      if (u.hero) { v += sign * (u.hp * (sign > 0 ? 0.6 : 1) + (sign < 0 ? u.shield * 0.6 : 0)); continue; }
      const w = creature(u);
      const near = dist(u.at, d.sides[otherSide(u.side)].at) <= w.reach + 2;
      v += sign * (w.hit * (near ? 1.2 : 0.7) + (w.hit ? Math.min(u.hp, 800) * 0.12 : 0));
    }
    const boost = powerWith(d)[0] - plain;
    const lasting = Math.max(0, ...bonusOf(d.active, heroId(side)).map((a) => (a.turns < 0 ? 3 : Math.min(3, a.turns - 1 + a.wait))));
    v += boost * lasting * 0.4;
    for (const a of d.active) if (a.stat === "taken" && a.who === heroId(foe) && a.turns !== 1) v += (plain * a.value * 0.4) / 100;
    const them = unitOf(d, heroId(foe));
    if (them) {
      v += (Math.max(0, them.full.ap - them.ap) * 0.3 + Math.max(0, them.full.mp - them.mp) * 0.12) * theirAp;
      // Where it stands a glyph is sure to work; a trap has to be walked into.
      for (const g of d.grounds) if (g.side === side && g.when !== "end") { if (onGround(g, them.at)) v += burn(d, g, them) * (g.turns > 1 ? 1.1 : 0.8); else if (dist(g.at, them.at) <= 4) v += burn(d, g, them) * 0.12; }
      for (const t of d.traps) if (t.side === side) { const n = road(them.at, t.at); v += burn(d, t, them) * (n <= 1 ? 0.45 : n <= 3 ? 0.35 : n <= 6 ? 0.15 : 0.03); }
    }
    // Poisons and heals to come.
    for (const a of d.active) {
      if (a.stat !== "poison" && a.stat !== "regen") continue;
      const x = unitOf(d, a.who);
      if (!x) continue;
      const n = a.value * Math.min(3, a.turns < 0 ? 3 : a.turns) * (x.hero ? 0.75 : 0.1);
      v += (x.side === side ? 1 : -1) * (a.stat === "poison" ? -n : Math.min(n, (x.max - x.hp) * 0.4));
    }
    const me = unitOf(d, heroId(side));
    return me ? v + place(d, me, me.at) : v;
  };
  return { value, place, road };
}
type Judge = ReturnType<typeof judge>;

/** The cells worth aiming a spell at. */
function aimsOf(d: Duel, u: Unit, s: SimSpell, j: Judge): Cell[] {
  const foes = foesOf(d, u.side);
  const across = foes.find((f) => f.hero)?.at ?? foes[0]?.at ?? u.at;
  if (homeOnly(s)) return [u.at, ...(s.range.max > 0 ? friendsOf(d, u.side).filter((f) => f.id !== u.id).map((f) => f.at) : [])];
  const max = maxRange(d, u, s);
  const near = (n: number, ok: (c: Cell) => boolean, by: (c: Cell) => number) =>
    d.field.cells.filter((c) => { const x = dist(c, u.at); return x >= s.range.min && x <= max && ok(c); }).map((c) => ({ c, n: by(c) })).sort((a, b) => a.n - b.n).slice(0, n).map((x) => x.c);
  if (s.summon) {
    if (s.summon.rows[0].over.length) return d.sides[u.side].mates.map((m) => m.at);
    // Beside the enemy, or as close to it as the spell goes.
    return near(3, (c) => { const b = birthsIn(d, u, s, c); return !!b && typeof b !== "string" && refusalIn(d, u.id, s, c) === null; }, (c) => j.road(across, c));
  }
  // A trap on the way of the enemy, or where a push would throw it.
  if (s.trap) return near(4, (c) => refusalIn(d, u.id, s, c) === null, (c) => Math.abs(j.road(across, c) - 1.5) + j.road(u.at, c) * 0.2);
  const out: Cell[] = foes.map((f) => f.at);
  if (s.glyphs.length) out.push(...near(3, (c) => refusalIn(d, u.id, s, c) === null && s.glyphs.some((g) => onGround({ at: c, zone: g.zone }, across)), (c) => -dist(c, u.at)));
  const wide = [...s.hits, ...s.moves.filter((m) => m.enemy)].reduce((n, h) => Math.max(n, String.fromCharCode(h.shape) === "P" ? 0 : h.p1), 0);
  // From beside the target, when the zone is wide enough: out of sight, or to catch several.
  if (wide > 0 && wide < 9) out.push(...near(5, (c) => dist(c, across) > 0 && dist(c, across) <= wide, (c) => dist(c, across)));
  if (s.moves.some((m) => m.caster || m.ally) && !s.hits.length || s.moves.some((m) => m.kind === "jump")) {
    const busy = new Set(unitsOf(d).map((x) => key(x.at)));
    out.push(...near(4, (c) => !busy.has(key(c)), (c) => -j.place(d, u, c)));
  }
  if (s.moves.some((m) => m.ally) || s.buffs.length || s.gifts.length || s.extras.some((e) => e.to & 14)) out.push(...friendsOf(d, u.side).map((f) => f.at));
  return [...new Map(out.map((c) => [key(c), c])).values()];
}

/** The best turn found for one fighter before `stop`. */
function search(start: Duel, id: number, j: Judge, stop: number, skill = 1): Node {
  const first = unitOf(start, id)!;
  const pool = first.spells.filter((s) => usable(s) && s.level <= (first.atk.level ?? 200) && (s.hits.length || s.buffs.length || s.gifts.length || s.moves.length || s.summon || s.extras.length || s.glyphs.length || s.trap) && !s.dies);
  const late = () => performance.now() > stop;
  // Going easy: part of the AP stays unused.
  const allowed = skill < 1 ? Math.max(4, Math.round(first.ap * skill)) : Infinity;
  const casts = (n: Node): Node[] => {
    const u = unitOf(n.d, id);
    if (!u || n.d.over !== null) return [];
    const out: Node[] = [];
    for (const s of pool) {
      if (late()) break;
      if (n.spent + costIn(n.d, u, s) > allowed || limitIn(n.d, u, s)) continue;
      for (const aim of aimsOf(n.d, u, s, j)) {
        if (refusalIn(n.d, id, s, aim) !== null) continue;
        const { duel, event } = castIn(n.d, id, s, aim, null);
        // Nothing hit, nothing gained, nobody moved: a waste.
        if (!event.hurt.length && !event.gave.length && !event.born.length && !event.moved && !event.healed && !event.notes.length && !event.laid) continue;
        out.push({ d: duel, acts: [...n.acts, { who: id, spell: s.id, aim }], score: j.value(duel), spent: n.spent + event.ap });
      }
    }
    return out;
  };
  /** The AP left are worth something, at the rate of what the fighter does best. */
  const rate = Math.max(0, ...weaponsOf(pool, first.atk, () => FAR).slice(0, 1).map((w) => w.avg / w.ap)) * 0.75;
  const hope = (n: Node) => { const u = unitOf(n.d, id); return n.score + (u && n.d.over === null ? u.ap * rate : 0); };
  const mover = !first.hero;
  const spot = (d: Duel, u: Unit, c: Cell) => (mover ? -j.road(d.sides[otherSide(u.side)].at, c) : j.place(d, u, c));
  const cellsFrom = (d: Duel, u: Unit) => [...roadsOf(d, id).values()].filter((x) => x.from !== null);

  let top: Node = { d: start, acts: [], score: j.value(start), spent: 0 };
  let beam: Node[] = [top];
  // Places to start from: those where the most can be done, then those that are good to stand on.
  const reachable = cellsFrom(start, first);
  const targets = foesOf(start, first.side);
  const attacks = pool.filter((s) => s.hits.length && costIn(start, first, s) <= first.ap).map((s) => ({ s, far: maxRange(start, first, s), w: (spellHit(s.hits, s.status === "random", first.atk, NONE)?.avg ?? 0) / Math.max(1, s.ap) })).sort((a, b) => b.w - a.w).slice(0, 10);
  const screens = new Set([...start.walls, ...targets.filter((t) => !t.hero).map((t) => key(t.at))]);
  const promise = (c: Cell) => Math.max(0, ...targets.map((t) => { const x = dist(c, t.at); const clear = sees(c, t.at, screens); const a = attacks.find(({ s, far }) => x >= s.range.min && x <= far && (!s.range.line || c.x === t.at.x || c.y === t.at.y) && (clear || s.range.sight === false)); return a ? a.w * (t.hero ? 1 : 0.6) : 0; })) * first.ap;
  const rated = reachable.map(({ c, n }) => ({ c, v: promise(c) + spot(start, first, c) - n })).sort((a, b) => b.v - a.v).slice(0, STARTS);
  for (const { c } of rated) {
    const w = walkIn(start, id, c);
    if (w) beam.push({ d: w.duel, acts: [{ who: id, walk: c }], spent: 0, score: j.value(w.duel) + (mover ? spot(start, first, c) - spot(start, first, first.at) : 0) });
  }
  const seen = new Set<string>();
  const done: Node[] = [...beam];
  for (let depth = 0; depth < 12 && beam.length && !late(); depth++) {
    const next: (Node & { hope: number })[] = [];
    for (const n of beam) for (const c of casts(n)) {
      // The same casts in another order often give the same fight.
      const u = unitOf(c.d, id);
      const same = `${Math.round(c.score)}|${u?.ap}|${u ? key(u.at) : ""}|${u?.casts.length}`;
      if (seen.has(same)) continue;
      seen.add(same);
      next.push({ ...c, hope: hope(c) });
    }
    beam = next.sort((a, b) => b.hope - a.hope).slice(0, WIDTH);
    done.push(...next.sort((a, b) => b.score - a.score).slice(0, 6));
  }
  done.sort((a, b) => b.score - a.score);
  top = done[0];
  // The MP left: to a better place, once everything is cast.
  for (const n of done.slice(0, 5)) {
    const u = unitOf(n.d, id);
    if (!u || n.d.over !== null || u.mp <= 0) continue;
    const here = spot(n.d, u, u.at);
    const best = cellsFrom(n.d, u).map((x) => ({ c: x.c, v: spot(n.d, u, x.c) - x.n * 0.1 })).sort((a, b) => b.v - a.v)[0];
    if (!best || best.v <= here + 1) continue;
    const w = walkIn(n.d, id, best.c);
    if (w && n.score + best.v - here > top.score) {
      const last = n.acts.at(-1);
      // Two walks in a row are one, when it can be done in one.
      const straight = last && "walk" in last ? walkIn(start, id, best.c) : null;
      top = { d: straight?.duel ?? w.duel, acts: straight ? [{ who: id, walk: best.c }] : [...n.acts, { who: id, walk: best.c }], spent: n.spent, score: n.score + best.v - here };
    }
  }
  return top;
}

/** The turn of the side that plays: its hero, then its summons one after the other. `ms`: time it may take. `skill`: 1 plays the best turn found, 0.5 uses half of its AP. */
export function think(all: Duel, { ms, skill = 1 }: { ms: number; skill?: number }): Act[] {
  const side = all.playing;
  const d = veiled(all, side);
  const from = performance.now();
  const hero = heroId(side);
  if (d.over !== null || !unitOf(d, hero)) return [];
  const j = judge(side, d);
  let best = search(d, hero, j, from + ms * 0.7, skill);
  const acts = [...best.acts];
  const mates = friendsOf(best.d, side).filter((u) => !u.hero && (u.mp > 0 || u.spells.some(usable)));
  mates.forEach((m, i) => {
    if (best.d.over !== null || !unitOf(best.d, m.id)) return;
    const now = performance.now();
    best = search(best.d, m.id, j, now + Math.max(8, (from + ms - now) / (mates.length - i)));
    acts.push(...best.acts);
  });
  return acts;
}
