import { classTokens, hitOf, type Hit } from "./combat";
import type { ToolUnit } from "./units";

/**
 * Battle between two armies of several unit types, in 2D, with a start distance and a stance per army.
 *
 * Simplified on purpose, like the 1v1 simulator in combat.ts (same damage formula through hitOf):
 * - Every unit walks toward its target and hits it when in range, once per weapon cycle.
 * - Stance "attackMove": each unit goes for the nearest enemy.
 * - Stance "kite": ranged units step back while their weapon reloads, when an enemy gets too close
 *   (it pays against slower units); melee units behave as in attackMove.
 * - Stance "charge": melee units dive on the nearest ranged enemy first and the first hit of a
 *   cavalry charge does 50 % more; ranged units behave as in attackMove.
 * Not modelled: formations, collisions with terrain, abilities, healing, siege splash.
 */

export type Stance = "attackMove" | "kite" | "charge";
export type Group = { unit: ToolUnit; count: number };
export type ArmyIn = { groups: Group[]; /** Blacksmith level 0–3. */ forge: number; stance: Stance };
export type BattleOptions = { /** Tiles between the two front lines at the start. */ distance: number };

export type BattleFrame = {
  t: number;
  /** x, y (tiles, ×10 rounded), hit points left in % (0 = dead) per unit, in unit order (all of A, then all of B). */
  u: number[];
  /** Ranged shots in the last 0.25 s: [shooter, target] pairs (flat). */
  s: number[];
};

export type BattleUnitInfo = { side: "a" | "b"; group: number; ranged: boolean };

export type BattleResult = {
  winner: "a" | "b" | "draw";
  duration: number;
  units: BattleUnitInfo[];
  frames: BattleFrame[];
  /** Per army, per group: units left. */
  survivors: { a: number[]; b: number[] };
  /** Resources lost by each army. */
  lost: { a: number; b: number };
  /** Resources each army started with. */
  total: { a: number; b: number };
};

const DT = 0.1;
const MAX_TIME = 180;
const FRAME_EVERY = 0.25;
const REACH = 0.5;
const SPACING = 0.9;
const RANK_WIDTH = 12;
const KITE_RANGE = 3;
export const MAX_UNITS_PER_ARMY = 150;

type Sim = {
  side: 0 | 1;
  group: number;
  unit: ToolUnit;
  ranged: boolean;
  x: number;
  y: number;
  hp: number;
  max: number;
  cooldown: number;
  target: number;
  charged: boolean;
  tokens: Set<string>;
};

function build(army: ArmyIn, side: 0 | 1, distance: number): Sim[] {
  const list: { unit: ToolUnit; group: number; ranged: boolean }[] = [];
  army.groups.forEach((g, group) => {
    const n = Math.max(0, Math.min(MAX_UNITS_PER_ARMY, Math.floor(g.count)));
    const ranged = g.unit.weapons.some((w) => w.type === "ranged") && !g.unit.weapons.some((w) => w.type === "melee" && w.damage >= 1 && w.range <= 1);
    for (let i = 0; i < n; i++) list.push({ unit: g.unit, group, ranged });
  });
  // Melee in front, ranged behind.
  const ordered = [...list.slice(0, MAX_UNITS_PER_ARMY)].sort((p, q) => Number(p.ranged) - Number(q.ranged));
  const dir = side === 0 ? -1 : 1;
  return ordered.map((e, i) => {
    const rank = Math.floor(i / RANK_WIDTH);
    const inRank = i % RANK_WIDTH;
    const width = Math.min(RANK_WIDTH, ordered.length - rank * RANK_WIDTH);
    return {
      side,
      group: e.group,
      unit: e.unit,
      ranged: e.ranged,
      x: dir * (distance / 2 + rank * SPACING),
      y: (inRank - (width - 1) / 2) * SPACING,
      hp: e.unit.hitpoints,
      max: e.unit.hitpoints,
      cooldown: 0,
      target: -1,
      charged: false,
      tokens: classTokens(e.unit.classes),
    };
  });
}

const hitKey = (a: Sim, b: Sim, army: ArmyIn[]) => `${a.unit.id}|${b.unit.id}|${army[a.side].forge}|${army[b.side].forge}`;

