// Tier list built by 1DIFF from ranked games (match-v5), no third-party stats.
// Collecting adds counts per patch; this file only does the arithmetic.

export const ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"] as const;
export type Role = (typeof ROLES)[number];
export const isRole = (v: unknown): v is Role => typeof v === "string" && (ROLES as readonly string[]).includes(v);

/** Rank brackets, lowest first. A game is filed under the rank of the player it was found through. */
export const RANKS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER"] as const;
export type Rank = (typeof RANKS)[number];
export const isRank = (v: unknown): v is Rank => typeof v === "string" && (RANKS as readonly string[]).includes(v);
/** Brackets offered on the page ("Gold+" = Gold and above). */
export const BRACKETS: Rank[] = ["BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER", "CHALLENGER"];
export const ranksFrom = (min: Rank): Rank[] => RANKS.slice(RANKS.indexOf(min));

/** The part of a match-v5 game the tier list reads. */
export type TierMatch = {
  /** Rank of the sampled player (defaults to EMERALD for games collected before brackets existed). */
  tier?: string;
  metadata: { matchId: string };
  info: {
    queueId: number;
    gameVersion: string;
    gameDuration: number;
    participants: { championId: number; teamPosition?: string; win: boolean }[];
    teams?: { bans?: { championId: number }[] }[];
  };
};

export type PickCount = { championId: number; role: Role; games: number; wins: number };
export type Counts = { matches: number; picks: PickCount[]; bans: Map<number, number> };

/** "16.23.512.3456" → "16.23". */
export const patchOf = (gameVersion: string) => gameVersion.split(".").slice(0, 2).join(".");

/** Ranked solo/duo, this patch, not a remake (under 4 minutes), all five roles known on both sides. */
export function countable(m: TierMatch, patch: string): boolean {
  if (m.info.queueId !== 420 || patchOf(m.info.gameVersion) !== patch || m.info.gameDuration < 240) return false;
  const ps = m.info.participants;
  return ps.length === 10 && ps.every((p) => isRole(p.teamPosition));
}

export function countMatches(matches: TierMatch[], patch: string): Counts {
  const picks = new Map<string, PickCount>();
  const bans = new Map<number, number>();
  let n = 0;
  for (const m of matches) {
    if (!countable(m, patch)) continue;
    n++;
    for (const p of m.info.participants) {
      const role = p.teamPosition as Role;
      const key = `${p.championId}:${role}`;
      const row = picks.get(key) ?? { championId: p.championId, role, games: 0, wins: 0 };
      row.games++;
      if (p.win) row.wins++;
      picks.set(key, row);
    }
    // A champion banned by both teams counts once: ban rate is "share of games where it was unavailable".
    const banned = new Set((m.info.teams ?? []).flatMap((t) => (t.bans ?? []).map((b) => b.championId)).filter((id) => id > 0));
    for (const id of banned) bans.set(id, (bans.get(id) ?? 0) + 1);
  }
  return { matches: n, picks: [...picks.values()], bans };
}

export const TIERS = ["S+", "S", "A", "B", "C", "D"] as const;
export type Tier = (typeof TIERS)[number];

export type TierRow = {
  championId: number;
  role: Role;
  tier: Tier;
  games: number;
  winRate: number;
  pickRate: number;
  banRate: number;
  score: number;
};

/** Games a champion needs in a role before it is ranked there. */
export const minGames = (matches: number) => Math.max(20, Math.round(matches * 0.005));

/**
 * Score = win rate pulled toward the role average when the sample is small
 * (PRIOR games of average results are added), plus a little weight for popularity
 * and bans, which show what players fear. Tiers come from the spread of scores in the role.
 */
const PRIOR = 100;
export function tierList(picks: PickCount[], bans: Map<number, number>, matches: number): TierRow[] {
  if (matches === 0) return [];
  const min = minGames(matches);
  const out: TierRow[] = [];
  for (const role of ROLES) {
    const rows = picks.filter((p) => p.role === role && p.games >= min);
    if (rows.length === 0) continue;
    const total = rows.reduce((s, r) => s + r.games, 0);
    const avg = rows.reduce((s, r) => s + r.wins, 0) / total;
    const scored = rows.map((r) => {
      const shrunk = (r.wins + PRIOR * avg) / (r.games + PRIOR);
      const pickRate = r.games / matches;
      const banRate = (bans.get(r.championId) ?? 0) / matches;
      return {
        championId: r.championId,
        role,
        games: r.games,
        winRate: r.wins / r.games,
        pickRate,
        banRate,
        score: (shrunk - avg) * 100 + Math.sqrt(pickRate) * 4 + Math.sqrt(banRate) * 2,
      };
    });
    const mean = scored.reduce((s, r) => s + r.score, 0) / scored.length;
    const sd = Math.sqrt(scored.reduce((s, r) => s + (r.score - mean) ** 2, 0) / scored.length) || 1;
    for (const r of scored) out.push({ ...r, tier: tierOf((r.score - mean) / sd) });
  }
  return out.sort((a, b) => b.score - a.score);
}

function tierOf(z: number): Tier {
  if (z >= 1.6) return "S+";
  if (z >= 0.9) return "S";
  if (z >= 0.25) return "A";
  if (z >= -0.4) return "B";
  if (z >= -1.1) return "C";
  return "D";
}
