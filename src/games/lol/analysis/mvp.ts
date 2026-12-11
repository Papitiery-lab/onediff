import type { RawParticipant } from "../riot/match";

// MVP and ACE of a League of Legends game: how much a player CHANGED the game, in impact points.
// It is deliberately not the 1DIFF score (the score says how well you played your role; the MVP says who decided the game):
// the best score is not always the MVP, like on AoE IV. A support who sets up every fight can be MVP with few kills.

export type Impact = { points: number };

/** Impact points of a player; `mates` are the players of the same side (itself included). */
export function impactPoints(p: RawParticipant, mates: RawParticipant[]): number {
  const teamDamage = mates.reduce((s, m) => s + (m.totalDamageDealtToChampions ?? 0), 0);
  const share = teamDamage > 0 ? (p.totalDamageDealtToChampions ?? 0) / teamDamage : 0;
  const multi = (p.pentaKills ?? 0) * 8 + (p.quadraKills ?? 0) * 4 + (p.tripleKills ?? 0) * 2 + (p.doubleKills ?? 0);
  return (
    p.kills * 3 +
    p.assists * 1.5 -
    p.deaths * 2 +
    multi +
    (p.firstBloodKill ? 2 : 0) +
    (p.turretTakedowns ?? 0) * 2 +
    (p.dragonKills ?? 0) * 2 +
    (p.baronKills ?? 0) * 5 +
    share * 20 +
    (p.totalHealsOnTeammates ?? 0) / 1500 +
    Math.min(p.timeCCingOthers ?? 0, 60) / 10 +
    (p.wardsKilled ?? 0) * 0.3
  );
}

/** MVP: most impact on the winning side. ACE: most impact on the losing side (carried a lost game). */
export function mvpAndAceByImpact(players: RawParticipant[]): { mvp?: string; ace?: string } {
  const best = (win: boolean) => {
    const side = players.filter((p) => p.win === win);
    return side.map((p) => ({ puuid: p.puuid, pts: impactPoints(p, side) })).sort((a, b) => b.pts - a.pts)[0]?.puuid;
  };
  return { mvp: best(true), ace: best(false) };
}
