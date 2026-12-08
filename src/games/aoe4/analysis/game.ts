import { tl, analysisLang, lz } from "@/i18n/analysis-lang";
import { BANK_PHASE_LABEL } from "./bank";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { label, resolve } from "@/games/aoe4/data/names";
import { computeFacts, findings, THRESHOLDS, type Finding, type GameFacts } from "./aoe4";
import { isVillagerKey } from "./unit-kinds";

/**
 * Whole-game analysis: every player (self, teammates, opponents), from 1v1 to 4v4.
 * Built on the same measured facts as the single-player analysis.
 */

export type UnitLine = { key: string; label: string; produced: number; lost: number };
/** A build step; icon is the summary's icon path, for looking up the picture. */
/** named: false when no dictionary knew the item and label is only its humanized icon name. */
export type Step = { at: number; type: string; label: string; key?: string; icon?: string; pbgid?: number; named?: boolean };

export type PlayerReport = {
  player: SummaryPlayer;
  profileId: number;
  team: number;
  facts: GameFacts;
  findings: Finding[];
  units: UnitLine[];
  buildOrder: Step[];
  gathered: number;
  /** Share of the team's gathered resources, 0 to 1. */
  ecoShare: number;
  /** Share of the team's kills, 0 to 1. */
  killShare: number;
};

export type Opportunity = { opponent: string; title: string; detail: string };

export type GameReport = {
  me: PlayerReport | null;
  teams: PlayerReport[][];
  /** Mistakes of the opposing team that could be punished, from the viewer's side. */
  opportunities: Opportunity[];
};

const mmss = (s: number) => tl(`${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`, `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`);

// Civilization suffixes used by data.aoe4world icons, e.g. "kirkman_sco".
const CIV_SUFFIX = /_(ab|ay|by|ch|de|en|fr|gol|hl|hr|ja|je|jin|kt|ma|mac|mo|od|ot|ru|sco|sen|tug|vik|zx)$/;

/** "horse_archer_grassland_3" → "horse_archer"; "age2_great_pasture" → "great_pasture". */
export function itemKey(icon: string): string {
  return (icon.split("/").pop() ?? icon)
    .replace(/^age\d_/, "")
    .replace(/_grassland/, "")
    .replace(/_\d+$/, "")
    .replace(CIV_SUFFIX, "");
}

