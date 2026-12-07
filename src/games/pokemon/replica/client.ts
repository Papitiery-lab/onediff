import { cacheLife } from "next/cache";
import { parseReplicaPage, VICTORY_ROAD_REPLICA, type ReplicaPage } from "./victoryroad";

/** Victory Road's replica teams for the current regulation, refreshed daily. Null when the page can't be read. */
export async function getReplicaTeams(): Promise<ReplicaPage | null> {
  "use cache: remote";
  try {
    const res = await fetch(VICTORY_ROAD_REPLICA, { headers: { "User-Agent": "1DIFF/0.1 (https://onediff.app)" } });
    if (!res.ok) throw new Error(`Victory Road ${res.status}`);
    const page = parseReplicaPage(await res.text());
    if (page) cacheLife("days");
    else cacheLife("hours");
    return page;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
