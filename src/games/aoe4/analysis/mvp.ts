import { tl } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { aliveAt, militaryLives } from "./army";
import { computeFacts } from "./aoe4";
import { itemKey } from "./game";
import { deniedBy, forcedStops } from "./pressure";
import { isVillagerKey } from "./unit-kinds";

/**
 * Impact points: who weighed most on the game, for the MVP title.
 *
 * The in-game score rewards economy and technology, so a boomer always beats the
 * player who spent the first ten minutes hurting the opponent. Impact points count
 * what each player did to the other side, with early damage worth double:
 *
 *   - enemy villager killed: 4 points (8 before 10:00; worth less and less after 20:00, half at 40:00)
 *   - enemy building destroyed: 2 points until 12:00 (4 before 10:00), 1 point until 20:00, then down to 0.5 at 40:00
 *   - enemy army unit killed: 1 point
 *   - enemy villager kept from coming out (production cut during an attack, see
 *     pressure.ts): 2 points
 *   - every 200 resources gathered: 1 point
 *   - own villager lost: −2 points (fading like the villagers killed)
 *
 * The summary does not say who killed what. Each enemy death is shared among the
 * opposing players by the size of their army at that moment, so the player whose
 * army was there gets the credit.
 */

export const EARLY = 10 * 60;
/** From this time on, villagers are worth less: late in the game they are replaced easily. */
export const VILLAGER_FADE_FROM = 20 * 60;
/** The villager weight reaches its floor this long after it starts to fade. */
const VILLAGER_FADE_FOR = 20 * 60;
const VILLAGER_FLOOR = 0.5;
/** Buildings: full value until 12:00, half from 12:00 to 20:00, then fading to a quarter (0.5 point) at 40:00. */
export const BUILDING_FULL_UNTIL = 12 * 60;
const BUILDING_FLOOR = 0.25;
const P = { villager: 4, building: 2, unit: 1, denied: 2, resources: 200, villagerLost: 2 };
/**
 * Diminishing returns on villagers killed (Martin, 11/12): the first VILLAGER_FULL (weighted) villagers are
 * worth 4 points each, the following ones 2, so one huge raid cannot decide the MVP alone.
 */
export const VILLAGER_FULL = 10;
const VILLAGER_AFTER = 2;
/** Before this time a game is still in its Feudal fight: what the "aggressor" title measures. */
export const PRESSURE_UNTIL = 14 * 60;

/** Weight of a villager killed or lost at time t: 1 until 20:00, then smoothly down to 0.25 at 40:00. */
export function villagerWeight(t: number): number {
  if (t <= VILLAGER_FADE_FROM) return 1;
  return Math.max(VILLAGER_FLOOR, 1 - ((1 - VILLAGER_FLOOR) * (t - VILLAGER_FADE_FROM)) / VILLAGER_FADE_FOR);
}

/** Weight of a building destroyed at time t: 1 until 12:00 (2 points), 0.5 until 20:00 (1 point), then down to 0.25 (0.5 point) at 40:00. */
export function buildingWeight(t: number): number {
  if (t <= BUILDING_FULL_UNTIL) return 1;
  if (t <= VILLAGER_FADE_FROM) return 0.5;
  return Math.max(BUILDING_FLOOR, 0.5 - ((0.5 - BUILDING_FLOOR) * (t - VILLAGER_FADE_FROM)) / VILLAGER_FADE_FOR);
}

export type Impact = {
  profileId: number;
  name: string;
  team: number;
  points: number;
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
  for (const it of p.buildOrder) {
    const key = itemKey(it.icon);
    if (it.type === "Unit" && isVillager(key)) v.push(...it.destroyed);
    else if (it.type === "Building") b.push(...it.destroyed);
  }
  return { villagers: v, buildings: b };
}

