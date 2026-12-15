import { tl } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { aliveAt, militaryLives } from "./army";
import { computeFacts } from "./aoe4";
import { itemKey } from "./game";
import { deniedBy, forcedStops } from "./pressure";
import { isVillagerKey } from "./unit-kinds";
import { villagerLossFilter } from "./villager-losses";
import type { CostOf } from "./economy";

/**
 * Impact points: who weighed most on the game, for the MVP title (Martin, 13/12: the "V2" scale,
 * chosen for team games after a simulation on his last 16 wins).
 *
 * The in-game score rewards economy, so a boomer always beats the player who spent the game
 * hurting the opponent. Impact points count what each player cost the other side, in resources:
 *
 *   - enemy villagers killed: 100 each (cost + lost gathering, Martin 13/12); other enemy units
 *     killed: × the average value of an army unit lost by the other side;
 *     both × a time factor (×2 at 0:00 down to ×0.5 at 40:00, smooth, no steps): damage
 *     done early weighs more than the same damage late;
 *   - enemy buildings destroyed: 200 resources each, without the time factor (with it, early
 *     building raids took the title in 10 of 16 games: the simulation kept them flat);
 *   - resources gathered: a small part (1 point per 1 000), so a pure boom never overtakes the
 *     players who did the damage.
 *
 *   points = (value destroyed, time-weighted) / 100 + gathered / 1 000
 *
 * The kill counts are exact (sqkill, the counter of the end-of-game table: a team's kills add up to
 * the other team's losses). The summary does not say who killed what, so the value of each kill is
 * the average of what the other side lost, and the time factor of a player is the moment of the
 * enemy deaths shared by the size of each army at that moment.
 */

/** Value of a destroyed building, in resources (the summary gives no building costs). */
const BUILDING_VALUE = 200;
/** When a unit cost is unknown: a villager is 50, anything else this. */
const UNIT_FALLBACK = 120;
/** A villager killed: its cost (50) plus part of the gathering it takes away (Martin, 13/12). */
export const VILLAGER_KILL = 100;
/** Before this time a game is still in its Feudal fight: what the "aggressor" title measures. */
export const PRESSURE_UNTIL = 14 * 60;
/** The time factor goes from START to END over FADE_FOR seconds, then stays at END. */
const TIME_START = 2;
const TIME_END = 0.5;
const FADE_FOR = 40 * 60;

/** Weight of damage done at time t: ×2 at 0:00, down in a straight line to ×0.5 at 40:00, then ×0.5. */
export function timeWeight(t: number): number {
  return Math.max(TIME_END, TIME_START - ((TIME_START - TIME_END) * Math.max(0, t)) / FADE_FOR);
}

export type Impact = {
  profileId: number;
  name: string;
  team: number;
  points: number;
  /** This player's share of their team's impact points (1 alone or in 1v1). */
  teamShare: number;
  /** Estimated value of the enemy units killed, in resources, before the time factor. */
  killedValue: number;
  villagersKilled: number;
  buildingsKilled: number;
  unitsKilled: number;
  /** Enemy villagers not trained because this player's attacks cut their production. */
  villagersDenied: number;
  gathered: number;
  villagersLost: number;
  /** Early pressure before 14:00: villagers and buildings destroyed ×2, army units killed ×1, villagers kept from coming out ×2. */
  pressure: number;
};

const isVillager = isVillagerKey;

function losses(p: SummaryPlayer) {
  const v: number[] = [];
  const b: number[] = [];
  const units: number[] = [];
  const kept = villagerLossFilter(p);
  for (const it of p.buildOrder) {
    const key = itemKey(it.icon);
    if (it.type === "Unit") {
      units.push(...it.destroyed);
      if (isVillager(key)) v.push(...it.destroyed.filter(kept));
    } else if (it.type === "Building") b.push(...it.destroyed);
  }
  return { villagers: v, buildings: b, units };
}

/** Value of the ARMY units a player lost (villagers left out), from unit costs (a fixed guess without a cost table). */
function lostValue(p: SummaryPlayer, costOf?: CostOf): number {
  let total = 0;
  for (const b of p.buildOrder) {
    if (b.type !== "Unit" || !b.destroyed.length) continue;
    const key = itemKey(b.icon);
    if (isVillager(key)) continue;
    // Same rule as the resource split (player-split.ts): with a cost table, an unknown unit counts 0.
    const cost = (costOf ? costOf(key, p.civilization) : null) ?? (costOf ? 0 : UNIT_FALLBACK);
    total += cost * b.destroyed.length;
  }
  return total;
}