export function battle(a: ArmyIn, b: ArmyIn, opts: BattleOptions): BattleResult {
  const army = [a, b];
  const distance = Math.max(2, Math.min(60, opts.distance));
  const sims = [...build(a, 0, distance), ...build(b, 1, distance)];
  const total = { a: 0, b: 0 };
  for (const s of sims) total[s.side === 0 ? "a" : "b"] += s.unit.costs.total;
  const hits = new Map<string, Hit>();
  const hitBetween = (p: Sim, q: Sim) => {
    const k = hitKey(p, q, army);
    let h = hits.get(k);
    if (!h) hits.set(k, (h = hitOf(p.unit, q.unit, army[p.side].forge, army[q.side].forge)));
    return h;
  };

  const frames: BattleFrame[] = [];
  const shots: number[] = [];
  const snapshot = (t: number) => {
    const u: number[] = [];
    for (const s of sims) u.push(Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, s.hp > 0 ? Math.max(1, Math.round((s.hp / s.max) * 100)) : 0);
    frames.push({ t: Math.round(t * 100) / 100, u, s: shots.splice(0) });
  };
  snapshot(0);

  const alive = (side: 0 | 1) => sims.reduce((n, s) => n + (s.side === side && s.hp > 0 ? 1 : 0), 0);
  let t = 0;
  let nextFrame = FRAME_EVERY;
  let retarget = 0;
  while (t < MAX_TIME && alive(0) > 0 && alive(1) > 0) {
    const stance = (s: Sim) => army[s.side].stance;
    for (let i = 0; i < sims.length; i++) {
      const s = sims[i];
      if (s.hp <= 0) continue;
      const cur = s.target >= 0 ? sims[s.target] : null;
      if (!cur || cur.hp <= 0 || retarget <= 0) {
        // Nearest enemy; chargers prefer ranged ones.
        const diveOn = stance(s) === "charge" && !s.ranged;
        let best = -1;
        let bestD = Infinity;
        let bestRanged = false;
        for (let j = 0; j < sims.length; j++) {
          const e = sims[j];
          if (e.side === s.side || e.hp <= 0) continue;
          const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2;
          const pref = diveOn && e.ranged;
          if (best < 0 || (pref && !bestRanged) || (pref === bestRanged && d < bestD)) {
            best = j;
            bestD = d;
            bestRanged = pref;
          }
        }
        s.target = best;
      }
      const target = sims[s.target];
      if (!target) continue;
      const h = hitBetween(s, target);
      const reach = Math.max(h.range, REACH);
      const dx = target.x - s.x;
      const dy = target.y - s.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      s.cooldown -= DT;
      const kiting = stance(s) === "kite" && s.ranged && s.cooldown > 0 && dist < KITE_RANGE + REACH;
      if (kiting) {
        const v = s.unit.speed * DT;
        s.x -= (dx / dist) * v;
        s.y -= (dy / dist) * v;
      } else if (dist > reach) {
        const v = Math.min(s.unit.speed * DT, dist - reach + 0.05);
        s.x += (dx / dist) * v;
        s.y += (dy / dist) * v;
      } else if (s.cooldown <= 0) {
        const weaponSpeed = h.dps > 0 ? h.damage / h.dps : 1.5;
        s.cooldown = weaponSpeed;
        let dmg = h.damage;
        if (!s.charged && stance(s) === "charge" && s.tokens.has("cavalry") && !s.ranged) {
          dmg *= 1.5;
          s.charged = true;
        }
        target.hp -= dmg;
        if (h.type === "ranged" && shots.length < 80) shots.push(i, s.target);
      }
    }
    // Light separation so units do not stack on the same spot.
    for (let i = 0; i < sims.length; i++) {
      const s = sims[i];
      if (s.hp <= 0) continue;
      for (let j = i + 1; j < sims.length; j++) {
        const e = sims[j];
        if (e.hp <= 0) continue;
        const dx = e.x - s.x;
        const dy = e.y - s.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 0.3 && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = (0.55 - d) * 0.25;
          s.x -= (dx / d) * push;
          s.y -= (dy / d) * push;
          e.x += (dx / d) * push;
          e.y += (dy / d) * push;
        }
      }
    }
    t += DT;
    retarget = retarget <= 0 ? 0.5 : retarget - DT;
    if (t + 1e-9 >= nextFrame) {
      snapshot(t);
      nextFrame += FRAME_EVERY;
    }
  }
  snapshot(t);

  const left = (side: 0 | 1, groups: number) => {
    const out = new Array<number>(groups).fill(0);
    for (const s of sims) if (s.side === side && s.hp > 0) out[s.group] += 1;
    return out;
  };
  const survivors = { a: left(0, a.groups.length), b: left(1, b.groups.length) };
  const lost = { a: 0, b: 0 };
  for (const s of sims) if (s.hp <= 0) lost[s.side === 0 ? "a" : "b"] += s.unit.costs.total;
  const la = alive(0);
  const lb = alive(1);
  return {
    winner: la > 0 && lb === 0 ? "a" : lb > 0 && la === 0 ? "b" : "draw",
    duration: Math.round(t * 10) / 10,
    units: sims.map((s) => ({ side: s.side === 0 ? "a" : "b", group: s.group, ranged: s.ranged })),
    frames,
    survivors,
    lost,
    total,
  };
}
