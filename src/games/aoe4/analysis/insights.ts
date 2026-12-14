import { tl, lz } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { itemKey } from "./game";
import { VILLAGER_KEY } from "./unit-kinds";
import { villagerLossFilter } from "./villager-losses";
import { computeFacts, type GameFacts } from "./aoe4";
import { villagerTimeline } from "./villagers";
import { ECO_UNITS } from "./army";
import { impactDetail, mvp } from "./mvp";
import type { CostOf } from "./economy";

export { ECO_UNITS };

/**
 * Readings of a whole game from the aoe4world summary only (no replay file):
 * opening detected with a confidence, titles per player, age race, missing villagers,
 * score leaders and the team duel.
 */

const TOWN_CENTER = /^town_cent(er|re)$/;
const TOWER = /outpost|wooden_fortress|tower/;

type Timed = { key: string; type: string; at: number[]; lost: number };

function items(p: SummaryPlayer): Timed[] {
  const kept = villagerLossFilter(p);
  return p.buildOrder.map((b) => ({
    key: itemKey(b.icon),
    type: b.type,
    at: [...b.finished, ...b.constructed].filter((t) => t > 0),
    lost: (VILLAGER_KEY.test(itemKey(b.icon)) ? b.destroyed.filter(kept) : b.destroyed).length,
  }));
}

const countBefore = (list: Timed[], test: (t: Timed) => boolean, until: number) =>
  list.filter(test).reduce((n, t) => n + t.at.filter((x) => x <= until).length, 0);

export type OpeningKey = "dark_rush" | "feudal_rush" | "towers" | "boom" | "fast_castle" | "semi_fast_castle" | "standard";
export type Opening = { key: OpeningKey; label: string; confidence: number; reason: string };
/** How much an opening invests in army early (aggressive) or in economy and ages (greedy). */
export const OPENING_STYLE: Record<OpeningKey, "aggressive" | "greedy" | "balanced"> = {
  dark_rush: "aggressive",
  feudal_rush: "aggressive",
  towers: "aggressive",
  boom: "greedy",
  fast_castle: "greedy",
  semi_fast_castle: "balanced",
  standard: "balanced",
};

const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** 1 at or under `good`, 0 at or over `bad`, linear between. */
const under = (x: number | null, good: number, bad: number) => (x === null ? 0 : clamp((bad - x) / (bad - good)));
const over = (x: number, bad: number, good: number) => clamp((x - bad) / (good - bad));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Most likely opening, from age-up times, extra town centers, early towers and early army. */
export function detectOpening(p: SummaryPlayer, f: GameFacts = computeFacts(p)): Opening {
  const list = items(p);
  const military = (t: Timed) => t.type === "Unit" && !ECO_UNITS.test(t.key);
  const feudal = f.feudalAt;
  const armyDark = countBefore(list, military, feudal ?? 300);
  const army7 = countBefore(list, military, 7 * 60);
  const army10 = countBefore(list, military, 10 * 60);
  const tcs = list.filter((t) => t.type === "Building" && TOWN_CENTER.test(t.key)).flatMap((t) => t.at).sort((a, b) => a - b);
  const towers = countBefore(list, (t) => t.type === "Building" && TOWER.test(t.key), 8 * 60);

  const candidates: Opening[] = [
    {
      key: "dark_rush",
      label: "Rush à l'Âge sombre",
      confidence: over(armyDark, 2, 6),
      reason: tl(`${armyDark} unités militaires avant le Féodal`, `${armyDark} military units before Feudal Age`),
    },
    {
      key: "feudal_rush",
      label: "Rush féodal",
      confidence: under(feudal, 300, 400) * over(army7, 3, 10),
      reason: tl(`Féodal à ${feudal ? mmss(feudal) : "?"}, ${army7} unités militaires avant 7:00`, `Feudal Age at ${feudal ? mmss(feudal) : "?"}, ${army7} military units before 7:00`),
    },
    {
      key: "towers",
      label: "Tours en Féodal",
      confidence: over(towers, 1, 3),
      reason: tl(`${towers} tour${towers > 1 ? "s" : ""} ou avant-poste${towers > 1 ? "s" : ""} avant 8:00`, `${towers} tower${towers > 1 ? "s" : ""} or outpost${towers > 1 ? "s" : ""} before 8:00`),
    },
    {
      key: "boom",
      label: tcs.length >= 2 && tcs[1] <= 9 * 60 ? "Boom à 3 centres-villes" : "Boom à 2 centres-villes",
      confidence: tcs.length ? under(tcs[0], 8 * 60, 13 * 60) : 0,
      reason: tcs.length ? tl(`centre-ville supplémentaire à ${mmss(tcs[0])}`, `extra Town Center at ${mmss(tcs[0])}`) : "",
    },
    {
      key: "fast_castle",
      label: "Château rapide",
      confidence: under(f.castleAt, 11 * 60, 13 * 60) * (1 - over(army10, 4, 12)),
      reason: tl(`Château à ${f.castleAt ? mmss(f.castleAt) : "?"} avec ${army10} unités militaires avant 10:00`, `Castle Age at ${f.castleAt ? mmss(f.castleAt) : "?"} with ${army10} military units before 10:00`),
    },
    {
      key: "semi_fast_castle",
      label: "Château semi-rapide",
      confidence: under(f.castleAt, 13 * 60, 16 * 60) * over(army10, 3, 8) * (1 - under(f.castleAt, 11 * 60, 12 * 60)),
      reason: tl(`Château à ${f.castleAt ? mmss(f.castleAt) : "?"} après une armée féodale`, `Castle Age at ${f.castleAt ? mmss(f.castleAt) : "?"} after a Feudal army`),
    },
  ];
  const best = candidates.sort((a, b) => b.confidence - a.confidence)[0];
  if (best.confidence < 0.35)
    return { key: "standard", label: "Ouverture standard", confidence: Math.min(90, Math.round(100 * (1 - best.confidence))), reason: tl("pas de signal fort d'agression ni de boom", "no strong sign of aggression or boom") };
  return { ...best, confidence: Math.round(best.confidence * 100) };
}