/** Fallback label for keys the names dictionary does not know. */
export function itemLabel(key: string): string {
  const s = key.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const AGES: Record<number, string> = lz(() => ({ 2: tl("Âge féodal", "Feudal Age"), 3: tl("Âge des châteaux", "Castle Age"), 4: tl("Âge impérial", "Imperial Age") }));

const isVillager = isVillagerKey;

/** Units produced and lost by type, most produced first. Villagers last. */
export function unitLines(player: SummaryPlayer): UnitLine[] {
  const byKey = new Map<string, UnitLine>();
  for (const b of player.buildOrder) {
    if (b.type !== "Unit") continue;
    const key = itemKey(b.icon);
    const line = byKey.get(key) ?? {
      key,
      label: label(key, analysisLang(), { civ: player.civilization, type: "Unit", icon: b.icon }),
      produced: 0,
      lost: 0,
    };
    // Starting units (t=0) are not production.
    line.produced += b.finished.filter((t) => t > 0).length;
    line.lost += b.destroyed.length;
    byKey.set(key, line);
  }
  return [...byKey.values()]
    .filter((l) => l.produced > 0 || l.lost > 0)
    .sort((a, b) => Number(isVillager(a.key)) - Number(isVillager(b.key)) || b.produced - a.produced || b.lost - a.lost);
}

const TIER: Record<string, string> = lz(() => ({ "2": tl("amélioré", "improved"), "3": tl("vétéran", "veteran"), "4": tl("d'élite", "elite") }));

/** "upgrades/spearman_3" → "Lancier vétéran": unit upgrades the names dictionary does not list. */
function upgradeLabel(icon: string, key: string, civ: string): string | null {
  const m = icon.match(/\/upgrades\/[a-z_]+_(\d)$/);
  if (!m || resolve(key, { civ, type: "Upgrade", icon })) return null;
  const unit = resolve(key, { civ, type: "Unit" });
  return unit ? `${unit.fr} ${TIER[m[1]] ?? ""}`.trim() : null;
}

/** First time each building, unit type, technology and age appears, villagers left out. */
export function buildSteps(player: SummaryPlayer, limit = 30): Step[] {
  const steps: Step[] = [];
  const seen = new Set<string>();
  for (const b of player.buildOrder) {
    if (b.type === "Animal") continue;
    const key = itemKey(b.icon);
    if (isVillager(key)) continue;
    const at = Math.min(...[...b.finished, ...b.constructed].filter((t) => t > 0));
    if (!Number.isFinite(at)) continue;
    const opts = { civ: player.civilization, type: b.type, icon: b.icon };
    const upgrade = b.type === "Age" ? null : upgradeLabel(b.icon, key, player.civilization);
    const name =
      b.type === "Age" ? (AGES[Number(b.icon.match(/(\d)$/)?.[1])] ?? tl("Nouvel âge", "New age")) : (upgrade ?? label(key, analysisLang(), opts));
    const named = b.type === "Age" || upgrade !== null || resolve(key, opts) !== undefined;
    const id = `${b.type}:${name}`;
    if (seen.has(id)) continue;
    seen.add(id);
    steps.push({ at, type: b.type, label: name, key, icon: b.icon, pbgid: b.pbgid, named });
  }
  return steps.sort((a, b) => a.at - b.at).slice(0, limit);
}

/** A step of the build order as played: every building, technology and age, units grouped by kind. */
export type PlayedStep = Step & { count: number };

/**
 * The build order a player really played, up to `until` seconds, in the shape of a written
 * build: each building placed (a second house is a step too), each technology, each age,
 * and the units produced, grouped by kind within `slice` seconds. Villagers are left out:
 * they are counted apart.
 */
export function playedBuild(player: SummaryPlayer, until: number, slice = 30): PlayedStep[] {
  const out: PlayedStep[] = [];
  const civ = player.civilization;
  for (const b of player.buildOrder) {
    if (b.type === "Animal") continue;
    const key = itemKey(b.icon);
    if (isVillager(key)) continue;
    const opts = { civ, type: b.type, icon: b.icon };
    const upgrade = b.type === "Age" ? null : upgradeLabel(b.icon, key, civ);
    const name = b.type === "Age" ? (AGES[Number(b.icon.match(/(\d)$/)?.[1])] ?? tl("Nouvel âge", "New age")) : (upgrade ?? label(key, analysisLang(), opts));
    const named = b.type === "Age" || upgrade !== null || resolve(key, opts) !== undefined;
    const base = { type: b.type, label: name, key, icon: b.icon, pbgid: b.pbgid, named };
    // Buildings carry their placing times; units, technologies and ages their finishing times.
    const times = (b.type === "Building" ? (b.constructed.length ? b.constructed : b.finished) : b.finished).filter((t) => t > 0 && t <= until);
    if (b.type === "Unit") {
      const bySlice = new Map<number, number[]>();
      for (const t of times) bySlice.set(Math.floor(t / slice), [...(bySlice.get(Math.floor(t / slice)) ?? []), t]);
      for (const ts of bySlice.values()) out.push({ ...base, at: Math.min(...ts), count: ts.length });
    } else if (b.type === "Age") {
      if (times.length) out.push({ ...base, at: Math.min(...times), count: 1 });
    } else {
      for (const t of new Set(times)) out.push({ ...base, at: t, count: 1 });
    }
  }
  // Same time: the age first, then buildings, technologies and units.
  const order: Record<string, number> = { Age: 0, Building: 1, Upgrade: 2, Unit: 3 };
  return out.sort((a, b) => a.at - b.at || (order[a.type] ?? 4) - (order[b.type] ?? 4));
}

const total = (r: Record<string, number>) => r.total ?? Object.values(r).reduce((s, v) => s + (v || 0), 0);

export function opportunities(mine: PlayerReport[], theirs: PlayerReport[]): Opportunity[] {
  const out: Opportunity[] = [];
  const myFeudal = mine.map((p) => p.facts.feudalAt).filter((t): t is number => t !== null);
  const myCastle = mine.map((p) => p.facts.castleAt).filter((t): t is number => t !== null);
  const fastest = (ts: number[]) => (ts.length ? Math.min(...ts) : null);

  for (const o of theirs) {
    const name = o.player.name;
    const f = o.facts;
    const gap = f.longestVillagerGap;
    if (gap && gap.to - gap.from > THRESHOLDS.villagerGap)
      out.push({
        opponent: name,
        title: tl("Villageois arrêtés", "Villagers stopped"),
        detail: tl(`Aucun villageois de ${mmss(gap.from)} à ${mmss(gap.to)} : son économie a stagné.`, `No villager from ${mmss(gap.from)} to ${mmss(gap.to)}: their economy stalled.`),
      });
    const myF = fastest(myFeudal);
    if (f.feudalAt !== null && myF !== null && f.feudalAt - myF >= 60)
      out.push({
        opponent: name,
        title: tl("Féodal tardif", "Late Feudal Age"),
        detail: tl(`Féodal à ${mmss(f.feudalAt)}, ${mmss(f.feudalAt - myF)} après vous : une fenêtre pour attaquer.`, `Feudal Age at ${mmss(f.feudalAt)}, ${mmss(f.feudalAt - myF)} after you: a window to attack.`),
      });
    const myC = fastest(myCastle);
    if (myC !== null && (f.castleAt === null ? true : f.castleAt - myC >= 90) && (f.castleAt ?? Infinity) > myC)
      out.push({
        opponent: name,
        title: tl("Château tardif", "Late Castle Age"),
        detail:
          f.castleAt === null
            ? tl(`Jamais passé en Château, vous y étiez à ${mmss(myC)}.`, `Never reached Castle Age, you were there at ${mmss(myC)}.`)
            : tl(`Château à ${mmss(f.castleAt)}, ${mmss(f.castleAt - myC)} après vous.`, `Castle Age at ${mmss(f.castleAt)}, ${mmss(f.castleAt - myC)} after you.`),
      });
    if (f.averageBank !== null && f.averageBank > THRESHOLDS.bankHigh)
      out.push({
        opponent: name,
        title: tl("Ressources qui dorment", "Idle resources"),
        detail: tl(`${f.bank ? tl(`Jusqu'à ${f.bank.peak.amount} ressources en réserve ${BANK_PHASE_LABEL[f.bank.peak.phase]} (à ${mmss(f.bank.peak.at)})`, `Up to ${f.bank.peak.amount} resources banked ${BANK_PHASE_LABEL[f.bank.peak.phase]} (at ${mmss(f.bank.peak.at)})`) : tl(`${f.averageBank} ressources en réserve en moyenne`, `${f.averageBank} resources banked on average`)} : son armée était plus petite que son économie.`, `${f.bank ? tl(`Jusqu'à ${f.bank.peak.amount} ressources en réserve ${BANK_PHASE_LABEL[f.bank.peak.phase]} (à ${mmss(f.bank.peak.at)})`, `Up to ${f.bank.peak.amount} resources banked ${BANK_PHASE_LABEL[f.bank.peak.phase]} (at ${mmss(f.bank.peak.at)})`) : tl(`${f.averageBank} ressources en réserve en moyenne`, `${f.averageBank} resources banked on average`)}: their army was smaller than their economy.`),
      });
    const worst = o.units.filter((u) => !isVillager(u.key) && u.lost >= 3).sort((a, b) => b.lost - a.lost)[0];
    if (worst && worst.lost >= worst.produced / 2)
      out.push({
        opponent: name,
        title: tl(`${worst.label} : mauvais choix`, `${worst.label}: poor choice`),
        detail: tl(`${worst.lost} perdus sur ${worst.produced} produits : cette unité ne passait pas contre vous.`, `${worst.lost} lost out of ${worst.produced} produced: this unit couldn't stand up to you.`),
      });
  }
  return out;
}

export function analyzeWholeGame(summary: GameSummary, profileId: number): GameReport {
  const reports = summary.players.map((player) => {
    const facts = computeFacts(player);
    return {
      player,
      profileId: Number(player.profileId),
      team: Number(player.team),
      facts,
      findings: findings(facts),
      units: unitLines(player),
      buildOrder: buildSteps(player),
      gathered: total(player.totalResourcesGathered ?? {}),
      ecoShare: 0,
      killShare: 0,
    } satisfies PlayerReport;
  });

  const teamIds = [...new Set(reports.map((r) => r.team))];
  const me = reports.find((r) => r.profileId === profileId) ?? null;
  // The viewer's team first.
  if (me) teamIds.sort((a, b) => Number(b === me.team) - Number(a === me.team));
  const teams = teamIds.map((id) => reports.filter((r) => r.team === id));

  for (const team of teams) {
    const eco = team.reduce((s, r) => s + r.gathered, 0);
    const kills = team.reduce((s, r) => s + r.facts.kills, 0);
    for (const r of team) {
      r.ecoShare = eco ? r.gathered / eco : 0;
      r.killShare = kills ? r.facts.kills / kills : 0;
    }
  }

  const mine = me ? teams.find((t) => t[0]?.team === me.team) ?? [] : [];
  const theirs = me ? reports.filter((r) => r.team !== me.team) : [];
  return { me, teams, opportunities: me ? opportunities(mine, theirs) : [] };
}
