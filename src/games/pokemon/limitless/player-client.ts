import { cacheLife } from "next/cache";
import { getStandingLines, getTournaments } from "./client";
import { findPlayer, type PlayerSummary } from "./player";

/** How many of the latest tournaments (of at least 8 players) are searched for a player. */
const SEARCHED = 40;

/** A player's results in the latest VGC tournaments, from the standings Limitless publishes. Null when not found. */
export async function getPlayerSummary(name: string): Promise<PlayerSummary | null> {
  "use cache: remote";
  cacheLife("hours");
  const list = ((await getTournaments(100)) ?? []).filter((t) => t.players >= 8).sort((a, b) => b.date.localeCompare(a.date)).slice(0, SEARCHED);
  const lines = await Promise.all(list.map(async (tour) => ({ tour, lines: (await getStandingLines(tour.id)) ?? [] })));
  return findPlayer(name, lines);
}
