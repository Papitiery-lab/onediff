import { cacheLife } from "next/cache";
import { REGULATION } from "../regulation";
import { parseReplicaPage, VICTORY_ROAD_REPLICA, type ReplicaPage } from "./victoryroad";

/** "M-D" or "Regulation M-D" → true when it is the current regulation. */
export const isCurrent = (regulation: string) => regulation.toUpperCase().replace(/\s/g, "").includes(REGULATION.code);

/** Victory Road's replica teams for the current regulation, refreshed daily. Null when the page can't be read. */
export async function getReplicaTeams(): Promise<ReplicaPage | null> {
  "use cache: remote";
  try {
    const res = await fetch(VICTORY_ROAD_REPLICA, { headers: { "User-Agent": "1DIFF/0.1 (https://onediff.app)" } });
    if (!res.ok) throw new Error(`Victory Road ${res.status}`);
    const page = parseReplicaPage(await res.text());
    if (page) cacheLife("days");
    else cacheLife("hours");
    // Victory Road still lists Regulation M-C (last update 5 Nov 2026): those teams and codes are for the old rules.
    // Hidden until the page moves to the current regulation, then back on its own.
    return page && isCurrent(page.regulation) ? page : null;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
