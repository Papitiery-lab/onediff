import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { aliveAt, militaryLives } from "./army";
import { itemKey } from "./game";
import { VILLAGER_SECONDS, villagerTimeline, villagerTimes as villagerTimesOf } from "./villagers";
import { VILLAGER_LOSS_CUTOFF, isVillagerKey } from "./unit-kinds";

const START_VILLAGERS = 6;

/**
 * Villager production cut by an attack.
 *
 * A stop in villager production (no villager for more than 35 s) is linked to an
 * attack when the player was losing villagers or buildings in that window (from
 * 30 s before the stop to its end), while under 80 villagers alive (past that,
 * players stop training on purpose). The villagers that should have come out
 * during the stop are credited to the opposing players, shared by the size of their
 * army at that moment, like kills in the MVP points.
 *
 * The summary cannot tell a stop forced by the attack (villagers garrisoned, town
 * center busy) from one the player chose; a stop with no losses around it is never
 * blamed on anyone.
 */

export const LEAD = 30;
/** At least this many villagers and buildings lost in the window: a raid on the economy, not a battle at the front. */
const MIN_HURT = 2;
/** Past this many villagers alive, players stop training on purpose. */
export const SATURATION = 80;

export type ForcedStop = {
  victim: number;
  victimName: string;
  from: number;
  to: number;
  /** Villagers that did not come out during the stop. */
  denied: number;
  villagersLost: number;
  buildingsLost: number;
  unitsLost: number;
  /** Opposing players, with their share of the credit (0 to 1). */
  attackers: { profileId: number; name: string; share: number }[];
};

const isVillager = isVillagerKey;

function deaths(p: SummaryPlayer) {
  const v: number[] = [];
  const b: number[] = [];
  for (const it of p.buildOrder) {
    const key = itemKey(it.icon);
    if (it.type === "Unit" && isVillager(key)) v.push(...it.destroyed);
    else if (it.type === "Building") b.push(...it.destroyed);
  }
  const u = militaryLives(p)
    .map((l) => l.died)
    .filter((t): t is number => t !== null);
  return { v, b, u };
}

export function forcedStops(summary: GameSummary): ForcedStop[] {
  const ps = summary.players.map((p) => ({ p, team: Number(p.team), lives: militaryLives(p), dead: deaths(p) }));
  const out: ForcedStop[] = [];
  for (const victim of ps) {
    const foes = ps.filter((x) => x.team !== victim.team);
    if (!foes.length) continue;
    const born = villagerTimeline(victim.p, summary.duration);
    const trained = (t: number) => villagerTimesOf(victim.p).filter((x) => x <= t).length;
    for (const s of born.stops) {
      // Past 30:00 villagers are deleted on purpose to make room for the army: no raid credit.
      if (s.from > VILLAGER_LOSS_CUTOFF) continue;
      const alive = START_VILLAGERS + trained(s.from) - victim.dead.v.filter((t) => t <= s.from).length;
      if (alive >= SATURATION) continue;
      const inside = (t: number) => t >= s.from - LEAD && t <= s.to;
      const villagersLost = victim.dead.v.filter(inside).length;
      const buildingsLost = victim.dead.b.filter(inside).length;
      const unitsLost = victim.dead.u.filter(inside).length;
      if (villagersLost + buildingsLost < MIN_HURT) continue;
      const denied = Math.min(Math.floor((s.to - s.from) / VILLAGER_SECONDS) - 1, SATURATION - alive);
      if (denied < 1) continue;
      const mid = (s.from + s.to) / 2;
      const armies = foes.map((x) => aliveAt(x.lives, mid));
      const total = armies.reduce((a, b) => a + b, 0);
      out.push({
        victim: Number(victim.p.profileId),
        victimName: victim.p.name,
        from: s.from,
        to: s.to,
        denied,
        villagersLost,
        buildingsLost,
        unitsLost,
        attackers: foes
          .map((x, i) => ({ profileId: Number(x.p.profileId), name: x.p.name, share: total ? armies[i] / total : 1 / foes.length }))
          .filter((a) => a.share > 0)
          .sort((a, b) => b.share - a.share),
      });
    }
  }
  return out;
}

/** Villagers each player kept the opponents from training. */
export function deniedBy(stops: ForcedStop[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const s of stops) for (const a of s.attackers) m.set(a.profileId, (m.get(a.profileId) ?? 0) + s.denied * a.share);
  return m;
}
