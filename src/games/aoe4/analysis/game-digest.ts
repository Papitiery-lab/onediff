import { setAnalysisLang } from "@/i18n/analysis-lang";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { label } from "@/games/aoe4/data/names";
import { computeFacts } from "./aoe4";
import { unitLines } from "./game";
import { detectOpening, playerTitles, type Opening, type Title } from "./insights";
import { oneDiffRating, type Axis } from "./rating";
import { compositionsByPhase } from "./compositions";
import type { DataUnit } from "@/games/aoe4/data/counters";
import type { CostOf } from "./economy";

/**
 * What the games list and the statistics tab show of one game for one player,
 * read from the aoe4world summary only.
 */
export type GameDigest = {
  /** Detected opening, only when its confidence is at least MIN_CONFIDENCE. */
  opening: Opening | null;
  titles: Title[];
  /** The three most produced army units (villagers left out). */
  topUnits: { key: string; label: string; count: number; pbgid?: number }[];
  /** Rank by total score inside the player's team (1 = best), with the team size. */
  teamPlace: { place: number; size: number } | null;
  feudalAt: number | null;
  castleAt: number | null;
  imperialAt: number | null;
  /** 1DIFF rating out of 100, the same as on the game page when `units` are given (the counters axis needs them). */
  rating: number | null;
  /** The rating's axes, to explain it on hover (see ratingWhy). */
  ratingAxes: Axis[] | null;
  /** Openings detected for the opposing players (confidence at least MIN_CONFIDENCE), one per kind. */
  enemyOpenings: { key: string; label: string }[];
};

export const MIN_CONFIDENCE = 50;
const ECO = /^(mounted_|gilded_)?villager$|^scout$|fishing_boat|trade_ship|^trader$|transport|^monk|^prelate|^imam|^shaman|^scholar/;

/**
 * `costOf` is the same cost table the game page gives its scoreboard: the MVP weighs kills by their cost, so without it
 * a close game names another MVP than the analysis does (Martin, 01/01).
 */
export function digestGame(summary: GameSummary, profileId: number, units?: DataUnit[] | null, costOf?: CostOf): GameDigest | null {
  setAnalysisLang("fr"); // stored and keyed texts stay French; the pages translate them
  const p = summary.players.find((x) => Number(x.profileId) === profileId);
  if (!p) return null;
  const f = computeFacts(p);
  const opening = detectOpening(p, f);
  const team = summary.players.filter((x) => String(x.team) === String(p.team));
  const place = [...team].sort((a, b) => b.scores.total - a.scores.total).findIndex((x) => x === p) + 1;
  return {
    opening: opening.confidence >= MIN_CONFIDENCE ? opening : null,
    titles: playerTitles(summary, costOf).get(profileId) ?? [],
    topUnits: unitLines(p)
      .filter((u) => !ECO.test(u.key) && u.produced > 0)
      .sort((a, b) => b.produced - a.produced)
      .slice(0, 3)
      .map((u) => ({ key: u.key, label: label(u.key, "fr", { civ: p.civilization, type: "Unit" }), count: u.produced, pbgid: u.pbgid })),
    teamPlace: team.length > 1 ? { place, size: team.length } : null,
    feudalAt: f.feudalAt,
    castleAt: f.castleAt,
    imperialAt: f.imperialAt,
    ...(() => {
      const r = oneDiffRating(summary, profileId, units ? compositionsByPhase(summary, units, profileId) : []);
      return r && !r.short ? { rating: r.score, ratingAxes: r.axes } : { rating: null, ratingAxes: null };
    })(),
    enemyOpenings: [
      ...new Map(
        summary.players
          .filter((x) => String(x.team) !== String(p.team))
          .map((x) => detectOpening(x))
          .filter((o) => o.confidence >= MIN_CONFIDENCE)
          .map((o) => [o.key, { key: o.key, label: o.label }] as const),
      ).values(),
    ],
  };
}
