import { tl } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { bankSamples, bankSummary, type BankSummary } from "./bank";
import type { AgeupKind } from "./age-benchmark";
import type { Bracket, MarkKey } from "./rank-marks";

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
  /**
   * The game's marks against the winners of the same mode and rank (rank-marks.ts), filled by the
   * progress page from the game list (it knows the rating); absent elsewhere.
   */
  rank?: { kind: AgeupKind; bracket: Bracket; marks: Partial<Record<MarkKey, number>> };
  /** What the progress page adds from the whole summary: 1DIFF rating, MVP impact, enemy villagers killed or kept from coming out. */
  extra?: {
    rating: number | null;
    impact: number | null;
    impactShare: number | null;
    pressure: number | null;
    /** Goals the player can pick (Martin, 14/12): set by the progress page, absent on older reads. */
    teamGame?: boolean;
    mvp?: boolean;
    aggressor?: boolean;
    /** Town-center idle time before 10:00, in % of the window. */
    idle?: number | null;
    /** Own villagers lost before 10:00, and over the whole game. */
    vLost10?: number | null;
    vLost?: number | null;
    /** Share of the gathered resources that was spent, in %. */
    spent?: number | null;
  };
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
 * Landmarks of one game: neutral figures, no verdict (Martin, 09/12: one rule per point, no old
 * thresholds, never two verdicts on the same analysis). Every strength and weakness now comes from the
 * calibrated Top 3 (priorities.ts), for the viewer and for every other player of the game.
 */
export function findings(f: GameFacts): Finding[] {
  const out: Finding[] = [];
  if (f.losses > 0 || f.kills > 0)
    out.push({ kind: "info", title: tl("Combats", "Fights"), detail: tl(`${f.kills} unités tuées pour ${f.losses} perdues.`, `${f.kills} units killed for ${f.losses} lost.`) });
  if (f.feudalAt !== null) out.push({ kind: "info", title: tl("Féodal", "Feudal Age"), detail: tl(`Féodal à ${mmss(f.feudalAt)}.`, `Feudal Age at ${mmss(f.feudalAt)}.`) });
  if (f.castleAt !== null) out.push({ kind: "info", title: tl("Château", "Castle Age"), detail: tl(`Château à ${mmss(f.castleAt)}.`, `Castle Age at ${mmss(f.castleAt)}.`) });
  out.push({ kind: "info", title: tl("Rythme", "Pace"), detail: tl(`${f.apm} actions par minute.`, `${f.apm} actions per minute.`) });
  return out;
}

export function analyzeGame(summary: GameSummary, profileId: number) {
  const player = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!player) return null;
  const facts = computeFacts(player);
  return { player, facts, findings: findings(facts) };
}
