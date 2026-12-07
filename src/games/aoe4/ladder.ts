import { getPlayer } from "./aoe4world/client";

export type LadderEntry = { rating: number; rank: number | null; level: string | null };
export type PlayerLadder = { solo: LadderEntry | null; team: LadderEntry | null };

const entry = (m: { rating?: number; rank?: number; rank_level?: string | null } | undefined): LadderEntry | null =>
  m?.rating ? { rating: m.rating, rank: m.rank ?? null, level: m.rank_level ?? null } : null;

/** Current solo and team rating, rank and league of each player (one cached read per player). */
export async function playerLadders(ids: number[]): Promise<Map<number, PlayerLadder>> {
  const list = [...new Set(ids.filter((i) => i > 0))].slice(0, 16);
  const read = await Promise.all(
    list.map(async (id) => {
      try {
        const p = await getPlayer(id);
        return [id, { solo: entry(p.modes.rm_solo) ?? entry(p.modes.rm_1v1_elo), team: entry(p.modes.rm_team) }] as const;
      } catch {
        return [id, { solo: null, team: null }] as const;
      }
    }),
  );
  return new Map(read);
}
