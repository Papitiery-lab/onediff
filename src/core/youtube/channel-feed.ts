import { cacheLife } from "next/cache";
import { parseFeed, type Video } from "@/games/aoe4/youtube/feed";

/** A creator followed on a game's video page. Public RSS feed, no key. */
export interface CreatorChannel {
  /** The channel id ("UC…"). Leave it out to give the @handle: the id is then read once from the channel page. */
  id?: string;
  handle?: string;
  name: string;
  lang: "fr" | "en";
  /** Regex source: only titles matching it are kept (channels that cover several games). */
  only?: string;
  /** Regex source: titles matching it are dropped. */
  skip?: string;
}

const FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=";

/** A handle's channel id, read from its public page (cached for days, an id never changes). Empty when the page can't be read. */
async function handleId(handle: string): Promise<string> {
  "use cache: remote";
  cacheLife("days");
  const res = await fetch(`https://www.youtube.com/@${encodeURIComponent(handle)}`, { headers: { "Accept-Language": "en" } });
  if (!res.ok) throw new Error(`YouTube page ${res.status} for @${handle}`);
  const html = await res.text();
  return /"(?:externalId|channelId)":"(UC[\w-]{22})"/.exec(html)?.[1] ?? /channel\/(UC[\w-]{22})/.exec(html)?.[1] ?? "";
}

/** One channel's latest uploads (shorts left out), filtered by title. Cached for hours: a handful of requests per hour in all. */
async function channelVideos(channel: CreatorChannel): Promise<Video[]> {
  "use cache: remote";
  cacheLife("hours");
  const id = channel.id ?? (channel.handle ? await handleId(channel.handle) : "");
  if (!id) throw new Error(`No channel id for ${channel.name}`);
  const res = await fetch(FEED + id, { headers: { Accept: "application/atom+xml" } });
  if (!res.ok) throw new Error(`YouTube feed ${res.status} for ${channel.name}`);
  const only = channel.only ? new RegExp(channel.only, "i") : null;
  const skip = channel.skip ? new RegExp(channel.skip, "i") : null;
  return parseFeed(await res.text())
    .filter((v) => !v.short && (!only || only.test(v.title)) && (!skip || !skip.test(v.title)))
    .map((v) => ({ ...v, channel: channel.name, lang: channel.lang }));
}

/** Latest uploads of every channel of a list. A channel whose feed fails is left out. */
export async function creatorVideos(channels: CreatorChannel[]): Promise<Video[]> {
  const lists = await Promise.all(channels.map((c) => channelVideos(c).catch(() => [] as Video[])));
  return lists.flat();
}
