import { cacheLife } from "next/cache";
import { parseFeed, type Video } from "@/games/aoe4/youtube/feed";
import { isTftVideo, TFT_CHANNELS, type TftChannel } from "./channels";

const FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=";

/** One channel's latest TFT uploads (shorts left out). Cached for hours: a handful of requests per hour in all. */
async function channelVideos(channel: TftChannel): Promise<Video[]> {
  "use cache: remote";
  cacheLife("hours");
  const res = await fetch(FEED + channel.id, { headers: { Accept: "application/atom+xml" } });
  if (!res.ok) throw new Error(`YouTube feed ${res.status} for ${channel.name}`);
  return parseFeed(await res.text())
    .filter((v) => !v.short && isTftVideo(channel, v.title))
    .map((v) => ({ ...v, channel: channel.name, lang: channel.lang }));
}

/** Latest uploads of every followed TFT channel. A channel whose feed fails is left out. */
export async function tftVideos(): Promise<Video[]> {
  const lists = await Promise.all(TFT_CHANNELS.map((c) => channelVideos(c).catch(() => [] as Video[])));
  return lists.flat();
}
