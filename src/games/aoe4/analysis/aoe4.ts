import { tl, analysisLang } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { BANK_PHASE_LABEL, bankSamples, bankSummary, type BankSummary } from "./bank";

/**
 * First version of the single-game analysis for AoE IV.
 *
 * Every finding is a measured fact from the game summary, compared with a
 * threshold. The thresholds are provisional: they will be replaced by averages
 * of players at the same Elo, civilization and mode once games are collected.
 */

export type Finding = {
  kind: "strength" | "weakness" | "info";
  title: string;
  detail: string;
};

export type GameFacts = {
  feudalAt: number | null;
  castleAt: number | null;
  imperialAt: number | null;
  villagersBuilt: number;
  /** Longest gap without a new villager before Castle Age (or 10 min), in seconds. */
  longestVillagerGap: { from: number; to: number } | null;
  /**
   * Unspent resources after 5 min, sampled every 20 s, weighted by the phase of the game (bank.ts):
   * floating in Feudal counts in full, in Imperial or at the population cap hardly at all.
   * The findings, the coach and the opponent's openings judge this weighted value.
   */
  averageBank: number | null;
  /** The plain average, for display. */
  rawBank: number | null;
  /** The moment that weighs most: its real amount and time. */
  peakBank: { at: number; amount: number } | null;
  bank: BankSummary | null;
  kills: number;
  losses: number;
  apm: number;
  inactivePeriods: number;
  scores: SummaryPlayer["scores"];
};

export const THRESHOLDS = {
  feudalFast: 5 * 60,
  feudalSlow: 6 * 60 + 30,
  castleSlow: 15 * 60,
  villagerGap: 45,
  bankHigh: 1000,
  bankLow: 500,
  tradeGood: 1.2,
  tradeBad: 0.8,
};

function ageAt(player: SummaryPlayer, age: "feudalAge" | "castleAge" | "imperialAge", newAge: number) {
  const fromActions = player.actions?.[age]?.[0];
  if (typeof fromActions === "number") return fromActions;
  const landmark = player.analysis?.landmarks?.find((l) => l.newAge === newAge);
  return landmark?.gameTime ?? null;
}

function villagerTimes(player: SummaryPlayer): number[] {
  return player.buildOrder
    .filter((b) => b.type === "Unit" && /\/units\/(mounted_|gilded_)?villager$/.test(b.icon))
    .flatMap((b) => b.finished)
    .sort((a, b) => a - b);
}

export function computeFacts(player: SummaryPlayer): GameFacts {
  const feudalAt = ageAt(player, "feudalAge", 2);
  const castleAt = ageAt(player, "castleAge", 3);
  const imperialAt = ageAt(player, "imperialAge", 4);

  const vills = villagerTimes(player);
  const horizon = castleAt ?? 600;
  // Ignore starting villagers (t=0), look at production up to the horizon.
  const produced = vills.filter((t) => t > 0 && t <= horizon);
  let longestVillagerGap: GameFacts["longestVillagerGap"] = null;
  let prev = 0;
  for (const t of produced) {
    if (!longestVillagerGap || t - prev > longestVillagerGap.to - longestVillagerGap.from) {
      longestVillagerGap = { from: prev, to: t };
    }
    prev = t;
  }

  const bank = bankSummary(bankSamples(player, { feudalAt, castleAt, imperialAt }));

  return {
    feudalAt,
    castleAt,
    imperialAt,
    villagersBuilt: vills.filter((t) => t > 0).length,
    longestVillagerGap,
    averageBank: bank?.weighted ?? null,
    rawBank: bank?.average ?? null,
    peakBank: bank ? { at: bank.peak.at, amount: bank.peak.amount } : null,
    bank,
    kills: player._stats?.sqkill ?? player._stats?.ekills ?? 0,
    losses: player._stats?.sqlost ?? player._stats?.edeaths ?? 0,
    apm: Number(player.apm) || 0,
    inactivePeriods: player._stats?.inactperiod ?? 0,
    scores: player.scores,
  };
}

const mmss = (s: number) => tl(`${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`, `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`);

/**
 * Strengths and weaknesses of one game. Fights and villagers first: an early Feudal says little on
 * its own (Martin, 06/12), so it is only a landmark; a late Feudal or Castle stays a weakness.
 */
