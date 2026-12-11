import { cacheLife } from "next/cache";
import { getDb } from "@/core/db";
import { countedPatches, loadBuilds, loadCounts, type ChampionBuilds } from "./store";
import { tierList, type Rank, type TierRow } from "./stats";

export type TierListData = { patch: string; matches: number; rows: TierRow[]; patches: string[] };

/** The tier list of a patch (latest counted one by default), or null before the first collection. */
export async function getTierList(patch?: string, min: Rank = "EMERALD"): Promise<TierListData | null> {
  "use cache: remote";
  cacheLife("hours");
  try {
    const db = await getDb();
    if (!db) return null;
    const patches = await countedPatches(db);
    const current = patches.find((p) => p.patch === patch) ?? patches[0];
    if (!current) return null;
    const c = await loadCounts(db, current.patch, min);
    return { patch: c.patch, matches: c.matches, rows: tierList(c.picks, c.bans, c.matches), patches: patches.map((p) => p.patch) };
  } catch (e) {
    console.error(e);
    return null;
  }
}

export type ChampionStats = {
  patch: string;
  role: string;
  /** Roles this champion was played in, most played first. */
  roles: { role: string; games: number }[];
  builds: ChampionBuilds;
};

/** What 1DIFF counted for a champion: builds, runes, spells and lane matchups of its main role (or `role`). Null before the first collection. */
export async function getChampionStats(championId: number, role?: string, min: Rank = "EMERALD"): Promise<ChampionStats | null> {
  "use cache: remote";
  cacheLife("hours");
  try {
    const db = await getDb();
    if (!db) return null;
    const patches = await countedPatches(db);
    const patch = patches[0]?.patch;
    if (!patch) return null;
    const c = await loadCounts(db, patch, min);
    const roles = c.picks
      .filter((p) => p.championId === championId)
      .map((p) => ({ role: p.role as string, games: p.games }))
      .sort((a, b) => b.games - a.games);
    const chosen = roles.find((r) => r.role === role)?.role ?? roles[0]?.role;
    if (!chosen) return null;
    return { patch, role: chosen, roles, builds: await loadBuilds(db, patch, championId, chosen, min, 14) };
  } catch (e) {
    console.error(e);
    return null;
  }
}
