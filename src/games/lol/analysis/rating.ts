import type { RawMatch, RawParticipant } from "../riot/match";

// The 1DIFF score of a League of Legends game, 0 to 100, for one player.
// It compares the player to what a good game looks like for their role (not to the other nine players), so a support is
// not judged on farm. Axes: Fights (kills and assists, few deaths), Farm, Impact (damage and objectives), Vision.
// Modes without lanes (ARAM, Arena) leave out Farm and Vision. Same idea as the AoE IV score, same 0-100 scale.

export type Axis = "fights" | "farm" | "impact" | "vision";
export type Rating = { score: number; axes: Partial<Record<Axis, number>> };

type Role = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
/** A solid game for each role: CS per minute, vision score per minute, share of the team's damage. */
const TARGET: Record<Role, { cs: number; vision: number; damage: number }> = {
  TOP: { cs: 7, vision: 0.8, damage: 0.22 },
  JUNGLE: { cs: 5.5, vision: 1.1, damage: 0.18 },
  MIDDLE: { cs: 7.5, vision: 0.9, damage: 0.26 },
  BOTTOM: { cs: 8, vision: 0.9, damage: 0.3 },
  UTILITY: { cs: 1.2, vision: 2.4, damage: 0.1 },
};
const WEIGHTS: Record<Role, Record<Axis, number>> = {
  TOP: { fights: 0.35, farm: 0.25, impact: 0.3, vision: 0.1 },
  JUNGLE: { fights: 0.3, farm: 0.15, impact: 0.35, vision: 0.2 },
  MIDDLE: { fights: 0.35, farm: 0.25, impact: 0.3, vision: 0.1 },
  BOTTOM: { fights: 0.3, farm: 0.3, impact: 0.35, vision: 0.05 },
  UTILITY: { fights: 0.3, farm: 0, impact: 0.2, vision: 0.5 },
};

const clamp = (x: number) => Math.max(0, Math.min(100, x));
/** 0 → 0, `target` → 70, twice the target → 100. */
const vs = (value: number, target: number) => clamp(target > 0 ? (value / target) * 70 : 0);

export const isRole = (r: string | undefined): r is Role => !!r && r in TARGET;
const cs = (p: RawParticipant) => p.totalMinionsKilled + p.neutralMinionsKilled;

/** Rating of one player; `mates` are the five (or the duo) players of the same side, the player included. */
export function rate(p: RawParticipant, mates: RawParticipant[], minutes: number, lanes: boolean): Rating {
  const min = Math.max(minutes, 1);
  const role: Role = lanes && isRole(p.teamPosition) ? p.teamPosition : "MIDDLE";
  const target = TARGET[role];
  const teamKills = mates.reduce((s, x) => s + x.kills, 0);
  const teamDamage = mates.reduce((s, x) => s + x.totalDamageDealtToChampions, 0);
  const kp = teamKills ? (p.kills + p.assists) / teamKills : 0;
  // Deaths cost more than kills pay: a feeding player cannot hide behind a high KDA.
  const deathsPerMin = p.deaths / min;
  const fights = clamp(kp * 80 + Math.min(p.kills, 12) * 2 - deathsPerMin * 140 + 20);
  const share = teamDamage ? p.totalDamageDealtToChampions / teamDamage : 0;
  const objectives = (p.damageDealtToObjectives ?? 0) / min;
  const impact = clamp(vs(share, target.damage) * 0.75 + Math.min(objectives / 600, 1) * 25 + (p.win ? 5 : 0));
  const axes: Partial<Record<Axis, number>> = { fights: Math.round(fights), impact: Math.round(impact) };
  let weights: Record<Axis, number> = { fights: 0.5, farm: 0, impact: 0.5, vision: 0 };
  if (lanes) {
    axes.farm = Math.round(vs(cs(p) / min, target.cs));
    axes.vision = Math.round(vs(p.visionScore / min, target.vision));
    weights = WEIGHTS[role];
  }
  let total = 0;
  let sum = 0;
  for (const a of Object.keys(axes) as Axis[]) {
    total += (axes[a] ?? 0) * weights[a];
    sum += weights[a];
  }
  return { score: Math.round(sum ? total / sum : 0), axes };
}

export type RatedPlayer = { p: RawParticipant; rating: Rating };

/** Ratings of the ten players of a game, best first inside each side. */
export function rateGame(m: RawMatch): RatedPlayer[] {
  const minutes = m.info.gameDuration / 60;
  const lanes = [420, 440, 400, 430, 490, 700, 480].includes(m.info.queueId) || m.info.participants.some((p) => !!p.teamPosition);
  const arena = m.info.queueId === 1700;
  return m.info.participants.map((p) => {
    const mates = m.info.participants.filter((x) => (arena ? x.subteamPlacement === p.subteamPlacement && x.playerSubteamId === p.playerSubteamId : x.teamId === p.teamId));
    return { p, rating: rate(p, mates, minutes, lanes && !arena && m.info.queueId !== 450) };
  });
}

/** MVP: the best rating of the winning side; ACE: the best of the losing side (the one who carried a lost game). */
export function mvpAndAce(rated: RatedPlayer[]): { mvp?: string; ace?: string } {
  const best = (win: boolean) => rated.filter((r) => r.p.win === win).sort((a, b) => b.rating.score - a.rating.score)[0]?.p.puuid;
  return { mvp: best(true), ace: best(false) };
}
