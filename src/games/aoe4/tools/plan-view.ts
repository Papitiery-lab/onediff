// Server side of the game plan: loads the data (aoe4world win rates and matchups, the team sample,
// data.aoe4world units for the counters) and turns teamPlan() into ready-to-show texts, so the
// same card works on the tool page, the live game page and the player profile.

import { createTranslator } from "next-intl";
import fr from "../../../../messages/fr.json";
import en from "../../../../messages/en.json";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { PLUS_LEVELS, PLUS_RATINGS, type PlusLevel as Rank } from "@/games/aoe4/aoe4world/stats";
import { civStatsFrom } from "@/games/aoe4/aoe4world/cumulative";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { availableUnits, getUnits, type DataUnit } from "@/games/aoe4/data/counters";
import { isArmy, roleOf, type ArmyData, type ProArmies, type UnitPick, type UnitRole } from "@/games/aoe4/tools/armies";
import proData from "@/games/aoe4/tools/data/pro-armies.json";
import { itemIcon, itemIconMap } from "@/games/aoe4/data/item-icons";
import { label } from "@/games/aoe4/data/names";
import { getMatchupStatsPlus } from "@/games/aoe4/tools/matchups";
import { MAPS, mapSheet } from "@/games/aoe4/maps/maps";
import { mapSheetHref } from "@/games/aoe4/maps/map-in-game";
import { proInsightsFor } from "@/games/aoe4/analysis/pro-insights";
import { planAdvice } from "@/games/aoe4/tools/plan-advice";
import { briefing, type BriefLine } from "@/games/aoe4/tools/briefing";
import sampleData from "@/games/aoe4/tools/data/team-sample.json";
import {
  EMPTY_SAMPLE,
  statsLeaderboard,
  TEAM_CIVS,
  TEAM_MODES,
  teamModel,
  teamPlan,
  teamSize,
  type Matchups,
  type PlayerPlan,
  type TeamMode,
  type TeamModel,
  type TeamSample,
} from "@/games/aoe4/tools/teams";
import { intlLocale, pct, type Lang } from "@/i18n/format";

export const sample = sampleData as unknown as TeamSample;
export const PLAN_PATH = "/aoe4/outils/compositions";

export const modeOf = (v?: string | null): TeamMode => (TEAM_MODES.includes(v as TeamMode) ? (v as TeamMode) : "rm_2v2");
/** Civs of one side from URL params (n1..n4 for us, e1..e4 for them). */
export function civsFrom(get: (key: string) => string | null | undefined, prefix: "n" | "e", size: number): string[] {
  return [1, 2, 3, 4]
    .slice(0, size)
    .map((i) => get(`${prefix}${i}`))
    .filter((c): c is string => !!c && TEAM_CIVS.includes(c));
}
export function planHref(mode: TeamMode, ours: string[], theirs: string[], map?: string | null, rank?: Rank | null): string {
  const q = new URLSearchParams({ mode });
  ours.forEach((c, i) => q.set(`n${i + 1}`, c));
  theirs.forEach((c, i) => q.set(`e${i + 1}`, c));
  if (map) q.set("carte", map);
  if (rank) q.set("rang", rank);
  return `${PLAN_PATH}?${q}`;
}
/** Maps with a sheet, for the map picker: slug and name. */
export const PLAN_MAPS = MAPS.map((m) => ({ slug: m.slug, name: m.name }));

/** League from a URL param (`?rang=gold`), or null for every level. */
/** "This league and above" (Martin, 14/12), Conqueror IV alone; null is Bronze + (everyone). */
export const rankOf = (v?: string | null): Rank | null => ((PLUS_LEVELS as readonly string[]).includes(v ?? "") && v !== "bronze" ? (v as Rank) : null);

async function winRates(mode: TeamMode, rank: Rank | null): Promise<Record<string, number>> {
  try {
    const stats = await civStatsFrom(statsLeaderboard(mode), rank ?? undefined);
    return Object.fromEntries(stats.data.map((d) => [d.civilization, d.win_rate]));
  } catch {
    return {};
  }
}

async function matchups(mode: TeamMode, rank: Rank | null): Promise<Matchups> {
  if (mode !== "rm_1v1") return {};
  try {
    const stats = await getMatchupStatsPlus("rm_solo", PLUS_RATINGS[rank ?? "bronze"]);
    return Object.fromEntries(stats.data.map((m) => [`${m.civilization}>${m.other_civilization}`, [m.win_rate, m.games_count] as [number, number]]));
  } catch {
    return {};
  }
}

/** Civ strength (and 1v1 matchups) at a league, or at every level. The pairs come from the top players. */
export async function modelFor(mode: TeamMode, rank: Rank | null = null): Promise<TeamModel> {
  const [rates, vs] = await Promise.all([winRates(mode, rank), matchups(mode, rank)]);
  return teamModel(mode === "rm_1v1" ? EMPTY_SAMPLE : sample.modes[mode], rates, vs);
}

