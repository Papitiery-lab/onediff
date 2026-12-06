import { cacheLife } from "next/cache";
import { CHANNELS, isAoe4Video, type Channel } from "./channels";
import { parseFeed, type Video } from "./feed";

const FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=";

/** One channel's latest AoE IV uploads (shorts left out). Cached for hours: a handful of requests per hour in all. */
async function channelVideos(channel: Channel): Promise<Video[]> {
  "use cache: remote";
  cacheLife("hours");
  const res = await fetch(FEED + channel.id, { headers: { Accept: "application/atom+xml" } });
  if (!res.ok) throw new Error(`YouTube feed ${res.status} for ${channel.name}`);
  return parseFeed(await res.text())
    .filter((v) => !v.short && isAoe4Video(channel, v.title))
    .map((v) => ({ ...v, channel: channel.name, lang: channel.lang }));
}

/** Latest uploads of every followed channel. A channel whose feed fails is left out. */
export async function aoe4Videos(): Promise<Video[]> {
  const lists = await Promise.all(CHANNELS.map((c) => channelVideos(c).catch(() => [] as Video[])));
  // The series channel may repost a creator's video: keep it once.
  const byId = new Map<string, Video>();
  for (const v of lists.flat()) if (!byId.has(v.id)) byId.set(v.id, v);
  return [...byId.values()];
}
