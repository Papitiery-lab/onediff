import { cacheLife } from "next/cache";
import { getDb } from "@/core/db";
import { countedPatches, loadCounts } from "./store";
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
