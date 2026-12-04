import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";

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
  /** Average unspent resources after 5 min, sampled every 20 s. */
  averageBank: number | null;
  peakBank: { at: number; amount: number } | null;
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
    .filter((b) => b.type === "Unit" && /\/units\/(mounted_)?villager$/.test(b.icon))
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

  const r = player.resources;
  const banks: { at: number; amount: number }[] = r.timestamps.map((at, i) => ({
    at,
    amount: (r.food[i] ?? 0) + (r.wood[i] ?? 0) + (r.gold[i] ?? 0) + (r.stone[i] ?? 0) + (r.oliveoil?.[i] ?? 0),
  }));
  const late = banks.filter((b) => b.at >= 300);
  const averageBank = late.length ? Math.round(late.reduce((s, b) => s + b.amount, 0) / late.length) : null;
  const peakBank = late.length ? late.reduce((a, b) => (b.amount > a.amount ? b : a)) : null;

  return {
    feudalAt,
    castleAt,
    imperialAt,
    villagersBuilt: vills.filter((t) => t > 0).length,
    longestVillagerGap,
    averageBank,
    peakBank,
    kills: player._stats?.sqkill ?? player._stats?.ekills ?? 0,
    losses: player._stats?.sqlost ?? player._stats?.edeaths ?? 0,
    apm: Number(player.apm) || 0,
    inactivePeriods: player._stats?.inactperiod ?? 0,
    scores: player.scores,
  };
}

const mmss = (s: number) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`;

export function findings(f: GameFacts): Finding[] {
  const out: Finding[] = [];
  const T = THRESHOLDS;

  if (f.feudalAt !== null) {
    if (f.feudalAt <= T.feudalFast)
      out.push({ kind: "strength", title: "Passage en Féodal rapide", detail: `Féodal à ${mmss(f.feudalAt)}.` });
    else if (f.feudalAt > T.feudalSlow)
      out.push({
        kind: "weakness",
        title: "Passage en Féodal tardif",
        detail: `Féodal à ${mmss(f.feudalAt)}, au-delà de ${mmss(T.feudalSlow)}.`,
      });
  }
  if (f.castleAt !== null && f.castleAt > T.castleSlow)
    out.push({ kind: "weakness", title: "Passage en Château tardif", detail: `Château à ${mmss(f.castleAt)}.` });

  if (f.longestVillagerGap) {
    const gap = f.longestVillagerGap.to - f.longestVillagerGap.from;
    if (gap > T.villagerGap)
      out.push({
        kind: "weakness",
        title: "Production de villageois interrompue",
        detail: `Aucun villageois entre ${mmss(f.longestVillagerGap.from)} et ${mmss(f.longestVillagerGap.to)} (${gap} s).`,
      });
    else
      out.push({
        kind: "strength",
        title: "Production de villageois continue",
        detail: `Jamais plus de ${gap} s sans villageois avant le Château.`,
      });
  }

  if (f.averageBank !== null) {
    if (f.averageBank > T.bankHigh)
      out.push({
        kind: "weakness",
        title: "Trop de ressources non dépensées",
        detail: `En moyenne ${f.averageBank} ressources en réserve après 5 min${f.peakBank ? `, jusqu'à ${f.peakBank.amount} à ${mmss(f.peakBank.at)}` : ""}.`,
      });
    else if (f.averageBank < T.bankLow)
      out.push({
        kind: "strength",
        title: "Ressources bien dépensées",
        detail: `En moyenne ${f.averageBank} ressources en réserve après 5 min.`,
      });
  }

  if (f.losses > 0 || f.kills > 0) {
    const ratio = f.losses === 0 ? Infinity : f.kills / f.losses;
    const detail = `${f.kills} unités tuées pour ${f.losses} perdues.`;
    if (ratio >= T.tradeGood) out.push({ kind: "strength", title: "Combats rentables", detail });
    else if (ratio <= T.tradeBad) out.push({ kind: "weakness", title: "Combats perdus", detail });
    else out.push({ kind: "info", title: "Combats équilibrés", detail });
  }

  out.push({ kind: "info", title: "Rythme", detail: `${f.apm} actions par minute.` });
  return out;
}

export function analyzeGame(summary: GameSummary, profileId: number) {
  const player = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!player) return null;
  const facts = computeFacts(player);
  return { player, facts, findings: findings(facts) };
}
