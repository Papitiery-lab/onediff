import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";
import { detectOpening, type OpeningKey } from "./insights";
import type { Phase } from "./compositions";
import type { Role } from "@/games/aoe4/tools/teams";

/**
 * Did the team play the plan 1DIFF would have given before the game (the same one as on the
 * live game page and in the composition tool)? For each player of the viewer's team: the
 * recommended opening against the one played, then each age's army against the enemy's.
 * Pure: the recommended roles come from teamPlan(), the armies from compositionsByPhase().
 */

/** Openings that count as playing each plan. */
const PLAYS: Record<Role, OpeningKey[]> = {
  rush: ["dark_rush"],
  pressure: ["feudal_rush", "towers", "standard", "dark_rush"],
  fastCastle: ["fast_castle", "semi_fast_castle"],
  boom: ["boom"],
};

export type ArmyCheck = { age: 2 | 3 | 4; made: string[]; good: boolean | null; better: string[] };
export type PlayerCheck = {
  profileId: number;
  name: string;
  civ: string;
  recommended: Role;
  played: OpeningKey;
  followed: boolean;
  armies: ArmyCheck[];
};
export type PlanCheck = { won: boolean; players: PlayerCheck[]; followed: number; armiesGood: number; armiesRated: number };

/** Army score from compositions (same resources against the enemy army): from 0.9 the pick holds its own. */
const goodArmy = (score: number | null) => (score === null ? null : score >= 0.9);

export function planCheck(summary: GameSummary, viewer: number, roles: Role[], phases: Phase[]): PlanCheck | null {
  const me = summary.players.find((p) => Number(p.profileId) === viewer);
  if (!me) return null;
  const mine = summary.players.filter((p) => Number(p.team) === Number(me.team));
  if (roles.length !== mine.length) return null;
  const players = mine.map((p, i): PlayerCheck => {
    const opening = detectOpening(p, computeFacts(p));
    const armies = phases.flatMap((ph): ArmyCheck[] => {
      const side = ph.sides.find((s) => s.players.some((x) => x.name === p.name));
      const c = side?.players.find((x) => x.name === p.name);
      if (!c || !c.produced.length) return [];
      const madeKeys = new Set(c.produced.map((u) => u.key));
      return [
        {
          age: ph.age,
          made: c.produced.slice(0, 3).map((u) => u.label),
          good: goodArmy(c.score),
          better: c.best.filter((b) => !madeKeys.has(b.key)).slice(0, 2).map((b) => b.label),
        },
      ];
    });
    return {
      profileId: Number(p.profileId),
      name: p.name,
      civ: p.civilization,
      recommended: roles[i],
      played: opening.key,
      followed: PLAYS[roles[i]].includes(opening.key),
      armies,
    };
  });
  // The viewer first.
  players.sort((a, b) => Number(b.profileId === viewer) - Number(a.profileId === viewer));
  const rated = players.flatMap((p) => p.armies).filter((a) => a.good !== null);
  return {
    won: me.result === "win",
    players,
    followed: players.filter((p) => p.followed).length,
    armiesGood: rated.filter((a) => a.good).length,
    armiesRated: rated.length,
  };
}