export function findings(f: GameFacts): Finding[] {
  const out: Finding[] = [];
  const T = THRESHOLDS;

  if (f.losses > 0 || f.kills > 0) {
    const ratio = f.losses === 0 ? Infinity : f.kills / f.losses;
    const detail = tl(`${f.kills} unités tuées pour ${f.losses} perdues.`, `${f.kills} units killed for ${f.losses} lost.`);
    if (ratio >= T.tradeGood) out.push({ kind: "strength", title: tl("Combats rentables", "Profitable fights"), detail });
    else if (ratio <= T.tradeBad) out.push({ kind: "weakness", title: tl("Combats perdus", "Lost fights"), detail });
    else out.push({ kind: "info", title: tl("Combats équilibrés", "Even fights"), detail });
  }

  if (f.longestVillagerGap) {
    const gap = f.longestVillagerGap.to - f.longestVillagerGap.from;
    if (gap > T.villagerGap)
      out.push({
        kind: "weakness",
        title: tl("Production de villageois interrompue", "Villager production stopped"),
        detail: tl(`Aucun villageois lancé entre ${mmss(f.longestVillagerGap.from)} et ${mmss(f.longestVillagerGap.to)} (${gap} s). Garde toujours un villageois en file jusqu'au Château.`, `No villager queued between ${mmss(f.longestVillagerGap.from)} and ${mmss(f.longestVillagerGap.to)} (${gap} s). Always keep a villager in the queue until Castle Age.`),
      });
    else
      out.push({
        kind: "strength",
        title: tl("Production de villageois continue", "Villager production kept going"),
        detail: tl(`Ta file de villageois ne s'est jamais arrêtée plus de ${gap} s avant le Château.`, `Your villager queue never stopped for more than ${gap} s before Castle Age.`),
      });
  }

  if (f.averageBank !== null && f.bank) {
    const b = f.bank;
    const phases = (["early", "castle", "imperial", "maxed"] as const)
      .filter((k) => b.byPhase[k] !== undefined)
      .map((k) => `${b.byPhase[k]} ${BANK_PHASE_LABEL[k]}`)
      .join(", ");
    if (f.averageBank > T.bankHigh)
      out.push({
        kind: "weakness",
        title: tl("Trop de ressources non dépensées", "Too many unspent resources"),
        detail: tl(`Surtout ${BANK_PHASE_LABEL[b.worstPhase]} : jusqu'à ${b.peak.amount} à ${mmss(b.peak.at)}. Réserve moyenne : ${phases}. Une réserve compte pleinement avant le Château, un peu moins au Château, très peu en Impérial et presque pas à la population maximale.`, `Mostly ${BANK_PHASE_LABEL[b.worstPhase]}: up to ${b.peak.amount} at ${mmss(b.peak.at)}. Average bank: ${phases}. A bank counts fully before Castle Age, a bit less in Castle Age, very little in Imperial Age and almost nothing at max population.`),
      });
    else if (f.averageBank < T.bankLow)
      out.push({
        kind: "strength",
        title: tl("Ressources bien dépensées", "Resources well spent"),
        detail: tl(`Réserve moyenne : ${phases}.`, `Average bank: ${phases}.`),
      });
  }

  if (f.feudalAt !== null) {
    if (f.feudalAt <= T.feudalFast) out.push({ kind: "info", title: tl("Passage en Féodal rapide", "Fast Feudal Age"), detail: tl(`Féodal à ${mmss(f.feudalAt)}.`, `Feudal Age at ${mmss(f.feudalAt)}.`) });
    else if (f.feudalAt > T.feudalSlow)
      out.push({
        kind: "weakness",
        title: tl("Passage en Féodal tardif", "Late Feudal Age"),
        detail: tl(`Féodal à ${mmss(f.feudalAt)}, au-delà de ${mmss(T.feudalSlow)}.`, `Feudal Age at ${mmss(f.feudalAt)}, past ${mmss(T.feudalSlow)}.`),
      });
  }
  if (f.castleAt !== null && f.castleAt > T.castleSlow)
    out.push({ kind: "weakness", title: tl("Passage en Château tardif", "Late Castle Age"), detail: tl(`Château à ${mmss(f.castleAt)}.`, `Castle Age at ${mmss(f.castleAt)}.`) });

  out.push({ kind: "info", title: tl("Rythme", "Pace"), detail: tl(`${f.apm} actions par minute.`, `${f.apm} actions per minute.`) });
  return out;
}

export function analyzeGame(summary: GameSummary, profileId: number) {
  const player = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!player) return null;
  const facts = computeFacts(player);
  return { player, facts, findings: findings(facts) };
}
