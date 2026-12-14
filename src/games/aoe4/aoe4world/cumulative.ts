import { getCivStats, getMapCivStats } from "./client";
import { CUMULATIVE_RATING, mergeCivStats, type Rank } from "./stats";
import type { CivStats } from "./types";

/** Civilization stats for "this league and above" (see CUMULATIVE_RATING): one request, or two added up. */
export async function civStatsFrom(mode: string, rank: Rank | undefined, mapId?: number): Promise<CivStats> {
  const ratings = CUMULATIVE_RATING[rank ?? "bronze"];
  const parts = await Promise.all(ratings.map((rating) => (mapId ? getMapCivStats(mode, mapId, { rating }) : getCivStats(mode, { rating }))));
  return parts.length === 1 ? parts[0] : { ...parts[parts.length - 1], rating: null, data: mergeCivStats(parts.map((p) => p.data)) };
}
