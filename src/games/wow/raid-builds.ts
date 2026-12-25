import { cacheLife } from "next/cache";
import { token } from "./blizzard";
import type { RankedPlayer } from "./builds";
import { readSpecBuild } from "./pvp-builds";
import { raidSample } from "./raid-sample";
import type { BuildStats } from "./topbuilds";
import { getEncounterTop } from "./wcl";

export type RaidSpec = { players: number; /** When it was read (ms). */ at: number; stats: Record<"fr" | "en", BuildStats> };

/** The rankings of a spec on the bosses of a zone (ten at most), one list per boss. Null for a boss that can't be read. */
export const getZoneTops = (encounters: number[], cls: string, spec: string, metric: "dps" | "hps"): Promise<(RankedPlayer[] | null)[]> =>
  Promise.all(encounters.slice(0, 10).map((id) => getEncounterTop(id, cls, spec, metric)));

/**
 * What the best raiders of a spec wear and pick: the players come from Warcraft Logs' boss rankings, their public profile from Blizzard, read
 * exactly like the Mythic+ and PvP tops. ONE cache entry per zone and spec, kept a day. Null when too few could be read.
 */
export async function getRaidSpecBuild(encounters: number[], cls: { slug: string; name: string }, spec: { slug: string; name: string }, metric: "dps" | "hps"): Promise<RaidSpec | null> {
  "use cache: remote";
  const t = await token();
  if (!t) {
    cacheLife("minutes");
    return null;
  }
  try {
    const lists = await getZoneTops(encounters, cls.slug, spec.slug, metric);
    // A boss that could not be read: what the others give is shown, but not kept for a day.
    const partial = lists.some((l) => l === null);
    const who = raidSample(lists.map((l) => l ?? []));
    const { players, stats, complete } = await readSpecBuild(t, who, cls.name, spec.name);
    // Icons missing: tried again soon, not kept for a day.
    if (complete && !partial) cacheLife({ stale: 3600, revalidate: 86400, expire: 172800 });
    else cacheLife({ stale: 0, revalidate: 120, expire: 600 });
    return { players, at: Date.now(), stats };
  } catch (e) {
    console.error(e);
    cacheLife({ stale: 600, revalidate: 1800, expire: 3600 });
    return null;
  }
}
