import type { ToolUnit, ToolWeapon } from "./units";

/**
 * A small, explainable fight simulator: N units of A against M units of B, in the open.
 *
 * - Damage per hit = weapon damage + bonus against the target's classes + blacksmith level
 *   − target armour of that type − its blacksmith level, at least 1. Each unit uses its best
 *   weapon against the target.
 * - The side with the longer range shoots first, while the other closes the gap at its speed.
 * - Every living unit deals its damage per second; damage goes to the front target first,
 *   then to the next one (focus fire), so losses come one unit at a time. This gives
 *   Lanchester's square law: numbers matter more than in a one-to-one duel.
 * Not modelled: micro, formations, charge, abilities, terrain, healing.
 */

export type Side = { unit: ToolUnit; count: number; /** Blacksmith level 0–3: +1 attack, +1 armour per level. */ forge: number };

export type Hit = { damage: number; bonus: number; dps: number; type: "melee" | "ranged"; range: number };

export type Sample = { t: number; a: number; b: number };
/** Fine sample for the animated replay: living units and total hit points left. */
export type Frame = { t: number; a: number; b: number; hpA: number; hpB: number };

export type FightResult = {
  winner: "a" | "b" | "draw";
  /** Seconds until the fight ended (capped at 300). */
  duration: number;
  survivors: { a: number; b: number };
  /** Resources lost by each side (cost × units killed). */
  lost: { a: number; b: number };
  hitA: Hit;
  hitB: Hit;
  /** Seconds before the shorter-range side can hit back. */
  approach: number;
  /** Side that shoots alone during the approach, if any. */
  firstStrike: "a" | "b" | null;
  /** Living units, sampled every second. */
  timeline: Sample[];
  /** Every 0.25 s, for the animated replay. */
  frames: Frame[];
};

const TECHNICAL = /^(find_|included_by_|annihilation)|(^|_)non_/;

/** Class tokens: "infantry_light" also counts as "infantry" and "light". */
export function classTokens(classes: string[]): Set<string> {
  const t = new Set<string>();
  for (const c of classes) {
    if (TECHNICAL.test(c)) continue;
    t.add(c);
    for (const p of c.split("_")) t.add(p);
  }
  return t;
}

function bonusOf(w: ToolWeapon, target: Set<string>): number {
  let bonus = 0;
  for (const m of w.modifiers) if (m.classes.some((g) => g.every((c) => target.has(c)))) bonus += m.value;
  return bonus;
}

/** Best hit of `a` against `b`, with blacksmith levels. */
export function hitOf(a: ToolUnit, b: ToolUnit, forgeA = 0, forgeB = 0): Hit {
  const target = classTokens(b.classes);
  let best: Hit = { damage: 0, bonus: 0, dps: 0, type: "melee", range: 0 };
  for (const w of a.weapons) {
    const bonus = bonusOf(w, target);
    // Armour applies to each projectile of a burst (Zhuge Nu: 3 bolts).
    const damage = (w.burst ?? 1) * Math.max(1, w.damage + bonus + forgeA - b.armor[w.type] - forgeB);
    const dps = damage / w.speed;
    if (dps > best.dps) best = { damage, bonus, dps, type: w.type, range: w.range };
  }
  return best;
}

const MELEE_REACH = 0.5;
const MAX_TIME = 300;
const DT = 0.05;

export function simulate(a: Side, b: Side): FightResult {
  const hitA = hitOf(a.unit, b.unit, a.forge, b.forge);
  const hitB = hitOf(b.unit, a.unit, b.forge, a.forge);
  const reachA = Math.max(hitA.range, MELEE_REACH);
  const reachB = Math.max(hitB.range, MELEE_REACH);
  // The shorter-range side walks in; the other one shoots from the start.
  const approach = reachA === reachB ? 0 : reachA > reachB ? (reachA - reachB) / b.unit.speed : (reachB - reachA) / a.unit.speed;
  const startA = reachA >= reachB ? 0 : approach;
  const startB = reachB >= reachA ? 0 : approach;

  // HP of the units still alive, front unit first.
  const hpA = { alive: a.count, front: a.unit.hitpoints };
  const hpB = { alive: b.count, front: b.unit.hitpoints };
  const strike = (hp: { alive: number; front: number }, dmg: number, max: number) => {
    while (dmg > 0 && hp.alive > 0) {
      if (dmg >= hp.front) {
        dmg -= hp.front;
        hp.alive -= 1;
        hp.front = max;
      } else {
        hp.front -= dmg;
        dmg = 0;
      }
    }
  };

  const timeline: Sample[] = [{ t: 0, a: a.count, b: b.count }];
  const hpLeft = (hp: { alive: number; front: number }, max: number) => (hp.alive > 0 ? (hp.alive - 1) * max + hp.front : 0);
  const frame = (time: number): Frame => ({
    t: Math.round(time * 100) / 100,
    a: hpA.alive,
    b: hpB.alive,
    hpA: Math.round(hpLeft(hpA, a.unit.hitpoints)),
    hpB: Math.round(hpLeft(hpB, b.unit.hitpoints)),
  });
  const frames: Frame[] = [frame(0)];
  let t = 0;
  while (hpA.alive > 0 && hpB.alive > 0 && t < MAX_TIME) {
    const dmgA = t >= startA ? hpA.alive * hitA.dps * DT : 0;
    const dmgB = t >= startB ? hpB.alive * hitB.dps * DT : 0;
    strike(hpB, dmgA, b.unit.hitpoints);
    strike(hpA, dmgB, a.unit.hitpoints);
    t += DT;
    if (Math.floor(t + 1e-9) > timeline[timeline.length - 1].t) timeline.push({ t: Math.floor(t + 1e-9), a: hpA.alive, b: hpB.alive });
    if (Math.floor((t + 1e-9) * 4) > Math.round(frames[frames.length - 1].t * 4)) frames.push(frame(Math.floor((t + 1e-9) * 4) / 4));
  }
  frames.push(frame(t));
  const end = Math.round(t * 10) / 10;
  if (timeline[timeline.length - 1].t !== Math.ceil(end)) timeline.push({ t: Math.ceil(end), a: hpA.alive, b: hpB.alive });

  const winner = hpA.alive > 0 && hpB.alive === 0 ? "a" : hpB.alive > 0 && hpA.alive === 0 ? "b" : "draw";
  return {
    winner,
    duration: end,
    survivors: { a: hpA.alive, b: hpB.alive },
    lost: { a: (a.count - hpA.alive) * a.unit.costs.total, b: (b.count - hpB.alive) * b.unit.costs.total },
    hitA,
    hitB,
    approach: Math.round(approach * 10) / 10,
    firstStrike: approach > 0 ? (reachA > reachB ? "a" : "b") : null,
    timeline,
    frames,
  };
}

/** How many B match the cost of `countA` A (at least 1). */
export const equalCost = (a: ToolUnit, countA: number, b: ToolUnit) =>
  Math.max(1, Math.round((a.costs.total * countA) / b.costs.total));

/**
 * Time for one `a` to kill one `b`, alone and already in range (Martin, 18/12, idea from Academix): the first hit
 * lands at once, then one hit per weapon cycle. Null when `a` cannot hurt `b`.
 */
export function timeToKill(a: ToolUnit, b: ToolUnit, forgeA = 0, forgeB = 0): { seconds: number; hits: number } | null {
  const hit = hitOf(a, b, forgeA, forgeB);
  if (hit.damage <= 0 || hit.dps <= 0) return null;
  const hits = Math.ceil(b.hitpoints / hit.damage);
  return { hits, seconds: ((hits - 1) * hit.damage) / hit.dps };
}
