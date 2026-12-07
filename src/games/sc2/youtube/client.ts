import { cacheLife } from "next/cache";
import { parseFeed, type Video } from "@/games/aoe4/youtube/feed";
import { SC2_CHANNELS, type Sc2Channel } from "./channels";

const FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=";

/** One channel's latest uploads (shorts left out). Cached for hours: a handful of requests per hour in all. */
async function channelVideos(channel: Sc2Channel): Promise<Video[]> {
  "use cache: remote";
  cacheLife("hours");
  const res = await fetch(FEED + channel.id, { headers: { Accept: "application/atom+xml" } });
  if (!res.ok) throw new Error(`YouTube feed ${res.status} for ${channel.name}`);
  return parseFeed(await res.text())
    .filter((v) => !v.short)
    .map((v) => ({ ...v, channel: channel.name, lang: channel.lang }));
}

/** Latest uploads of every followed StarCraft II channel. A channel whose feed fails is left out. */
export async function sc2Videos(): Promise<Video[]> {
  const lists = await Promise.all(SC2_CHANNELS.map((c) => channelVideos(c).catch(() => [] as Video[])));
  const byId = new Map<string, Video>();
  for (const v of lists.flat()) if (!byId.has(v.id)) byId.set(v.id, v);
  return [...byId.values()];
}