/** Largest villager shortfall against the player's town centers never stopping (see villagers.ts). */
export function missingVillagers(p: SummaryPlayer): { count: number; at: number | null; stops: number } {
  const t = villagerTimeline(p, 0);
  return { count: t.missing, at: t.missingAt, stops: t.stops.length };
}

export type Title = { id: string; label: string; detail: string; good: boolean };

type P = { p: SummaryPlayer; f: GameFacts; team: number; gathered: number; villagersLost: number; buildingsLost: number };

/** Titles, in French, earned by each player of the game (profileId → titles). */
export function playerTitles(summary: GameSummary, costOf?: CostOf): Map<number, Title[]> {
  const ps: P[] = summary.players.map((p) => {
    const list = items(p);
    return {
      p,
      f: computeFacts(p),
      team: Number(p.team),
      gathered: p.totalResourcesGathered?.total ?? 0,
      villagersLost: list.filter((t) => t.type === "Unit" && /^(mounted_|gilded_)?villager$/.test(t.key)).reduce((n, t) => n + t.lost, 0),
      buildingsLost: list.filter((t) => t.type === "Building").reduce((n, t) => n + t.lost, 0),
    };
  });
  const out = new Map<number, Title[]>(ps.map((x) => [Number(x.p.profileId), []]));
  const give = (x: P, t: Title) => out.get(Number(x.p.profileId))!.push(t);
  const top = (score: (x: P) => number) => [...ps].sort((a, b) => score(b) - score(a))[0];
  if (ps.length < 2) return out;

  // MVP on impact points (mvp.ts), not on the in-game score that favours economy over early pressure.
  const best = mvp(summary, costOf);
  const star = best && ps.find((x) => Number(x.p.profileId) === best.profileId);
  if (best && star) give(star, { id: "mvp", label: "MVP", detail: impactDetail(best), good: true });
  const mil = top((x) => x.p.scores.military);
  if (mil.p.scores.military > 0) give(mil, { id: "general", label: "Le général", detail: tl("Meilleur score militaire", "Best military score"), good: true });
  const tech = top((x) => x.p.scores.technology);
  if (tech.p.scores.technology > 0) give(tech, { id: "savant", label: "Le savant", detail: tl("Meilleur score technologique", "Best technology score"), good: true });
  const eco = top((x) => x.gathered);
  if (eco.gathered > 0) give(eco, { id: "intendant", label: "L'intendant", detail: tl(`Le plus de ressources récoltées (${eco.gathered})`, `Most resources gathered (${eco.gathered})`), good: true });
  const killer = top((x) => x.f.kills);
  if (killer.f.kills > 0) give(killer, { id: "boucher", label: "Le boucher", detail: tl(`Le plus d'unités tuées (${killer.f.kills})`, `Most units killed (${killer.f.kills})`), good: true });

  for (const team of new Set(ps.map((x) => x.team))) {
    const mates = ps.filter((x) => x.team === team);
    if (mates.length < 2) continue;
    const won = mates[0].p.result === "win";
    const low = [...mates].sort((a, b) => a.p.scores.total - b.p.scores.total)[0];
    const high = [...mates].sort((a, b) => b.p.scores.total - a.p.scores.total)[0];
    if (won && low.p.scores.total < 0.6 * high.p.scores.total)
      give(low, { id: "porte", label: "Porté", detail: tl("Victoire avec le plus petit score de l'équipe", "Win with the team's lowest score"), good: false });
    if (!won && high.p.scores.total > 1.4 * low.p.scores.total)
      give(high, { id: "pilier", label: "Le pilier", detail: tl("Meilleur score d'une équipe battue", "Best score of a defeated team"), good: true });
  }
  for (const x of ps) {
    if (x.villagersLost >= 10) give(x, { id: "pille", label: "Pillé", detail: tl(`${x.villagersLost} villageois perdus`, `${x.villagersLost} villagers lost`), good: false });
    if (x.buildingsLost >= 8) give(x, { id: "murs", label: "Murs de papier", detail: tl(`${x.buildingsLost} bâtiments perdus`, `${x.buildingsLost} buildings lost`), good: false });
    if (x.f.kills <= 2 && (summary.duration ?? 0) > 12 * 60) give(x, { id: "pacifiste", label: "Pacifiste", detail: tl(`${x.f.kills} unité${x.f.kills > 1 ? "s" : ""} tuée${x.f.kills > 1 ? "s" : ""} en ${Math.round((summary.duration ?? 0) / 60)} min`, `${x.f.kills} unit${x.f.kills > 1 ? "s" : ""} killed in ${Math.round((summary.duration ?? 0) / 60)} min`), good: false });
  }
  return out;
}