export function impactPoints(summary: GameSummary): Impact[] {
  const ps = summary.players.map((p) => ({ p, team: Number(p.team), lives: militaryLives(p), lost: losses(p), f: computeFacts(p) }));
  const credit = new Map(ps.map((x) => [x.p, { v: 0, b: 0, bW: 0, vEarly: 0, bEarly: 0, vFaded: 0, p: 0 }]));

  for (const victim of ps) {
    const foes = ps.filter((x) => x.team !== victim.team);
    if (foes.length === 0) continue;
    const share = (t: number, kind: "v" | "b") => {
      const armies = foes.map((x) => aliveAt(x.lives, t));
      const total = armies.reduce((a, b) => a + b, 0);
      foes.forEach((x, i) => {
        const part = total ? armies[i] / total : 1 / foes.length;
        const c = credit.get(x.p)!;
        c[kind] += part;
        if (kind === "v") c.vFaded += part * villagerWeight(t);
        else c.bW += part * buildingWeight(t);
        if (t < EARLY) c[kind === "v" ? "vEarly" : "bEarly"] += part;
        if (t < PRESSURE_UNTIL) c.p += 2 * part;
      });
    };
    victim.lost.villagers.forEach((t) => share(t, "v"));
    victim.lost.buildings.forEach((t) => share(t, "b"));
    // Army units lost early also count as pressure, shared like the rest.
    for (const l of victim.lives) {
      if (l.died === null || l.died >= PRESSURE_UNTIL) continue;
      const armies = foes.map((x) => aliveAt(x.lives, l.died!));
      const total = armies.reduce((a, b) => a + b, 0);
      foes.forEach((x, i) => (credit.get(x.p)!.p += total ? armies[i] / total : 1 / foes.length));
    }
  }

  const denied = deniedBy(forcedStops(summary));
  return ps.map(({ p, team, lost, f }) => {
    const c = credit.get(p)!;
    const d = denied.get(Number(p.profileId)) ?? 0;
    const gathered = p.totalResourcesGathered?.total ?? 0;
    const vWeighted = c.vFaded + c.vEarly;
    const points =
      P.villager * Math.min(vWeighted, VILLAGER_FULL) + VILLAGER_AFTER * Math.max(0, vWeighted - VILLAGER_FULL) +
      P.building * (c.bW + c.bEarly) +
      P.unit * f.kills +
      P.denied * d +
      gathered / P.resources -
      P.villagerLost * lost.villagers.reduce((n, t) => n + villagerWeight(t), 0);
    return {
      profileId: Number(p.profileId),
      name: p.name,
      team,
      points: Math.round(points),
      villagersKilled: Math.round(c.v),
      buildingsKilled: Math.round(c.b),
      unitsKilled: f.kills,
      villagersDenied: Math.round(d),
      gathered,
      villagersLost: lost.villagers.length,
      pressure: Math.round(c.p + 2 * d),
    };
  });
}

/** The MVP: most impact points; in a team game, taken from the winning side. */
export function mvp(summary: GameSummary): Impact | null {
  const all = impactPoints(summary);
  if (all.length < 2) return null;
  const winners = new Set(summary.players.filter((p) => p.result === "win").map((p) => Number(p.profileId)));
  const pool = all.filter((x) => winners.has(x.profileId));
  return [...(pool.length ? pool : all)].sort((a, b) => b.points - a.points)[0];
}

const nf = { format: (n: number) => new Intl.NumberFormat(tl("fr-FR", "en-US")).format(n) };
export const impactDetail = (x: Impact) =>
  tl(`${x.points} points d'impact : ${x.villagersKilled} villageois et ${x.buildingsKilled} bâtiments adverses détruits, ${x.unitsKilled} unités tuées${x.villagersDenied ? tl(`, ${x.villagersDenied} villageois adverses empêchés de sortir`, `, ${x.villagersDenied} opposing villagers kept from coming out`) : ""}, ${nf.format(x.gathered)} ressources récoltées`, `${x.points} impact points: ${x.villagersKilled} villagers and ${x.buildingsKilled} buildings destroyed, ${x.unitsKilled} units killed${x.villagersDenied ? tl(`, ${x.villagersDenied} villageois adverses empêchés de sortir`, `, ${x.villagersDenied} opposing villagers kept from coming out`) : ""}, ${nf.format(x.gathered)} resources gathered`);
