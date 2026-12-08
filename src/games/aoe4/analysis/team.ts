import { tl } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { aliveAt, militaryLives } from "./army";
import { playerDefenses } from "./defense";
import { itemKey } from "./game";
import { isVillagerKey } from "./unit-kinds";
import { townCenterSummary, villagerWork } from "./villagers";

/**
 * The team around the viewer in 2v2 to 4v4 (08/12, 1 392 team games of the large-scale audit).
 *
 * What the data says about teams, and what this module keeps from it:
 * - The split of roles hardly decides a game: a team with nobody on early pressure still wins 45 %,
 *   a team with a boomer 54 %. Roles are shown as context, never as a fault.
 * - The weak link does: a team whose most hurt player lost 15 villagers or more by 20:00 wins 16 % of
 *   the time, and the team whose weakest economy at 15:00 is below the other side's weakest wins 30 %.
 *   So the one team rule is "cover the ally under raids", for the teammate who had the army to do it.
 */

export type TeamRole = "pressure" | "eco" | "defense" | "balanced";

export type TeamMember = {
  profileId: number;
  name: string;
  civilization: string;
  role: TeamRole;
  /** Military units trained by 10:00. */
  army10: number;
  /** Villager production by 15:00, in standard villagers (villagers.ts). */
  villagers15: number;
  villagersLost20: number;
  me: boolean;
};

/** Army units trained by 10:00 for the pressure role: the top quarter of team-game players (audit). */
export const PRESSURE_ARMY = 15;
/** At most this many army units by 10:00 for the economy role. */
const ECO_ARMY = 4;
/** Towers and keeps before 15:00 for the defense role. */
const DEFENSE_GUARDS = 3;
/** Villagers an ally must lose before 20:00 for the cover rule. */
export const ALLY_RAIDED = 10;
/** Army alive when the ally was raided, for the viewer to be the one who could cover. */
export const COVER_ARMY = 10;

const villagerDeaths = (p: SummaryPlayer) =>
  p.buildOrder
    .filter((b) => b.type === "Unit" && isVillagerKey(itemKey(b.icon)))
    .flatMap((b) => b.destroyed)
    .filter((t) => t > 0)
    .sort((a, b) => a - b);

export function teamRole(p: SummaryPlayer): TeamRole {
  const army10 = militaryLives(p).filter((l) => l.born > 0 && l.born <= 600).length;
  if (army10 >= PRESSURE_ARMY) return "pressure";
  const d = playerDefenses(p);
  const guards = [...d.built.tower, ...d.built.keep].filter((t) => t < 900).length;
  if (guards >= DEFENSE_GUARDS) return "defense";
  const second = townCenterSummary(p, 660).max >= 2;
  if (army10 <= ECO_ARMY || second) return "eco";
  return "balanced";
}

export const ROLE_LABEL = (r: TeamRole) =>
  r === "pressure" ? tl("pression", "pressure") : r === "eco" ? tl("économie", "economy") : r === "defense" ? tl("défense", "defense") : tl("polyvalent", "all-round");

const member = (p: SummaryPlayer, me: SummaryPlayer, duration: number): TeamMember => ({
  profileId: Number(p.profileId),
  name: p.name,
  civilization: p.civilization,
  role: teamRole(p),
  army10: militaryLives(p).filter((l) => l.born > 0 && l.born <= 600).length,
  villagers15: Math.round(villagerWork(p, Math.min(900, duration))),
  villagersLost20: villagerDeaths(p).filter((t) => t <= 1200).length,
  me: p === me,
});

export type AllyCover = {
  ally: TeamMember;
  lost: number;
  from: number;
  to: number;
  /** The viewer's army alive when the ally lost the middle one of those villagers. */
  myArmy: number;
};

export type TeamContext = {
  members: TeamMember[];
  mine: TeamMember;
  /** Average villagers lost by the other side by 20:00. */
  foeLost20: number;
  /** An ally raided hard while the viewer had the biggest idle army of the team, if any. */
  cover: AllyCover | null;
};

/** Null in 1v1 and free-for-all. */
export function teamContext(summary: GameSummary, me: SummaryPlayer): TeamContext | null {
  // The viewer may be passed as a copy of their summary entry: match by profile, and use the copy.
  const same = (p: SummaryPlayer) => Number(p.profileId) === Number(me.profileId);
  const team = summary.players.filter((p) => Number(p.team) === Number(me.team)).map((p) => (same(p) ? me : p));
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  if (!team.includes(me)) team.push(me);
  if (team.length < 2 || !foes.length) return null;
  const members = team.map((p) => member(p, me, summary.duration));
  const mine = members.find((m) => m.me)!;
  const foeLost20 = foes.reduce((n, p) => n + villagerDeaths(p).filter((t) => t <= 1200).length, 0) / foes.length;

  let cover: AllyCover | null = null;
  for (const p of team) {
    if (p === me) continue;
    const deaths = villagerDeaths(p).filter((t) => t <= 1200);
    if (deaths.length < ALLY_RAIDED || deaths.length < 1.5 * foeLost20 || deaths.length < 2 * Math.max(1, mine.villagersLost20)) continue;
    const mid = deaths[Math.floor(deaths.length / 2)];
    // The one who could cover: the teammate (raided ally left out) with the biggest army alive at that moment.
    const armies = team.filter((q) => q !== p).map((q) => ({ q, n: aliveAt(militaryLives(q), mid) }));
    const best = armies.reduce((a, b) => (b.n > a.n ? b : a));
    const myArmy = armies.find((a) => a.q === me)!.n;
    if (best.q !== me || myArmy < COVER_ARMY) continue;
    if (!cover || deaths.length > cover.lost)
      cover = { ally: members.find((m) => m.profileId === Number(p.profileId))!, lost: deaths.length, from: deaths[0], to: deaths[deaths.length - 1], myArmy };
  }
  return { members, mine, foeLost20, cover };
}
