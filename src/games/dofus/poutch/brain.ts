import { BOMBS } from "./duel-bombs";
import { bonusOf, boosted, total } from "./bonus";
import { elementOf, hit, pushHit, spellHit, type Attacker, type Element, type Target } from "./damage";
import { birthsIn, castIn, costIn, foesOf, friendsOf, heroId, homeOnly, lanceIn, limitIn, maxRange, onGround, refusalIn, roadsOf, sideOf, unitOf, unitsOf, usable, veiled, walkIn, type Duel, type Ground, type LaidBy, type Seat, type Unit } from "./duel";
import { dist, flood, inside, inZone, key, sees, type Cell, type Field } from "./grid";
import { STATE_KINDS, type BuffStat, type State } from "../spell-damage";
import { EL, LAUNCHES } from "./script";
import { outside, planOf } from "./plans";
import { ALCHEMY, brewsOf } from "./brews";
import { chainsOf } from "./chains";
import { crashFrom, hopedPush, reachOf, thrustOf } from "./pushes";
import { elementsIn, PUSHER } from "./variants";
import { isVial, vialIn } from "./vials";
import { harmOf, harms, sightOf } from "./script-sight";
import { type SimSpell } from "./spells";
import { worthOf, type Creature } from "./summons";

/**
 * How the computer plays a duel: it tries many turns on a copy of the fight, for a limited time, and keeps the one that leaves it best off.
 * It weighs the damage dealt, its bonuses and shields for the turns to come, what the players across can still do with their AP and MP, its summons, its traps and
 * glyphs, and where it stands. It does not know the traps of the other side. A good opponent, not a perfect one.
 */
export type Act = { who: number; walk: Cell } | { who: number; spell: number; aim: Cell };
type Weapon = { once: boolean; avg: number; ap: number; far: number; per: number };
/** `spent`: the AP used so far. */
type Node = { d: Duel; acts: Act[]; score: number; spent: number };

const NONE: Target = { resistPct: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, resistFlat: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 } };
const FAR = 40;
const WIDTH = 14;
const STARTS = 14;
/** How many of the best turns so far look for a better place between two casts. */
const STEPPING = 4;
/** Share of the time an Eniripsa gives to its vials. */
const BREWING = 0.3;