export type AgeRace = { age: string; entries: { profileId: number; name: string; team: number; at: number }[] }[];

/** Who reached each age when, fastest first. */
export function ageRace(summary: GameSummary): AgeRace {
  const facts = summary.players.map((p) => ({ p, f: computeFacts(p) }));
  return (
    [
      [tl("Féodal", "Feudal"), "feudalAt"],
      [tl("Château", "Castle"), "castleAt"],
      [tl("Impérial", "Imperial"), "imperialAt"],
    ] as const
  )
    .map(([age, k]) => ({
      age,
      entries: facts
        .filter((x) => x.f[k] !== null)
        .map((x) => ({ profileId: Number(x.p.profileId), name: x.p.name, team: Number(x.p.team), at: x.f[k] as number }))
        .sort((a, b) => a.at - b.at),
    }))
    .filter((a) => a.entries.length > 0);
}

export type Leader = { category: string; name: string; profileId: number; value: number };
const CATEGORIES = lz(() => [
  ["total", tl("Score total", "Total score")],
  ["military", tl("Militaire", "Military")],
  ["economy", tl("Économie", "Economy")],
  ["technology", tl("Technologie", "Technology")],
  ["society", tl("Société", "Society")],
] as const);

export function scoreLeaders(summary: GameSummary): Leader[] {
  return CATEGORIES.map(([k, category]) => {
    const best = [...summary.players].sort((a, b) => (b.scores[k] ?? 0) - (a.scores[k] ?? 0))[0];
    return { category, name: best.name, profileId: Number(best.profileId), value: best.scores[k] ?? 0 };
  });
}

export type DuelRow = { label: string; values: number[] };

/** Team against team: score, resources gathered, units killed, units lost. One value per team, in `teamOrder`. */
export function teamDuel(summary: GameSummary, teamOrder: number[]): DuelRow[] {
  const sum = (team: number, v: (p: SummaryPlayer) => number) =>
    summary.players.filter((p) => Number(p.team) === team).reduce((s, p) => s + v(p), 0);
  const f = (p: SummaryPlayer) => computeFacts(p);
  return [
    { label: tl("Score", "Score"), values: teamOrder.map((t) => sum(t, (p) => p.scores.total)) },
    { label: tl("Ressources récoltées", "Resources gathered"), values: teamOrder.map((t) => sum(t, (p) => p.totalResourcesGathered?.total ?? 0)) },
    { label: tl("Unités tuées", "Units killed"), values: teamOrder.map((t) => sum(t, (p) => f(p).kills)) },
    { label: tl("Unités perdues", "Units lost"), values: teamOrder.map((t) => sum(t, (p) => f(p).losses)) },
  ];
}
