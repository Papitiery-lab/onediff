import { getCivStats, getMapCivStats } from "./client";
import { mergeCivStats, PLUS_RATINGS, type PlusLevel } from "./stats";
import type { CivStats } from "./types";

/** Civilization stats for "this league and above" (see PLUS_RATINGS), on one map or several (a map type), added up. */
export async function civStatsFrom(mode: string, level: PlusLevel | undefined, mapIds?: number | number[]): Promise<CivStats> {
  const ratings = PLUS_RATINGS[level ?? "bronze"];
  const maps = mapIds === undefined ? [undefined] : ([] as number[]).concat(mapIds);
  const parts = await Promise.all(ratings.flatMap((rating) => maps.map((m) => (m !== undefined ? getMapCivStats(mode, m, { rating }) : getCivStats(mode, { rating })))));
  return parts.length === 1 ? parts[0] : { ...parts[parts.length - 1], rating: null, data: mergeCivStats(parts.map((p) => p.data)) };
}