/** What a cast deals on average, a push counted for its chance to be stopped. */
const strengthOf = (s: SimSpell, atk: Attacker) => (s.hits.length ? (spellHit(s.hits, s.status === "random", atk, NONE, { weapon: !!s.weapon })?.avg ?? 0) : 0) + (thrustOf(s) ? hopedPush(s, atk, NONE) : 0);
/** The attacks of someone, the best use of an AP first. */
function weaponsOf(spells: SimSpell[], atk: Attacker, far: (s: SimSpell) => number): Weapon[] {
  return spells.filter((s) => usable(s) && (s.hits.length || thrustOf(s))).map((s) => ({ once: s.dies,
    avg: strengthOf(s, atk), ap: Math.max(1, s.ap), far: reachOf(s, far(s)), per: s.dies ? 1 : Math.min(s.perTurn ?? 9, s.perTarget ?? 9, s.cooldown > 0 ? 1 : 9),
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

/** The bonuses to have before a push. */
const PRIMES = new Set<BuffStat>(["ap", "power", "pushDmg"]);

/** A push against a wall must be worth this many times its best blow, AP for AP, before a fighter builds its turns on pushes. */
const SHOVER = 1.25;

/** An enemy or a teammate still standing is worth more than its life: whoever falls plays no more. Only counts between teams. */
const STANDING = 900;

/** How much the computer fears the blows it may take: tried over whole fights with every sample build, more caution makes it hide behind its creatures and never strike. */
const BOLD = 0.3;

/** Will this state still hold when its next turn comes? A state lasts until a turn of whoever gave it: one turn given to an enemy covers all of its next one. */
const stopped = (d: Duel, u: Unit, stat: State) => u.is[stat] && bonusOf(d.active, u.id).some((a) => a.stat === stat && (a.turns !== 1 || a.seat !== u.seat));
/** What a state takes from who has it, in life points a turn, beside what is counted elsewhere (the blows of a peaceful one). */
const BURDEN: Partial<Record<State, number>> = { grounded: 70, unhealable: 90, disarmed: 60, peaceful: 60, rooted: 25 };
/** And what it brings. */
const BOON: Partial<Record<State, number>> = { free: 30, hidden: 160, steady: 25, fixed: 25 };
/** Marks whose effect only shows later, for the side that put them. */
const MARK: Partial<Record<BuffStat, number>> = { vulture: 45, communion: 60, guarded: 90, rebirth: 60, infusion: 40, libation: 70, bond: 25, penance: 25 };
/** A vial of the Eniripsa: empty, full of something nobody needs, and the share of its gift that counts before somebody comes for it. */
const VIALS = { empty: 25, full: 40, share: 0.6 };
/** The heal and the characteristic a full vial gives (spells 25803 to 25806, second rank). */
const VIAL_GIFT = { heal: 20, stat: 150 };
/** The share of a blow to come that counts already: the enemy may be gone by then. */
const CHARGED = 0.4;
/** Damage a point of pushback resistance taken away brings: some fourteen cells of pushes against something in the turns it lasts, a quarter of a point each. */
const SOFTENED = 3.5;
/** Who hides is harder to strike. */
const HARD = 0.35;

/** What the fight is worth for the player of this seat. */
function judge(seat: Seat, start: Duel, planned = true) {
  const side = sideOf(seat);
  const team = start.players.length > 2;
  /** The players across, still standing. */
  const heroes = (d: Duel) => foesOf(d, side).filter((u) => u.hero);
  /** What a player across can do next turn from each distance, with the AP, MP, range and power it has left. */
  const threats = new Map<string, number[]>();
  const feared = new WeakMap<Unit, number[]>();
  const threatOf = (d: Duel, u: Unit) => {
    const kept = feared.get(u);
    if (kept) return kept;
    const [ap, mp] = [Math.round(u.ap), Math.round(u.mp)];
    const id = `${u.seat}.${ap}.${mp}.${u.range}.${u.atk.power}.${u.atk.damage}.${u.atk.finalPct ?? 0}.${Object.values(u.atk.chars).join("_")}.${stopped(d, u, "peaceful")}.${stopped(d, u, "disarmed")}`;
    let l = threats.get(id);
    if (!l) {
      const list = stopped(d, u, "peaceful") ? [] : weaponsOf(u.spells.filter((s) => !s.weapon || !stopped(d, u, "disarmed")), u.atk, (s) => maxRange(d, u, s));
      threats.set(id, (l = Array.from({ length: FAR }, (_, n) => burst(list, ap, mp, n))));
    }
    feared.set(u, l);
    return l;
  };
  /** What an AP of a player across is worth: taking one away counts even when no whole spell goes with it. */
  const apWorth = new Map(heroes(start).map((u) => { const ap = start.players[u.seat].hero.sheet.ap; return [u.seat, burst(weaponsOf(u.spells, u.atk, () => FAR), ap, 0, 0) / Math.max(1, ap)] as const; }));
  const theirAp = (x: Unit) => apWorth.get(x.seat) ?? 0;
  /** The players of this side whose gear is made to push. */
  const pushers = friendsOf(start, side).filter((u) => u.hero && (u.atk.pushDamage ?? 0) >= PUSHER).map((u) => u.id);
  const powers = new Map<string, number[]>();
  const held = new WeakMap<Duel, Partial<Record<Seat, number[]>>>();
  /** What a player of this side can do from each distance next turn, with the bonuses that will still be there. */
  const powerWith = (d: Duel, of: Seat) => {
    const kept = held.get(d)?.[of];
    if (kept) return kept;
    const { sheet, spells } = start.players[of].hero;
    const later = bonusOf(d.active, heroId(of)).filter((a) => a.turns !== 1 || a.wait > 0).map((a) => ({ ...a, wait: 0 }));
    const id = `${of}:${later.map((a) => `${a.seat}.${a.spell}.${a.n}`).sort().join()}`;
    let l = powers.get(id);
    if (!l) {
      const list = weaponsOf(spells, boosted(sheet.atk, later), (s) => s.range.max + (s.rangeBoost ? sheet.range + total(later, "range") : 0));
      const [ap, mp] = [sheet.ap + total(later, "ap"), sheet.mp + total(later, "mp")];
      powers.set(id, (l = Array.from({ length: FAR }, (_, n) => burst(list, ap, mp, n))));
    }
    held.set(d, { ...held.get(d), [of]: l });
    return l;
  };
  const plains = new Map(friendsOf(start, side).filter((u) => u.hero).map((u) => { const h = start.players[u.seat].hero; return [u.seat, burst(weaponsOf(h.spells, h.sheet.atk, () => FAR), h.sheet.ap, 0, 0)] as const; }));
  const plain = plains.get(seat) ?? 0;
  const plan = planned ? planOf(start.players[seat].hero.cls) : null;
  const self = start.players[seat];
  const known = new Map(self.hero.spells.map((s) => [s.id, s.name[0]]));
  /** Hurt enough to protect itself rather than strike. */
  const hurt = self.hp < self.max * 0.5;
  const wanted = plan && (self.hp < self.max * 0.35 && plan.hurt ? plan.hurt : ((plan.by && plan.by[elementsIn(self.hero.sheet)[0]]) ?? plan.near));
  /** What the plan of the class thinks of the spells cast this turn. */
  const habit = (d: Duel) => {
    if (!plan) return 0;
    let n = 0;
    for (const c of d.players[seat].casts.slice(self.casts.length)) {
      const name = known.get(c.spell);
      if (!name) continue;
      if (start.turn <= 2 && plan.open.includes(name)) n += 0.05;
      if (plan.guard.includes(name)) n += hurt ? 0.08 : start.turn > 2 ? -0.03 : 0;
      if (plan.keep.includes(name)) n += 0.03;
    }
    return n * plain;
  };
  /** What a creature brings: a turn and a half of its hits, and the blows it takes instead of its summoner. */
  const worths = new Map<string, { hit: number; reach: number; /** Its attack is its end. */ once: boolean }>();
  const creature = (u: Unit) => {
    const c = u.mate!.creature as Creature;
    const id = `${u.seat}.${c.id}.${c.rank}`;
    let w = worths.get(id);
    if (!w) {
      const s = start.players[u.seat].hero.sheet;
      const own = worthOf(c, { atk: s.atk, life: s.life, mp: s.mp, crit: s.crit, range: s.range });
      const l = weaponsOf(u.spells, own.atk, (x) => x.range.max + (x.rangeBoost ? own.range : 0));
      worths.set(id, (w = { hit: burst(l, own.ap, 0, 0), reach: Math.max(0, ...l.map((x) => x.far)) + own.mp, once: l.length > 0 && l.every((x) => x.once) }));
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
      const by = unitOf(d, heroId(l.seat));
      const hits = "kind" in l ? l.kind.effects.flatMap((e) => (e.do === "hit" ? [e.hit] : [])) : l.when === "aura" ? [] : l.hits;
      if (l.script) { n = by && !("when" in l && l.when === "aura") ? harmOf(l.script[0], l.script[1], by.atk, x.res) + (harms(l.script[0], l.script[1]) ? 40 : 0) : 0; burns.set(id, n); return n; }
      n = by ? hits.reduce((sum, h) => sum + hit((h.min + h.max) / 2, elementOf(h.el, by.atk.chars), by.atk, x.res), 0) : 0;
      if ("kind" in l) n += l.kind.effects.some((e) => e.do !== "hit") ? 40 : 0;
      else for (const e of l.extras) if (/^(ap|mp)/.test(e.kind)) n += e.min * theirAp(x) * 0.5;
      burns.set(id, n);
    }
    return n;
  };
  const blasts = new Map<string, number>();
  const blastOf = (spell: number, rank: number, by: Unit, x: Unit) => {
    const id = `${spell}.${rank}.${by.atk.power}.${x.id}`;
    let n = blasts.get(id);
    if (n === undefined) blasts.set(id, (n = harmOf(spell, rank, by.atk, x.res)));
    return n;
  };
  /** What a waiting line will bring: the blows of a poison, for sure when it goes off each turn, perhaps when it waits for something else. */
  const waits = new Map<string, number>();
  const ahead = (d: Duel, a: Duel["active"][number]) => {
    const { line, by } = a.hook!;
    if (!EL[line.a] && !LAUNCHES.has(line.a)) return 0;
    const x = unitOf(d, a.who);
    const from = x && unitOf(d, by);
    if (!x || !from || (x.side === from.side && x.id === from.id && !EL[line.a])) return 0;
    const id = `${a.spell}.${a.n}.${a.who}.${from.atk.power}`;
    let n = waits.get(id);
    if (n === undefined) waits.set(id, (n = EL[line.a] ? hit((line.dice + Math.max(line.dice, line.side)) / 2, elementOf(EL[line.a], from.atk.chars), from.atk, x.res) : harmOf(line.dice, line.side || undefined, from.atk, x.res)));
    const sure = line.on!.some((k) => k === "TB" || k === "TE");
    // A poison laid on an enemy, or a blow of a creature of one's own waiting for the enemy.
    return (x.side === side ? -1 : 1) * n * (sure ? Math.min(3, a.turns < 0 ? 3 : a.turns) * 0.75 : 0.35) * (x.hero ? 1 : 0.1);
  };
  /** The way to the closest player across. */
  const nearest = (d: Duel, at: Cell) => Math.min(FAR, ...heroes(d).map((u) => road(u.at, at)));
  /** How far the best attacks of the player strike, when they need to see. Null when some do not: hiding is no cover then. */
  const eye = (() => {
    const { sheet, spells } = self.hero;
    const l = spells.filter((s) => usable(s) && s.hits.length).map((s) => ({ s, w: (spellHit(s.hits, s.status === "random", sheet.atk, NONE, { weapon: !!s.weapon })?.avg ?? 0) / Math.max(1, s.ap) }));
    const good = l.filter((x) => x.w >= Math.max(0, ...l.map((y) => y.w)) * 0.6).map((x) => x.s);
    return !good.length || good.some((s) => s.range.sight === false && s.range.max > 3) ? null : { far: Math.max(...good.map((s) => s.range.max + (s.rangeBoost ? sheet.range : 0))), mp: sheet.mp };
  })();
  /** Nobody has aimed at a player across for two turns: waiting behind a wall is good while the others come, not when nobody does. */
  const stale = start.turn > 2 && !start.players.some((p, i) => p.casts.some((c) => c.turn >= start.turn - 1 && c.on !== null && foesOf(start, sideOf(i as Seat)).some((u) => u.hero && u.id === c.on)));
  const views = new Map<string, Map<string, number>>();
  /** The steps from each cell to one where this target can be struck. Its own creatures that never move stand in the way like walls. */
  const toSee = (to: Cell, still: string[]) => {
    const id = `${key(to)}|${still.join()}`;
    let m = views.get(id);
    if (m) return m;
    const walls = still.length ? new Set([...start.walls, ...still]) : start.walls;
    let ring = start.field.cells.filter((c) => { const n = dist(c, to); return n > 0 && n <= eye!.far && !walls.has(key(c)) && sees(c, to, walls); });
    views.set(id, (m = new Map(ring.map((c) => [key(c), 0]))));
    for (let n = 1; ring.length; n++) {
      const next: Cell[] = [];
      for (const c of ring) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = { x: c.x + dx, y: c.y + dy };
        if (m.has(key(x)) || walls.has(key(x)) || !inside(x, start.field)) continue;
        m.set(key(x), n);
        next.push(x);
      }
      ring = next;
    }
    return m;
  };
  /** The MP missing to strike somebody next turn, walls in the way. */
  const blind = (d: Duel, at: Cell) => {
    if (!eye || !stale) return 0;
    const still = unitsOf(d).filter((u) => u.mate && u.side === side && u.full.mp <= 0).map((u) => key(u.at)).sort();
    return Math.max(0, Math.min(FAR, ...heroes(d).map((u) => toSee(u.at, still).get(key(at)) ?? FAR)) - eye.mp);
  };
  const place = (d: Duel, me: Unit, at: Cell) => {
    const power = powerWith(d, me.hero ? me.seat : seat);
    let best = 0;
    const blows: number[] = [];
    for (const u of heroes(d)) {
      const away = Math.min(FAR - 1, dist(at, u.at));
      best = Math.max(best, power[away]);
      blows.push(threatOf(d, u)[away] * (sees(u.at, at, d.walls) ? 1 : 0.6));
    }
    // They will not all go for the same one: the worst counts whole, the others in part. Else a team would only run away.
    const worst = Math.max(0, ...blows);
    const danger = (worst + (blows.reduce((n, x) => n + x, 0) - worst) * 0.25) * BOLD * (me.is.hidden ? HARD : 1);
    const long = nearest(d, at);
    // Out of sight of everybody, and too far to come out next turn: its attacks are worth little there, however close as the crow flies.
    const lost = me.hero && me.seat === seat ? Math.min(8, blind(d, at)) : 0;
    if (lost) best *= 0.5;
    // Close enough to act next turn, no closer than needed; otherwise, get nearer.
    const far = wanted && me.hero && me.seat === seat ? Math.min(6, outside(wanted, Math.min(...heroes(d).map((u) => dist(at, u.at))))) * plan!.hold * plain * 0.02 : 0;
    return best * 0.4 - far - danger * (danger > me.hp + me.shield ? 0.45 : 0.22) - (best ? 0.5 : 6) * long - lost * plain * 0.03 + Math.min(me.shield, danger * 1.5) * 0.4
      - d.grounds.reduce((n, g) => n + (sideOf(g.seat) !== side && g.when !== "end" && onGround(g, at) ? burn(d, g, me) * 0.7 : 0), 0);
  };
  /** The same, kept for a fight: many spells ask it of the same cells. */
  const stands = new WeakMap<Duel, Map<string, number>>();
  const stand = (d: Duel, me: Unit, at: Cell) => {
    let m = stands.get(d);
    if (!m) stands.set(d, (m = new Map()));
    const id = `${me.id}.${key(at)}`;
    let n = m.get(id);
    if (n === undefined) m.set(id, (n = place(d, me, at)));
    return n;
  };
  /** What more base damage on a spell brings to one cast of it. */
  const charges = new Map<string, number>();
  const charged = (spell: number, more: number) => {
    const id = `${spell}.${more}`;
    let n = charges.get(id);
    if (n === undefined) {
      const el = self.hero.spells.find((s) => s.id === spell)?.hits[0]?.el;
      charges.set(id, (n = el ? hit(more, elementOf(el, self.hero.sheet.atk.chars), self.hero.sheet.atk, NONE) : 0));
    }
    return n;
  };
  /** What a full vial gives to the one who strikes it: a heal, and its characteristic for three turns, which only helps who hits in that element. */
  const boosts = new Map<string, number>();
  const giftOf = (d: Duel, vial: Unit, x: Unit, el: Element) => {
    const id = `${x.seat}.${el}`;
    let more = boosts.get(id);
    if (more === undefined) {
      const { sheet, spells } = start.players[x.seat].hero;
      const atk = { ...sheet.atk, chars: { ...sheet.atk.chars, [el]: sheet.atk.chars[el] + VIAL_GIFT.stat } };
      const turn = (a: Attacker) => burst(weaponsOf(spells, a, () => FAR), sheet.ap, 0, 0);
      boosts.set(id, (more = Math.max(0, turn(atk) - turn(sheet.atk))));
    }
    const from = unitOf(d, heroId(vial.seat));
    const heal = from ? VIAL_GIFT.heal * (1 + (from.atk.chars[el] + from.atk.power) / 100) + from.aid.heal : 0;
    return more * 1.2 + Math.min(heal, x.max - x.eroded - x.hp) * 0.6;
  };
  const value = (d: Duel) => {
    if (d.over !== null) return d.over === side ? 1e6 : -1e6;
    let v = 0;
    const across = heroes(d);
    for (const u of unitsOf(d)) {
      const sign = u.side === side ? 1 : -1;
      if (u.hero) {
        v += sign * (u.hp * (sign > 0 ? 0.6 : 1) + (sign < 0 ? u.shield * 0.6 : 0));
        // The lower its life, the more each blow or heal counts: that is what makes a team hit the same enemy.
        if (team) v += sign * (STANDING + STANDING * Math.sqrt(Math.max(0, u.hp) / u.max));
        continue;
      }
      // A bomb is worth its blast to come, for whoever stands close to it.
      const bomb = BOMBS[u.mate!.creature.id];
      if (bomb) {
        const by = unitOf(d, heroId(u.seat));
        const combo = d.active.reduce((n, a) => n + (a.who === u.id && a.stat === "combo" ? a.value : 0), 0);
        if (by) v += sign * Math.max(0, ...unitsOf(d).filter((x) => x.hero && x.side !== u.side).map((x) => { const n = dist(u.at, x.at); return blastOf(bomb.blast, u.mate!.creature.rank, by, x) * (1.4 + combo / 100) * (n <= 2 ? 0.33 : n <= 4 ? 0.24 : n <= 7 ? 0.15 : 0.03); }));
        continue;
      }
      // A vial is worth what it will give to those who come and strike it.
      if (isVial(u.mate!.creature.id)) {
        const holds = vialIn(d, u);
        v += sign * (holds && holds !== "empty" ? VIALS.full + Math.max(0, ...unitsOf(d).filter((x) => x.hero && x.side === u.side && dist(u.at, x.at) <= 6).map((x) => giftOf(d, u, x, holds))) * VIALS.share : VIALS.empty);
        continue;
      }
      const w = creature(u);
      const near = unitsOf(d).some((x) => x.hero && x.side !== u.side && dist(u.at, x.at) <= w.reach + 2);
      v += sign * (w.hit * (near ? 1.2 : 0.7) + (w.hit ? Math.min(u.hp, 800) * 0.12 : 0) + u.hp * 0.04) * (w.once ? 0.25 : 1) * (d.active.some((a) => a.stat === "cortege" && a.seat === u.seat) ? 0.5 : 1);
    }
    for (const u of friendsOf(d, side)) {
      if (!u.hero) continue;
      const lasting = Math.max(0, ...bonusOf(d.active, u.id).map((a) => (a.turns < 0 ? 3 : Math.min(3, a.turns - 1 + a.wait))));
      if (lasting) v += (powerWith(d, u.seat)[0] - (plains.get(u.seat) ?? 0)) * lasting * 0.4;
      // Its shield protects a teammate as well; that of the player is counted with the danger where it stands.
      if (u.seat !== seat) v += Math.min(u.shield, 1500) * 0.3;
    }
    // A spell that hits harder in a turn or two (Mot Secret, Colère de Iop): it is worth waiting for.
    for (const a of d.active) if (a.stat === "base" && a.who === heroId(seat) && (a.wait > 0 || a.turns !== 1)) v += charged(a.spell, a.value) * CHARGED;
    for (const a of d.active) if (a.stat === "taken" && a.turns !== 1 && across.some((u) => u.id === a.who)) v += (plain * a.value * 0.4) / 100;
    // Less pushback resistance (Peinture de Guerre) is worth what those who push for a living will do with it: on the one they can go and push, above all.
    if (pushers.length) for (const u of across) {
      const cut = d.active.reduce((n, a) => n + (a.stat === "pushRes" && a.value < 0 && a.who === u.id && a.turns !== 1 && sideOf(a.seat) === side ? -a.value : 0), 0);
      if (cut) v += cut * SOFTENED * Math.max(0, ...pushers.map((p) => unitOf(d, p)).map((p) => (p ? (dist(p.at, u.at) <= p.full.mp + 5 ? 1 : 0.25) : 0)));
    }
    // A Massacre is worth the enemies who stand around; a Sentence what it will do to them, less what they avoid by walking away first.
    for (const a of d.active) if (a.stat === "sentence" || a.stat === "massacre") {
      const x = unitOf(d, a.who);
      const near = x ? foesOf(d, side).filter((u) => u.id !== x.id && dist(u.at, x.at) <= 2) : [];
      if (a.stat === "massacre") { v += plain * 0.1 * near.length; continue; }
      const by = near.length ? unitOf(d, heroId(a.seat)) : undefined;
      const line = by?.spells.find((s) => s.id === a.spell)?.extras.find((e) => e.kind === "sentence");
      if (by && line) for (const u of near) v += hit((line.min + line.max) / 2, "fire", by.atk, u.res) * (u.hero ? 0.4 : 0.08);
    }
    for (const them of across) {
      v += (Math.max(0, them.full.ap - them.ap) * 0.3 + Math.max(0, them.full.mp - them.mp) * 0.12) * theirAp(them);
      // Where it stands a glyph is sure to work; a trap has to be walked into.
      for (const g of d.grounds) if (sideOf(g.seat) === side && g.when !== "end") { if (onGround(g, them.at)) v += burn(d, g, them) * (g.turns > 1 ? 1.1 : 0.8); else if (dist(g.at, them.at) <= 4) v += burn(d, g, them) * 0.12; }
    }
    // The states: a burden for one side is a boon for the other. They only count for the players.
    for (const u of unitsOf(d)) if (u.hero) for (const k of STATE_KINDS) v += (u.side === side ? 1 : -1) * ((u.is[k] ? (BOON[k] ?? 0) : 0) - (stopped(d, u, k) ? (BURDEN[k] ?? 0) : 0));
    for (const u of across) { const cut = bonusOf(d.active, u.id).reduce((n, a) => n + (a.stat === "erosion" ? a.value : 0), 0); if (cut) v += cut * 6; }
    for (const a of d.active) if (MARK[a.stat] && unitOf(d, a.who)) v += (sideOf(a.seat) === side ? 1 : -1) * MARK[a.stat]! * (unitOf(d, a.who)?.hero ? 1 : 0.6);
    // A trap works once: only the enemy most likely to step on it counts.
    for (const t of d.traps) if (sideOf(t.seat) === side) v += Math.max(0, ...across.map((u) => { const n = road(u.at, t.at); return burn(d, t, u) * (n <= 1 ? 0.45 : n <= 3 ? 0.35 : n <= 6 ? 0.15 : 0.03); }));
    // Poisons and heals to come.
    for (const a of d.active) {
      if (a.stat === "hook") { v += ahead(d, a); continue; }
      if (a.stat !== "poison" && a.stat !== "regen") continue;
      const x = unitOf(d, a.who);
      if (!x) continue;
      const n = a.value * Math.min(3, a.turns < 0 ? 3 : a.turns) * (x.hero ? 0.75 : 0.1);
      v += (x.side === side ? 1 : -1) * (a.stat === "poison" ? -n : Math.min(n, (x.max - x.hp) * 0.4));
    }
    const me = unitOf(d, heroId(seat));
    return v + habit(d) + (me ? place(d, me, me.at) : 0);
  };
  return { value, place, stand, road, nearest };
}
type Judge = ReturnType<typeof judge>;

const rings = new WeakMap<Field, Map<number, Cell[]>>();
/** The cells of the board this far from one of them. */
function ring(field: Field, from: Cell, min: number, max: number): Cell[] {
  let m = rings.get(field);
  if (!m) rings.set(field, (m = new Map()));
  const id = (((from.x + 64) * 128 + from.y + 64) * 64 + Math.min(63, min)) * 128 + Math.min(127, max);
  let l = m.get(id);
  if (!l) m.set(id, (l = field.cells.filter((c) => { const n = dist(c, from); return n >= min && n <= max; })));
  return l;
}

/** The cells worth aiming a spell at. */
function aimsOf(d: Duel, u: Unit, s: SimSpell, j: Judge): Cell[] {
  const foes = foesOf(d, u.side);
  // The closest player across.
  const across = foes.filter((f) => f.hero).sort((a, b) => dist(a.at, u.at) - dist(b.at, u.at))[0]?.at ?? foes[0]?.at ?? u.at;
  if (homeOnly(s)) return [u.at, ...(s.range.max > 0 ? friendsOf(d, u.side).filter((f) => f.id !== u.id).map((f) => f.at) : [])];
  const max = maxRange(d, u, s);
  const sight = s.script ? sightOf(s.id) : null;
  // Ranked first, checked after, and only until enough cells pass: whether a cell is allowed costs far more to know than where it ranks.
  const near = (n: number, ok: (c: Cell) => boolean, by: (c: Cell) => number) => {
    const out: Cell[] = [];
    for (const { c } of ring(d.field, u.at, s.range.min, max).map((c) => ({ c, n: by(c) })).sort((a, b) => a.n - b.n)) {
      if (!ok(c)) continue;
      out.push(c);
      if (out.length >= n) break;
    }
    return out;
  };
  if (s.lance) {
    const lance = lanceIn(d, u.seat)?.at;
    // On somebody, on the Lance, or on the free cells from which the most enemies are reached.
    const hit = (c: Cell) => foes.filter((f) => s.hits.some((h) => inZone(h.shape, h.p1, h.p2, u.at, c, f.at))).length;
    const free = near(4, (c) => refusalIn(d, u.id, s, c) === null && (!s.hits.length || hit(c) > 0), (c) => dist(c, across) - 6 * hit(c));
    return [...new Map([...foes.map((f) => f.at), u.at, ...(lance ? [lance] : []), ...free].map((c) => [key(c), c])).values()];
  }
  if (s.summon) {
    if (s.summon.rows[0].over.length) return d.players[u.seat].mates.map((m) => m.at);
    // Beside the enemy, or as close to it as the spell goes.
    return near(3, (c) => { const b = birthsIn(d, u, s, c); return !!b && typeof b !== "string" && refusalIn(d, u.id, s, c) === null; }, (c) => j.road(across, c));
  }
  // A trap on the way of the enemy, or where a push would throw it.
  if (s.trap) return near(4, (c) => refusalIn(d, u.id, s, c) === null, (c) => Math.abs(j.road(across, c) - 1.5) + j.road(u.at, c) * 0.2);
  const out: Cell[] = [...foes, ...friendsOf(d, u.side).filter((f) => f.mate && isVial(f.mate.creature.id))].map((f) => f.at);
  // A blow that grows for its next cast (Colère de Iop) is worth casting on nobody, when nobody is close enough: it will be ready with the enemy.
  if (s.hits.length && s.takenCell !== true && s.buffs.some((b) => b.stat === "base" && b.delay > 0) && !foes.some((f) => dist(f.at, u.at) <= max)) {
    const busy = new Set(unitsOf(d).map((x) => key(x.at)));
    out.push(...near(1, (c) => !busy.has(key(c)) && refusalIn(d, u.id, s, c) === null, (c) => dist(c, across)));
  }
  // One blow for an enemy and for a full vial of the team: what it holds costs nothing more.
  const vials = s.hits.some((h) => h.p1 > 0) ? friendsOf(d, u.side).filter((f) => f.mate && isVial(f.mate.creature.id) && vialIn(d, f) !== "empty") : [];
  if (vials.length) {
    const hits = (c: Cell, l: Unit[]) => l.some((f) => s.hits.some((h) => inZone(h.shape, h.p1, h.p2, u.at, c, f.at)));
    out.push(...near(2, (c) => hits(c, vials) && hits(c, foes) && refusalIn(d, u.id, s, c) === null, (c) => dist(c, across)));
  }
  if (sight) {
    const taken = new Set(unitsOf(d).map((x) => key(x.at)));
    const free = (c: Cell) => (s.takenCell !== true || taken.has(key(c))) && refusalIn(d, u.id, s, c) === null;
    if (sight.self || sight.mates || !sight.foes) out.push(u.at, ...friendsOf(d, u.side).map((f) => f.at));
    if (sight.wide) out.push(...near(4, (c) => dist(c, across) > 0 && dist(c, across) <= sight.wide && free(c), (c) => dist(c, across)));
    if (sight.lays) out.push(...near(3, free, (c) => j.road(across, c)));
    if (sight.leaps || s.takenCell !== true) out.push(...near(sight.leaps ? 4 : 1, (c) => !taken.has(key(c)) && free(c), (c) => -j.stand(d, u, c)));
    return [...new Map(out.map((c) => [key(c), c])).values()];
  }
  if (s.glyphs.length) out.push(...near(3, (c) => refusalIn(d, u.id, s, c) === null && s.glyphs.some((g) => onGround({ at: c, zone: g.zone }, across)), (c) => -dist(c, u.at)));
  const wide = [...s.hits, ...s.moves.filter((m) => m.enemy)].reduce((n, h) => Math.max(n, String.fromCharCode(h.shape) === "P" ? 0 : h.p1), 0);
  // From beside the target, when the zone is wide enough: out of sight, or to catch several.
  if (wide > 0 && wide < 9) out.push(...near(5, (c) => dist(c, across) > 0 && dist(c, across) <= wide, (c) => dist(c, across)));
  if (s.moves.some((m) => m.caster || m.ally) && !s.hits.length || s.moves.some((m) => m.kind === "jump")) {
    const busy = new Set(unitsOf(d).map((x) => key(x.at)));
    out.push(...near(4, (c) => !busy.has(key(c)), (c) => -j.stand(d, u, c)));
  }
  if (s.moves.some((m) => m.ally) || s.buffs.length || s.gifts.length || s.extras.some((e) => e.to & 14)) out.push(...friendsOf(d, u.side).map((f) => f.at));
  return [...new Map(out.map((c) => [key(c), c])).values()];
}

/** The best turn found for one fighter before `stop`. */
function search(start: Duel, id: number, j: Judge, stop: number, skill = 1): Node {
  const first = unitOf(start, id)!;
  const pool = first.spells.filter((s) => usable(s) && s.level <= (first.atk.level ?? 200) && (s.hits.length || s.buffs.length || s.gifts.length || s.moves.length || s.summon || s.extras.length || s.glyphs.length || s.trap || s.script));
  /** Each depth has its share of the time: a crowded board must not use it all on the first cast. */
  const begun = performance.now();
  let pause = stop;
  const late = () => performance.now() > pause;
  /** A depth ran out of its share: spells were left untried. */
  let cut = false;
  // The strongest attacks first, one spell of another kind between them: when time runs out, what matters was tried.
  const attack = (s: SimSpell) => s.hits.length > 0 || thrustOf(s) > 0;
  const power = (s: SimSpell) => strengthOf(s, first.atk) / Math.max(1, s.ap);
  const strong = pool.filter(attack).sort((a, b) => power(b) - power(a));
  const others = pool.filter((s) => !attack(s)).sort((a, b) => Number(!!b.summon) - Number(!!a.summon));
  const ranked = Array.from({ length: Math.max(strong.length, others.length * 2) }, (_, i) => [strong[i], i % 2 ? others[(i - 1) / 2] : undefined]).flat().filter((s) => !!s);
  /** What each spell brought at best for one AP: to complete a turn when time is over. */
  const gains = new Map<SimSpell, number>();
  // Going easy: part of the AP stays unused.
  const allowed = skill < 1 ? Math.max(4, Math.round(first.ap * skill)) : Infinity;
  const casts = (n: Node): Node[] => {
    const u = unitOf(n.d, id);
    if (!u || n.d.over !== null) return [];
    const out: Node[] = [];
    for (const s of ranked) {
      if (late()) { cut = true; break; }
      if (n.spent + costIn(n.d, u, s) > allowed || limitIn(n.d, u, s)) continue;
      for (const aim of aimsOf(n.d, u, s, j)) {
        if (refusalIn(n.d, id, s, aim) !== null) continue;
        const { duel, event } = castIn(n.d, id, s, aim, null);
        // Nothing hit, nothing gained, nobody moved: a waste.
        if (!event.hurt.length && !event.gave.length && !event.born.length && !event.moved && !event.healed && !event.notes.length && !event.laid) continue;
        const score = j.value(duel);
        const gain = (score - n.score) / Math.max(1, event.ap);
        if (gain > (gains.get(s) ?? 0)) gains.set(s, gain);
        out.push({ d: duel, acts: [...n.acts, { who: id, spell: s.id, aim }], score, spent: n.spent + event.ap });
      }
    }
    return out;
  };
  /** The AP left are worth something, at the rate of what the fighter does best. */
  const rate = Math.max(0, ...weaponsOf(pool, first.atk, () => FAR).slice(0, 1).map((w) => w.avg / w.ap)) * 0.75;
  const hope = (n: Node) => { const u = unitOf(n.d, id); return n.score + (u && n.d.over === null ? u.ap * rate : 0); };
  const mover = !first.hero;
  const spot = (d: Duel, u: Unit, c: Cell) => (mover ? -j.nearest(d, c) : j.stand(d, u, c));
  const cellsFrom = (d: Duel) => [...roadsOf(d, id).values()].filter((x) => x.from !== null);

  let top: Node = { d: start, acts: [], score: j.value(start), spent: 0 };
  let beam: Node[] = [top];
  const chained: Node[] = [];
  // Places to start from: those where the most can be done, then those that are good to stand on.
  const reachable = cellsFrom(start);
  const targets = foesOf(start, first.side);
  const attacks = pool.filter((s) => attack(s) && costIn(start, first, s) <= first.ap).map((s) => ({ s, far: maxRange(start, first, s), thrust: thrustOf(s), w: (s.hits.length ? (spellHit(s.hits, s.status === "random", first.atk, NONE, { weapon: !!s.weapon })?.avg ?? 0) : 0) / Math.max(1, s.ap) })).sort((a, b) => b.w - a.w);
  const blows = attacks.filter((a) => a.w > 0).slice(0, 10);
  const pushes = attacks.filter((a) => a.thrust > 0);
  const promises = (d: Duel) => {
    const across = foesOf(d, first.side);
    const screens = new Set([...d.walls, ...across.filter((t) => !t.hero).map((t) => key(t.at))]);
    const ground = { walls: d.walls, field: d.field, busy: new Set(unitsOf(d).filter((x) => x.id !== id).map((x) => key(x.at))) };
    return (c: Cell) => Math.max(0, ...across.map((t) => {
      const x = dist(c, t.at);
      const clear = sees(c, t.at, screens);
      const fits = ({ s, far }: (typeof attacks)[number]) => x >= s.range.min && x <= far && (!s.range.line || c.x === t.at.x || c.y === t.at.y) && (clear || s.range.sight === false);
      let best = blows.find(fits)?.w ?? 0;
      // From where a push throws it against something.
      if (x <= 8) for (const p of pushes) if (p.s.range.max === 0 || fits(p)) { const n = crashFrom(ground, c, t.at, p.s); if (n) best = Math.max(best, p.w + pushHit(n, first.atk, t.res) / Math.max(1, p.s.ap)); }
      return best * (t.hero ? 1 : 0.6);
    }));
  };
  const promised = promises(start);
  const promise = (c: Cell) => promised(c) * first.ap;
  const rated = reachable.map(({ c, n }) => ({ c, v: promise(c) + spot(start, first, c) - n })).sort((a, b) => b.v - a.v).slice(0, STARTS);
  for (const { c } of rated) {
    const w = walkIn(start, id, c);
    if (w) beam.push({ d: w.duel, acts: [{ who: id, walk: c }], spent: 0, score: j.value(w.duel) + (mover ? spot(start, first, c) - spot(start, first, first.at) : 0) });
  }
  const promising = beam.slice(0, 2);
  /** Plays a turn of pushes worked out beforehand: every step of it is a turn of its own, that the search may take further. */
  const thrown = (from: Node, room: number) => chainsOf(from.d, unitOf(from.d, id)!).slice(0, room).flatMap((chain) => {
    const steps: Node[] = [];
    let n = from;
    for (const l of chain.links) {
      const u = unitOf(n.d, id);
      if (!u || n.d.over !== null) break;
      if ("walk" in l) {
        const w = walkIn(n.d, id, l.walk);
        if (!w) break;
        n = { d: w.duel, acts: [...n.acts, { who: id, walk: l.walk }], spent: n.spent, score: j.value(w.duel) };
        continue;
      }
      const s = u.spells.find((x) => x.id === l.spell)!;
      if (n.spent + costIn(n.d, u, s) > allowed || refusalIn(n.d, id, s, l.aim) !== null) break;
      const { duel, event } = castIn(n.d, id, s, l.aim, null);
      steps.push((n = { d: duel, acts: [...n.acts, { who: id, spell: s.id, aim: l.aim }], score: j.value(duel), spent: n.spent + event.ap }));
    }
    return steps;
  });
  // Only for who pushes for a living: for the others, the time is better spent on their blows.
  const shoved = Math.max(0, ...pushes.map((p) => (strengthOf({ ...p.s, moves: [] }, first.atk) + pushHit(p.thrust, first.atk, NONE)) / Math.max(1, costIn(start, first, p.s))));
  if (first.hero && shoved > SHOVER * (blows.find((b) => !b.thrust)?.w ?? 0)) {
    const found = thrown(top, 4);
    // Stronger, or with more AP, before pushing.
    for (const s of pool) {
      if (!s.buffs.some((b) => PRIMES.has(b.stat) && b.on !== "target" && !b.delay && b.max > 0) || costIn(start, first, s) > allowed || refusalIn(start, id, s, first.at) !== null) continue;
      const { duel, event } = castIn(start, id, s, first.at, null);
      if (unitOf(duel, id)) found.push(...thrown({ d: duel, acts: [{ who: id, spell: s.id, aim: first.at }], score: j.value(duel), spent: event.ap }, 2));
    }
    chained.push(...found);
    beam.unshift(...found.sort((a, b) => b.score - a.score).slice(0, 8));
  }
  /** Taken further from the second depth on, first: in the first one they would take the time of the heals. */
  const brewed: Node[] = [];
  // An Eniripsa with its vials: laid beside an enemy, filled and burst by the blows that hit it.
  if (first.hero && first.spells.some((s) => s.id === ALCHEMY)) {
    // From where it stands, then from the best places to start, for a share of the time only.
    const until = begun + (stop - begun) * BREWING;
    const found = [top, ...beam.filter((n) => n !== top && n.acts.length === 1).slice(0, 3)].flatMap((from) => performance.now() > until ? [] : brewsOf(from.d, unitOf(from.d, id)!, from === top ? 5 : 3).flatMap((b) => {
      const s = first.spells.find((x) => x.id === b.spell)!;
      const steps: Node[] = [];
      let n = from;
      const go = (x: SimSpell, aim: Cell) => {
        const u = unitOf(n.d, id);
        if (!u || n.d.over !== null || n.spent + costIn(n.d, u, x) > allowed || refusalIn(n.d, id, x, aim) !== null) return false;
        const { duel, event } = castIn(n.d, id, x, aim, null);
        steps.push((n = { d: duel, acts: [...n.acts, { who: id, spell: x.id, aim }], score: j.value(duel), spent: n.spent + event.ap }));
        return true;
      };
      const alchemy = first.spells.find((x) => x.id === ALCHEMY)!;
      if (!b.lay.every((c) => go(alchemy, c)) || !go(s, b.aim)) return [];
      // The blow that bursts them: the same again, or another one of its element.
      if (!go(s, b.aim)) pool.filter((x) => x !== s && x.hits.some((h) => h.p1 > 0 && h.el === s.hits[0].el)).some((x) => go(x, b.aim));
      return steps.slice(b.lay.length);
    }));
    chained.push(...found);
    brewed.push(...found.sort((a, b) => b.score - a.score).slice(0, 6));
  }
  /** Between two casts, a walk to a place that promises clearly more: behind the one just pushed away, out from a wall. */
  const steps = (n: Node): Node[] => {
    const u = unitOf(n.d, id);
    if (mover || !u || u.mp <= 0 || u.ap < 2 || n.d.over !== null || "walk" in (n.acts.at(-1) ?? {})) return [];
    const p = promises(n.d);
    const here = p(u.at);
    return cellsFrom(n.d).map((x) => ({ c: x.c, v: p(x.c) - x.n * 0.5 })).filter((x) => x.v > here * 1.25 + 5).sort((a, b) => b.v - a.v).slice(0, 2).flatMap(({ c }) => {
      const w = walkIn(n.d, id, c);
      return w ? [{ d: w.duel, acts: [...n.acts, { who: id, walk: c }], spent: n.spent, score: j.value(w.duel) }] : [];
    });
  };
  const seen = new Set<string>();
  const done: Node[] = [...new Set([...beam, ...chained])];
  for (let depth = 0; depth < 12 && beam.length && performance.now() < stop; depth++) {
    pause = begun + (stop - begun) * (1 - 0.6 ** (depth + 1));
    const next: (Node & { hope: number })[] = [];
    for (const n of beam.flatMap((n, i) => (depth && i < STEPPING ? [n, ...steps(n)] : [n]))) for (const c of casts(n)) {
      // The same casts in another order often give the same fight.
      const u = unitOf(c.d, id);
      const same = `${Math.round(c.score)}|${u?.ap}|${u ? key(u.at) : ""}|${u?.casts.length}`;
      if (seen.has(same)) continue;
      seen.add(same);
      next.push({ ...c, hope: hope(c) });
    }
    // Cut before a single cast was tried: the same places again, with the share of the next depth.
    if (!next.length && late()) continue;
    beam = [...(depth ? [] : brewed), ...next.sort((a, b) => b.hope - a.hope)].slice(0, WIDTH);
    done.push(...next.sort((a, b) => b.score - a.score).slice(0, 6));
  }
  done.sort((a, b) => b.score - a.score);
  // Time was short: the best turns found are completed with the spells that brought the most, whatever the clock says. A few casts, no more.
  if (cut || performance.now() > stop) {
    const best = [...new Set([...[...gains].sort((a, b) => b[1] - a[1]).map(([s]) => s), ...ranked])].slice(0, 12);
    // Beside them, the place that promised the most and the one it started from: the best turn so far may leave everybody out of reach.
    // And the turn that kept the most AP to play: one opened by a bonus has struck nobody yet, its score alone would leave it out.
    for (const n of new Set([...done.slice(0, 2), ...promising, ...beam.slice(0, 2)])) {
      let now = n;
      for (let more = true, casts = 0; more && casts < 6 && now.d.over === null; casts++) {
        more = false;
        for (const s of best) {
          const u = unitOf(now.d, id);
          if (!u || now.spent + costIn(now.d, u, s) > allowed || limitIn(now.d, u, s)) continue;
          // Several places to aim at: the first one allowed may bring nothing while the next one strikes.
          const from: Node = now;
          const tried = aimsOf(from.d, u, s, j).filter((c) => refusalIn(from.d, id, s, c) === null).slice(0, 4).map((aim) => {
            const { duel, event } = castIn(from.d, id, s, aim, null);
            return { d: duel, acts: [...from.acts, { who: id, spell: s.id, aim }], score: j.value(duel), spent: from.spent + event.ap };
          }).sort((x, y) => y.score - x.score)[0];
          if (!tried || tried.score <= now.score) continue;
          now = tried;
          more = true;
          break;
        }
      }
      if (now !== n) done.push(now);
    }
    done.sort((a, b) => b.score - a.score);
  }
  top = done[0];
  // The MP left: to a better place, once everything is cast.
  for (const n of done.slice(0, 5)) {
    const u = unitOf(n.d, id);
    if (!u || n.d.over !== null || u.mp <= 0) continue;
    const here = spot(n.d, u, u.at);
    const best = cellsFrom(n.d).map((x) => ({ c: x.c, v: spot(n.d, u, x.c) - x.n * 0.1 })).sort((a, b) => b.v - a.v)[0];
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

/** Its bonuses are not in that count: they add about a third. */
const WISHED = 1.3;
/** The fight once its AP are borrowed from the next turn, when that may be enough to bring somebody down. */
function loanOf(d: Duel, u: Unit): { d: Duel; acts: Act[] } | null {
  const s = u.spells.find((x) => usable(x) && !x.weapon && x.buffs.some((b) => b.stat === "ap" && b.on !== "target" && !b.delay && b.min > costIn(d, u, x)) && costIn(d, u, x) <= u.ap && refusalIn(d, u.id, x, u.at) === null);
  if (!s) return null;
  const { duel } = castIn(d, u.id, s, u.at, null);
  const now = unitOf(duel, u.id);
  if (!now || duel.over !== null) return null;
  const blows = weaponsOf(now.spells.filter((x) => !x.weapon || !now.is.disarmed), now.atk, (x) => maxRange(duel, now, x));
  const falls = foesOf(duel, u.side).some((f) => f.hero && f.hp + f.shield <= WISHED * burst(blows, Math.round(now.ap), Math.round(now.mp), dist(now.at, f.at)));
  return falls ? { d: duel, acts: [{ who: u.id, spell: s.id, aim: u.at }] } : null;
}

/** The turn of the player whose turn it is, then of its summons one after the other. `ms`: time it may take. `skill`: 1 plays the best turn found, 0.5 uses half of its AP. */
export function think(all: Duel, { ms, skill = 1, planned = true }: { ms: number; skill?: number; /** Plays by the plan of its class (plans.ts). */ planned?: boolean }): Act[] {
  const seat = all.playing;
  const d = veiled(all, sideOf(seat));
  const from = performance.now();
  const hero = heroId(seat);
  if (d.over !== null || !unitOf(d, hero)) return [];
  const j = judge(seat, d, planned);
  // More AP now, some of them owed next turn (Précipitation): such a turn strikes nobody at first, so the search leaves it early. Searched for itself when somebody across could fall.
  const loan = skill < 1 ? null : loanOf(d, unitOf(d, hero)!);
  let best = search(d, hero, j, from + ms * (loan ? 0.4 : 0.7), skill);
  if (loan && best.d.over === null) {
    const other = search(loan.d, hero, j, from + ms * 0.7);
    if (other.score > best.score) best = { ...other, acts: [...loan.acts, ...other.acts] };
  }
  const acts = [...best.acts];
  const mates = unitsOf(best.d).filter((u) => u.seat === seat && !u.hero && (u.mp > 0 || u.spells.some(usable)));
  mates.forEach((m, i) => {
    if (best.d.over !== null || !unitOf(best.d, m.id)) return;
    const now = performance.now();
    best = search(best.d, m.id, j, now + Math.max(8, (from + ms - now) / (mates.length - i)));
    acts.push(...best.acts);
  });
  return acts;
}