export function impactPoints(summary: GameSummary, costOf?: CostOf): Impact[] {
  const ps = summary.players.map((p) => ({ p, team: Number(p.team), lives: militaryLives(p), lost: losses(p), f: computeFacts(p) }));
  const credit = new Map(ps.map((x) => [x.p, { v: 0, b: 0, u: 0, uW: 0, p: 0 }]));

  for (const victim of ps) {
    const foes = ps.filter((x) => x.team !== victim.team);
    if (foes.length === 0) continue;
    const share = (t: number, kind: "v" | "b" | "u") => {
      const armies = foes.map((x) => aliveAt(x.lives, t));
      const total = armies.reduce((a, b) => a + b, 0);
      foes.forEach((x, i) => {
        const part = total ? armies[i] / total : 1 / foes.length;
        const c = credit.get(x.p)!;
        if (kind === "u") {
          c.u += part;
          c.uW += part * timeWeight(t);
          return;
        }
        c[kind] += part;
        if (t < PRESSURE_UNTIL) c.p += 2 * part;
      });
    };
    victim.lost.villagers.forEach((t) => share(t, "v"));
    victim.lost.buildings.forEach((t) => share(t, "b"));
    victim.lost.units.forEach((t) => share(t, "u"));
    // Army units lost early also count as pressure, shared like the rest.
    for (const l of victim.lives) {
      if (l.died === null || l.died >= PRESSURE_UNTIL) continue;
      const armies = foes.map((x) => aliveAt(x.lives, l.died!));
      const total = armies.reduce((a, b) => a + b, 0);
      foes.forEach((x, i) => (credit.get(x.p)!.p += total ? armies[i] / total : 1 / foes.length));
    }
  }

  // Average value of a unit lost by each team, from its exact loss count.
  const teams = [...new Set(ps.map((x) => x.team))];
  const avgLoss = new Map(
    teams.map((t) => {
      const mates = ps.filter((x) => x.team === t);
      const value = mates.reduce((n, x) => n + lostValue(x.p, costOf), 0);
      const count = mates.reduce((n, x) => n + (x.p._stats?.sqlost ?? x.lost.units.length) - x.lost.villagers.length, 0);
      return [t, count ? value / count : 0];
    }),
  );

  const denied = deniedBy(forcedStops(summary));
  const rows = ps.map(({ p, team, lost, f }) => {
    const c = credit.get(p)!;
    const d = denied.get(Number(p.profileId)) ?? 0;
    const gathered = p.totalResourcesGathered?.total ?? 0;
    const enemies = teams.filter((t) => t !== team);
    const perKill = enemies.length ? enemies.reduce((n, t) => n + avgLoss.get(t)!, 0) / enemies.length : 0;
    // Villagers this player killed (shared by army presence) are worth VILLAGER_KILL each, the rest the enemy army average.
    const vk = Math.min(c.v, f.kills);
    const killedValue = (f.kills - vk) * perKill + vk * VILLAGER_KILL;
    const factor = c.u ? c.uW / c.u : 1;
    const raw = (killedValue * factor + BUILDING_VALUE * c.b) / 100 + gathered / 1000;
    return {
      profileId: Number(p.profileId),
      name: p.name,
      team,
      raw,
      points: Math.round(raw),
      teamShare: 1,
      killedValue: Math.round(killedValue),
      villagersKilled: Math.round(c.v),
      buildingsKilled: Math.round(c.b),
      unitsKilled: f.kills,
      villagersDenied: Math.round(d),
      gathered,
      villagersLost: lost.villagers.length,
      pressure: Math.round(c.p + 2 * d),
    };
  });
  return rows.map(({ raw, ...x }) => {
    const total = rows.filter((r) => r.team === x.team).reduce((n, r) => n + Math.max(0, r.raw), 0);
    return { ...x, teamShare: total > 0 ? Math.max(0, raw) / total : 1 };
  });
}

/** The MVP: most impact points; in a team game, taken from the winning side. */
export function mvp(summary: GameSummary, costOf?: CostOf): Impact | null {
  const all = impactPoints(summary, costOf);
  if (all.length < 2) return null;
  const winners = new Set(summary.players.filter((p) => p.result === "win").map((p) => Number(p.profileId)));
  const pool = all.filter((x) => winners.has(x.profileId));
  return [...(pool.length ? pool : all)].sort((a, b) => b.points - a.points)[0];
}

const nf = { format: (n: number) => new Intl.NumberFormat(tl("fr-FR", "en-US")).format(n) };
export const impactDetail = (x: Impact) =>
  tl(
    `${x.points} points d'impact : environ ${nf.format(x.killedValue)} ressources d'unités adverses détruites (${x.unitsKilled} unités tuées, dont ${x.villagersKilled} villageois), ${x.buildingsKilled} bâtiments détruits, ${nf.format(x.gathered)} ressources récoltées. Les dégâts faits tôt comptent plus.`,
    `${x.points} impact points: about ${nf.format(x.killedValue)} resources of enemy units destroyed (${x.unitsKilled} units killed, ${x.villagersKilled} of them villagers), ${x.buildingsKilled} buildings destroyed, ${nf.format(x.gathered)} resources gathered. Early damage counts more.`,
  );
