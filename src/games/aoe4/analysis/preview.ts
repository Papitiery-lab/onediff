import { setAnalysisLang } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import type { CostOf } from "./economy";
import { itemKey } from "./game";
import { scoreboard, scoreCurves, type ScoreCurves } from "./scoreboard";

/** One player in the unfolded history row: the few columns that tell the game (Martin, 06/12). */
export type PreviewRow = {
  profileId: number;
  name: string;
  civ: string;
  team: number;
  won: boolean;
  score: number;
  military: number;
  economy: number;
  /** Villagers produced. */
  workers: number;
  kills: number;
  deaths: number;
  apm: number;
};

export type GamePreview = { curves: ScoreCurves; rows: PreviewRow[]; /** Current solo and team ladder of each player, added by the API route. */ ladders?: Record<number, import("@/games/aoe4/ladder").PlayerLadder> };

/** Most villagers alive at the same time, from their birth and death times. */
export function peakVillagers(p: SummaryPlayer): number {
  const events: [number, number][] = [];
  for (const b of p.buildOrder) {
    if (b.type !== "Unit" || !/^(mounted_|gilded_)?villager$/.test(itemKey(b.icon))) continue;
    for (const t of b.finished) events.push([Math.max(0, t), 1]);
    for (const t of b.destroyed) events.push([t, -1]);
  }
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let alive = 0;
  let peak = 0;
  for (const [, d] of events) {
    alive += d;
    peak = Math.max(peak, alive);
  }
  return peak;
}

export function previewOf(summary: GameSummary, costOf?: CostOf): GamePreview {
  setAnalysisLang("fr"); // stored and keyed texts stay French; the pages translate them
  const board = new Map(scoreboard(summary, costOf).map((r) => [r.profileId, r]));
  const full = scoreCurves(summary, costOf);
  return {
    // Total score, military score and army value: what the row's chart offers.
    curves: {
      timestamps: full.timestamps,
      players: full.players.map((p) => ({ ...p, economy: [], technology: [], society: [] })),
    },
    rows: summary.players.map((p) => {
      const r = board.get(Number(p.profileId))!;
      return {
        profileId: r.profileId,
        name: r.name,
        civ: r.civ,
        team: r.team,
        won: r.won,
        score: r.scores.total,
        military: r.scores.military,
        economy: r.scores.economy,
        workers: r.villagers,
        kills: r.kills,
        deaths: r.losses,
        apm: r.apm,
      };
    }),
  };
}
