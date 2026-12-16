import type { Video } from "@/games/aoe4/youtube/feed";
import { aoe4Videos } from "@/games/aoe4/youtube/client";
import { dow4Videos } from "@/games/dow4/youtube/client";
import { hotsVideos } from "@/games/hots/youtube/client";
import { lolVideos } from "@/games/lol/youtube/client";
import { pokemonVideos } from "@/games/pokemon/youtube/client";
import { sc2Videos } from "@/games/sc2/youtube/client";
import { tftVideos } from "@/games/tft/youtube/client";
import { wowVideos } from "@/games/wow/youtube/client";

const LOADERS: (() => Promise<Video[]>)[] = [aoe4Videos, lolVideos, tftVideos, sc2Videos, wowVideos, pokemonVideos, hotsVideos, dow4Videos];

/** Reads every game's video feed, one after the other, to fill the cache (server cron). Returns how many feeds answered. */
export async function warmVideos(): Promise<number> {
  let ok = 0;
  for (const load of LOADERS) await load().then(() => ok++, () => undefined);
  return ok;
}

/** A YouTube video id: 11 characters of letters, digits, "_" and "-". */
export const isVideoId = (s: string) => /^[\w-]{11}$/.test(s);

/**
 * Finds a video among the feeds of all games, with the other videos of the game it belongs to
 * (newest first), for the 1DIFF player page. A feed that fails counts as empty.
 */
export async function findVideo(id: string): Promise<{ video?: Video; related: Video[] }> {
  const feeds = await Promise.all(LOADERS.map((load) => load().catch(() => [] as Video[])));
  const feed = feeds.find((f) => f.some((v) => v.id === id));
  const video = feed?.find((v) => v.id === id);
  const related = (feed ?? [])
    .filter((v) => v.id !== id && !v.short)
    .sort((a, b) => (b.published ?? "").localeCompare(a.published ?? ""))
    .slice(0, 12);
  return { video, related };
}
