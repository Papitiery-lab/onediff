import { getCivGameCount } from "@/games/aoe4/aoe4world/client";
import { CIV_IDS } from "@/games/aoe4/aoe4world/labels";
import { masteries, sumCounts, type CivMastery } from "./mastery";

/** Runs `fn` over `items` a few at a time, to stay gentle with aoe4world. */
async function inBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}

/**
 * Civilization masteries of a player's own accounts: one cached request per civ and account
 * (game counts only, cached for hours). A civ whose request fails counts as 0 for now.
 */
export async function loadMasteries(profileIds: number[]): Promise<{ list: CivMastery[]; unplayed: string[] }> {
  const perAccount = await Promise.all(
    profileIds.map(async (id) => {
      const counts = await inBatches(CIV_IDS, 6, async (civ) => [civ, await getCivGameCount(id, civ).catch(() => 0)] as const);
      return new Map(counts);
    }),
  );
  const list = masteries(sumCounts(perAccount));
  const played = new Set(list.map((m) => m.civilization));
  return { list, unplayed: CIV_IDS.filter((c) => !played.has(c)) };
}
