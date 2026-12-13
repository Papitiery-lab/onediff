import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { isMilitary } from "./army";
import { itemKey } from "./game";
import type { CostOf } from "./economy";

const VILLAGER_COST = 50;

export type PlayerSplit = {
  profileId: number;
  name: string;
  /** aoe4world slug of the civilization played. */
  civ: string;
  team: number;
  /** Resources put into military units. */
  army: number;
  /** Resources put into villagers and other economic units (scouts, boats, monks…). */
  eco: number;
  /** The rest of what was spent: buildings, technologies, ages. */
  other: number;
  /** Gathered but never spent. */
  unspent: number;
  /** army + eco + other + unspent. */
  total: number;
  kills: number;
  deaths: number;
  /** Estimated value of the enemy units this player killed (see killedValue). */
  killedValue: number;
  /** Value of this player's own units lost, from unit costs. */
  lostValue: number;
  /** killedValue / lostValue, null when nothing was lost. */
  efficiency: number | null;
};

const sum = (o: Record<string, number> | undefined) => (o?.total ?? 0) || ["food", "wood", "gold", "stone"].reduce((n, k) => n + (o?.[k] ?? 0), 0);

function finalBank(p: SummaryPlayer): number | null {
  const r = p.resources as unknown as Record<string, number[] | undefined>;
  const last = ["food", "wood", "gold", "stone"].map((k) => r?.[k]?.at(-1));
  return last.every((v) => typeof v === "number") ? (last as number[]).reduce((a, b) => a + b, 0) : null;
}

function unitValue(p: SummaryPlayer, costOf: CostOf, pick: (key: string) => boolean): number {
  let total = 0;
  for (const b of p.buildOrder) {
    if (b.type !== "Unit") continue;
    const key = itemKey(b.icon);
    if (!pick(key)) continue;
    const cost = costOf(key, p.civilization) ?? (/^(mounted_|gilded_)?villager$/.test(key) ? VILLAGER_COST : 0);
    total += cost * b.finished.filter((t) => t > 0).length;
  }
  return total;
}

function lostUnits(p: SummaryPlayer, costOf: CostOf): number {
  let total = 0;
  for (const b of p.buildOrder) {
    if (b.type !== "Unit" || !b.destroyed.length) continue;
    const key = itemKey(b.icon);
    const cost = costOf(key, p.civilization) ?? (/^(mounted_|gilded_)?villager$/.test(key) ? VILLAGER_COST : 0);
    total += cost * b.destroyed.length;
  }
  return total;
}

/**
 * Where each player's resources went (army, economy, other, never spent) and how efficient their fights were.
 *
 * The game does not say who killed what in a team game, only how many units each player killed (sqkill, the same counter as the end-of-game table).
 * killedValue is therefore an estimate: kills × the average value of a unit lost by the other teams.
 */
export function playerSplits(summary: GameSummary, costOf: CostOf): PlayerSplit[] {
  const lost = new Map(summary.players.map((p) => [p, lostUnits(p, costOf)]));
  return summary.players.map((p) => {
    const spent = sum(p.totalResourcesSpent);
    const gathered = sum(p.totalResourcesGathered);
    const army = unitValue(p, costOf, isMilitary);
    const eco = unitValue(p, costOf, (k) => !isMilitary(k));
    const other = Math.max(0, spent - army - eco);
    // What was really left in the bank at the end; gathered − spent only when the samples are missing.
    const unspent = finalBank(p) ?? Math.max(0, gathered - spent);
    const enemies = summary.players.filter((o) => Number(o.team) !== Number(p.team));
    const enemyDeaths = enemies.reduce((n, o) => n + (o._stats.sqlost ?? o._stats.edeaths ?? 0), 0);
    const enemyLoss = enemies.reduce((n, o) => n + (lost.get(o) ?? 0), 0);
    const kills = p._stats.sqkill ?? p._stats.ekills ?? 0;
    const killedValue = enemyDeaths > 0 ? Math.round((kills * enemyLoss) / enemyDeaths) : 0;
    const lostValue = lost.get(p) ?? 0;
    return {
      profileId: Number(p.profileId),
      name: p.name,
      civ: p.civilization,
      team: Number(p.team),
      army,
      eco,
      other,
      unspent,
      total: army + eco + other + unspent,
      kills,
      deaths: p._stats.sqlost ?? p._stats.edeaths ?? 0,
      killedValue,
      lostValue,
      efficiency: lostValue > 0 ? killedValue / lostValue : null,
    };
  });
}
