// A reference game from a top player on the same civilization, preferably in the same matchup,
// and the viewer's game set against it on a few simple marks.
// The candidates come from the top of the ranked 1v1 ladder (tools/top-games.ts, already cached):
// one more request at most, for the chosen game's summary, on demand and cached.

import type { GamePlayer, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import type { TopGame } from "@/games/aoe4/tools/top-games";
import { computeFacts } from "./aoe4";
import { militaryLives } from "./army";
import { townCenterSummary, villagerTimes } from "./villagers";

export type ProCandidate = { gameId: number; pro: GamePlayer; opponent: GamePlayer | null; sameMatchup: boolean };

/** Games under 8 minutes say little about a build. */
const MIN_DURATION = 8 * 60;

/**
 * The best game to learn from: a top player on the same civilization, against one of the
 * opposing civilizations when possible, a win first, then the highest rating.
 */
export function pickProGame(games: TopGame[], topIds: Set<number>, civ: string, opponentCivs: string[], exclude: number[] = []): ProCandidate | null {
  const out: (ProCandidate & { score: number })[] = [];
  const seen = new Set<number>();
  for (const g of games) {
    if (seen.has(g.game_id) || (g.duration ?? 0) < MIN_DURATION) continue;
    seen.add(g.game_id);
    const players = g.teams.flat().map((t) => t.player);
    if (players.length !== 2) continue;
    for (const p of players) {
      if (!topIds.has(p.profile_id) || p.civilization !== civ || exclude.includes(p.profile_id) || !p.result) continue;
      const opponent = players.find((o) => o !== p) ?? null;
      const sameMatchup = Boolean(opponent && opponentCivs.includes(opponent.civilization));
      const score = (sameMatchup ? 10_000 : 0) + (p.result === "win" ? 5_000 : 0) + (p.rating ?? p.mmr ?? 0);
      out.push({ gameId: g.game_id, pro: p, opponent, sameMatchup, score });
    }
  }
  out.sort((a, b) => b.score - a.score);
  const best = out[0];
  return best ? { gameId: best.gameId, pro: best.pro, opponent: best.opponent, sameMatchup: best.sameMatchup } : null;
}

export type MarkKey = "villagers5" | "villagers8" | "villagers10" | "feudal" | "firstArmy" | "secondTc" | "castle";
/** One mark: the viewer's value and the pro's. higherIsBetter tells how to read the gap. */
export type Mark = { key: MarkKey; mine: number | null; pro: number | null; as: "time" | "int"; higherIsBetter: boolean };

const villagersBy = (p: SummaryPlayer, t: number) => villagerTimes(p).filter((x) => x <= t).length;

/** The viewer's game and the pro's on the same marks. Marks neither player reached are left out. */
export function compareToPro(mine: SummaryPlayer, pro: SummaryPlayer, myDuration: number, proDuration: number): Mark[] {
  const a = computeFacts(mine);
  const b = computeFacts(pro);
  const firstArmy = (p: SummaryPlayer) => {
    const born = militaryLives(p).map((l) => l.born).filter((t) => t > 0);
    return born.length ? Math.min(...born) : null;
  };
  const upTo = (t: number, d: number, v: number) => (d >= t ? v : null);
  const marks: Mark[] = [
    { key: "villagers5", mine: upTo(300, myDuration, villagersBy(mine, 300)), pro: upTo(300, proDuration, villagersBy(pro, 300)), as: "int", higherIsBetter: true },
    { key: "villagers8", mine: upTo(480, myDuration, villagersBy(mine, 480)), pro: upTo(480, proDuration, villagersBy(pro, 480)), as: "int", higherIsBetter: true },
    { key: "villagers10", mine: upTo(600, myDuration, villagersBy(mine, 600)), pro: upTo(600, proDuration, villagersBy(pro, 600)), as: "int", higherIsBetter: true },
    { key: "feudal", mine: a.feudalAt, pro: b.feudalAt, as: "time", higherIsBetter: false },
    { key: "firstArmy", mine: firstArmy(mine), pro: firstArmy(pro), as: "time", higherIsBetter: false },
    { key: "secondTc", mine: townCenterSummary(mine).secondAt, pro: townCenterSummary(pro).secondAt, as: "time", higherIsBetter: false },
    { key: "castle", mine: a.castleAt, pro: b.castleAt, as: "time", higherIsBetter: false },
  ];
  return marks.filter((m) => m.mine !== null || m.pro !== null);
}

/**
 * The mark where the viewer is furthest behind the pro, relative to the pro's value, to name one
 * thing to work on. Timings are compared only when both reached them. Null when nothing stands out.
 */
export function biggestGap(marks: Mark[]): Mark | null {
  let best: { m: Mark; gap: number } | null = null;
  for (const m of marks) {
    if (m.mine === null || m.pro === null || m.pro === 0) continue;
    const gap = m.higherIsBetter ? (m.pro - m.mine) / m.pro : (m.mine - m.pro) / m.pro;
    const enough = m.as === "int" ? m.pro - m.mine >= 3 : m.mine - m.pro >= 30;
    if (gap > 0.1 && enough && gap > (best?.gap ?? 0)) best = { m, gap };
  }
  return best?.m ?? null;
}