const pro = proData as unknown as { games: number; civs: ProArmies };
/** Games behind the armies of the top players (data/pro-armies.json). */
export const PRO_GAMES = pro.games;

/** Rosters from data.aoe4world and the top players' armies, for teamArmies(). */
function armyData(units: DataUnit[] | null): ArmyData | undefined {
  if (!units) return undefined;
  const cache = new Map<string, Map<string, UnitRole>>();
  const roster = (civ: string, age: 2 | 3 | 4) => {
    const k = `${civ}:${age}`;
    if (!cache.has(k))
      cache.set(k, new Map([...availableUnits(units, age, civ)].filter(([id]) => isArmy(id)).map(([id, v]) => [id, roleOf(v)])));
    return cache.get(k)!;
  };
  return { roster, pro: pro.civs };
}

/** Above / below these, a line-up starts ahead / behind; in between the game is close (green / red / neutral). */
export const CHANCE_AHEAD = 0.53;
export const CHANCE_BEHIND = 0.47;

export type UnitView = { key: string; name: string; icon: string | null; why: string; duty: boolean };
export type PlayerView = {
  civ: string;
  name: string;
  flag: string;
  role: string;
  roleText: string;
  tip: string;
  usual: string | null;
  /** Why the plan is not the usual one (team balance, or the enemy and the map). */
  usualWhy: string | null;
  position: string | null;
  timings: { label: string; range: string }[];
  armies: { label: string; units: UnitView[] }[];
};
export type PlanView = {
  mode: TeamMode;
  href: string;
  chance: number;
  chanceText: string;
  /** One line under the title: ahead, close or behind, and what it means. */
  verdict: string;
  players: PlayerView[];
  enemies: PlayerView[];
  /** Each age: what each player does (in team order) and the army they make together. */
  ages: { label: string; cells: { civ: string; text: string; units: UnitView[] }[]; together: string[] }[];
  /** Against them: when they hit, with what, and who answers with what. */
  threats: string[];
  /** The same lines grouped per enemy player (same order as `enemies`): "contre les Vikings…" (Martin, 14/12). */
  threatsByEnemy: string[][];
  /** What 1DIFF recommends for the viewer from the played and won statistics, strongest first. */
  advice: string[];
  /** Tips from pros, casters and creators for this match-up, with the link to the video (shown as reminders in the overlay). */
  pros: { text: string; who: string; link: string; kind: string }[];
  /** On the map: who takes control, sacred sites, relics, trade. */
  actions: string[];
  /** The map, when it has a sheet: its traits. */
  map: { name: string; tags: string[]; layout: string; href: string; open: string } | null;
  labels: {
    plan: string; chance: string; chanceHow: string; eachEnemy: string; army: string; theirs: string; theirArmy: string; open: string; duty: string; armySource: string;
    threats: string; together: string; actions: string; answer: string;
    /** "Contre les Vikings", one per enemy (same order as `enemies`). */
    against: string[];
  };
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The plan of `ours` (against `theirs` when known), with every text in `lang`. */
export async function planView(mode: TeamMode, ours: string[], theirs: string[], lang: Lang, map?: string | null, rank: Rank | null = null, me = 0): Promise<PlanView> {
  const size = teamSize(mode);
  ours = ours.slice(0, size);
  theirs = theirs.slice(0, size);
  // createTranslator, not getTranslations: route handlers have no locale segment to read.
  const t = createTranslator({ locale: lang, messages: lang === "en" ? en : fr, namespace: "Aoe4Teams" });
  const [model, units, icons] = await Promise.all([
    modelFor(mode, rank),
    getUnits().catch(() => null),
    itemIconMap().catch(() => new Map<string, string>()),
  ]);
  const sheet = mapSheet(map);
  const plan = teamPlan(model, ours, theirs, armyData(units), sheet ? { favours: sheet.favours, hinders: sheet.hinders } : undefined);
  const b = briefing(plan.players, plan.enemies, sheet);
  const tm = createTranslator({ locale: lang, messages: lang === "en" ? en : fr, namespace: "Aoe4Maps" });
  const list = (civs: string[]) => new Intl.ListFormat(intlLocale(lang), { type: "conjunction" }).format(civs.map((c) => civLabel(c, lang)));
  const unitName = (key: string, civ: string) => label(key, lang, { civ, type: "unit" });
  const listOf = (items: string[]) => new Intl.ListFormat(intlLocale(lang), { type: "conjunction" }).format([...new Set(items)]);
  const brief = (l: BriefLine) => {
    const values: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(l.values)) {
      if (typeof v !== "object") values[k] = k === "civ" ? civLabel(String(v), lang) : v;
      else if ("civs" in v) {
        values[k] = list(v.civs);
        values.n = v.civs.length;
      } else if ("units" in v) values[k] = listOf(v.units.map((r) => unitName(r.id, r.civ) + (v.count ? ` ×${v.count}` : "")));
      else values[k] = listOf(v.answers.map((a) => `${civLabel(a.civ, lang)} (${unitName(a.unit.id, a.unit.civ)})`));
    }
    return t(`brief.${l.key}` as Parameters<typeof t>[0], values as never);
  };
  const ageLabel = (age: 2 | 3 | 4) => (age === 4 ? t("briefLabels.imperial") : t("timing", { key: age === 2 ? "feudal" : "castle" }));
  const unit = (u: UnitPick, civ: string): UnitView => ({
    key: u.id,
    name: unitName(u.id, civ),
    icon: itemIcon(icons, u.id, { civ, type: "Unit" }) ?? null,
    why: t("why", {
      kind: u.share == null && (u.why === "core" || u.why === "backbone") ? `${u.why}Usual` : u.why,
      units: new Intl.ListFormat(intlLocale(lang), { type: "conjunction" }).format([...new Set(u.against.map((r) => unitName(r.id, r.civ)))]),
      share: u.share != null ? pct(u.share * 100, lang, 0) : "",
    }),
    duty: u.duty,
  });
  const player = (p: PlayerPlan): PlayerView => ({
    civ: p.civ,
    name: civLabel(p.civ, lang),
    flag: flagSrc(p.civ),
    role: p.role,
    roleText: t("role", { role: p.role }),
    tip: t("tip", { role: p.role }),
    usual: p.usual ? t("usual", { role: p.usual }) : null,
    usualWhy: p.usualWhy ? t("usualWhy", { why: p.usualWhy, early: p.role === "rush" || p.role === "pressure" ? "yes" : "no" }) : null,
    // Pocket or flank depends on the spawns, unknown before the game: never shown (Martin, 06/12).
    position: null,
    timings: p.timings.map((tm) => ({ label: t("timing", { key: tm.key }), range: `${clock(tm.from)}–${clock(tm.to)}` })),
    armies: p.armies.filter((a) => a.age !== 4).map((a) => ({ label: ageLabel(a.age), units: a.units.map((u) => unit(u, p.civ)) })),
  });
  const mine = ours[me] ?? ours[0];
  const advice = mine ? await planAdvice(mine, theirs, lang).catch(() => []) : [];
  const clip = (x: string) => (x.length > 230 ? `${x.slice(0, 227).trimEnd()}…` : x);
  const pros = mine
    ? proInsightsFor({ civ: mine, opponents: theirs, map: map ?? "" }, lang, 4).map((i) => ({ text: clip((lang === "en" ? i.en : i.fr) ?? i.fr), who: i.who, link: i.link, kind: i.kind }))
    : [];
  return {
    mode,
    href: planHref(mode, ours, theirs, sheet?.slug, rank),
    chance: plan.chance,
    chanceText: pct(plan.chance * 100, lang),
    verdict: t("verdict", { level: plan.chance >= CHANCE_AHEAD ? "ahead" : plan.chance <= CHANCE_BEHIND ? "behind" : "close" }),
    players: plan.players.map(player),
    enemies: plan.enemies.map(player),
    ages: b.ages.map((a) => ({
      label: ageLabel(a.age),
      cells: a.cells.map((c) => ({ civ: c.civ, text: brief(c.line), units: c.units.map((u) => unit(u, c.civ)) })),
      together: a.together.map(brief),
    })),
    threats: b.threats.map(brief),
    // A line about several of them (they boom, same Castle army) goes under the first one it names only: no repeats.
    threatsByEnemy: plan.enemies.map((_, i) => b.threats.filter((l) => plan.enemies.findIndex((x) => l.against?.includes(x.civ)) === i).map(brief)),
    advice,
    pros,
    actions: b.actions.map(brief),
    map: sheet
      ? {
          name: sheet.name,
          tags: [
            tm("kind", { kind: sheet.kind }),
            tm("openness", { value: sheet.openness }),
            tm("walls", { value: sheet.walls }),
            tm("goldExposure", { value: sheet.gold.exposure }),
          ],
          layout: sheet.layout[lang],
          href: mapSheetHref(sheet.ids[0], size),
          open: tm("openSheet"),
        }
      : null,
    labels: {
      plan: t("plan"),
      chance: t("chanceLabel"),
      chanceHow: t("chanceHow"),
      eachEnemy: t("eachEnemy"),
      army: t(theirs.length ? "armyVs" : "armyUsual"),
      theirs: t("theirs"),
      theirArmy: t("theirArmy"),
      threats: t("briefLabels.threats"),
      together: t("briefLabels.together"),
      actions: t("briefLabels.actions"),
      answer: t("briefLabels.answer"),
      against: plan.enemies.map((e) => t("briefLabels.against", { civ: civLabel(e.civ, lang) })),
      open: t("openPlan"),
      duty: t("duty"),
      armySource: t("armySource", { games: PRO_GAMES }),
    },
  };
}
