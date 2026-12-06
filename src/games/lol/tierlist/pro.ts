import type { Role, Tier } from "./stats";

// Pro tier list: games of the last weeks on Leaguepedia (CC BY-SA).
// In pro play, a champion that is banned all the time is strong even if it is
// rarely picked, so presence (picks + bans) weighs most; win rate adjusts.

export const PRO_ROLES: Record<string, Role> = { Top: "TOP", Jungle: "JUNGLE", Mid: "MIDDLE", Bot: "BOTTOM", Support: "UTILITY" };

export type ProPick = { champion: string; role: Role; games: number; wins: number };

export type ProRow = {
  champion: string;
  role: Role;
  tier: Tier;
  /** Picks in this role. */
  games: number;
  winRate: number;
  pickRate: number;
  /** Share of games where the champion was banned (any role). */
  banRate: number;
  /** Share of games where the champion was picked (any role) or banned. */
  presence: number;
  score: number;
};

/** "K'Sante" → "ksante": matches Leaguepedia names to Data Dragon names. */
export const champKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

const PRIOR = 10;

function tierOf(score: number): Tier {
  if (score >= 0.45) return "S+";
  if (score >= 0.28) return "S";
  if (score >= 0.15) return "A";
  if (score >= 0.07) return "B";
  if (score >= 0.03) return "C";
  return "D";
}

/**
 * Bans count for the role the champion is played in most. Score = presence,
 * plus half the gap between its (smoothed) win rate and 50 %.
 */
export function proTierList(
  picks: ProPick[],
  bans: Map<string, number>,
  games: number,
  /** Usual role of champions banned but never picked in the period (from older games). */
  roleHint: Map<string, Role> = new Map(),
  names: Map<string, string> = new Map(),
  /** Games whose draft (bans) is known: some games only have the scoreboard. */
  draftGames = games,
): ProRow[] {
  if (games === 0) return [];
  const banShare = (k: string) => (draftGames > 0 ? (bans.get(k) ?? 0) / draftGames : 0);
  const picked = new Map<string, number>();
  for (const p of picks) picked.set(champKey(p.champion), (picked.get(champKey(p.champion)) ?? 0) + p.games);
  const mainRole = new Map<string, ProPick>();
  for (const p of picks) {
    const k = champKey(p.champion);
    const cur = mainRole.get(k);
    if (!cur || p.games > cur.games) mainRole.set(k, p);
  }
  const rows: ProRow[] = [];
  for (const p of picks) {
    const k = champKey(p.champion);
    const isMain = mainRole.get(k) === p;
    // Off-role picks (a few games) stay out: they say little about the role.
    if (!isMain && p.games < 3) continue;
    // Bans belong to the main role; in another role only its picks there count.
    const banRate = isMain ? banShare(k) : 0;
    const presence = isMain ? Math.min(1, (picked.get(k) ?? 0) / games + banRate) : p.games / games;
    const smoothed = (p.wins + PRIOR * 0.5) / (p.games + PRIOR);
    const score = presence + (smoothed - 0.5) / 2;
    rows.push({
      champion: p.champion,
      role: p.role,
      games: p.games,
      winRate: p.wins / p.games,
      pickRate: p.games / games,
      banRate,
      presence,
      score,
      tier: tierOf(score),
    });
  }
  // Banned in every draft, so never picked: still a top champion.
  for (const k of bans.keys()) {
    const role = roleHint.get(k);
    if (picked.has(k) || !role) continue;
    const presence = Math.min(1, banShare(k));
    rows.push({ champion: names.get(k) ?? k, role, games: 0, winRate: 0, pickRate: 0, banRate: presence, presence, score: presence, tier: tierOf(presence) });
  }
  return rows.sort((a, b) => b.score - a.score);
}
