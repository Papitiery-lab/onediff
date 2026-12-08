import { cacheLife } from "next/cache";
import { parseFeed, type Video } from "@/games/aoe4/youtube/feed";
import { isAoe4Video } from "@/games/aoe4/youtube/channels";
import { categoryOf, isNoise, type Category } from "./categories";

/** A creator followed on a game's video page. Public RSS feed, no key. */
export interface CreatorChannel {
  /** The channel id ("UC…"). Leave it out to give the @handle: the id is then read once from the channel page. */
  id?: string;
  handle?: string;
  name: string;
  lang: "fr" | "en" | "es";
  /** What the channel's name must contain once the handle is resolved (letters and digits only, any case). Defaults to `name`. A wrong handle then leaves the channel out instead of showing someone else's videos. */
  expect?: string;
  /** Regex source: only titles matching it are kept (channels that cover several games). */
  only?: string;
  /** Regex source: titles matching it are dropped. */
  skip?: string;
  /** AoE IV: "notOther" drops titles naming another game, "aoe4" keeps only titles naming AoE IV. */
  keep?: "notOther" | "aoe4";
  /** Category given to videos whose title says nothing (an esports channel: competition). */
  category?: Category;
  /** The sections of a game the channel covers (WoW: pvp, mplus, raid, pve). */
  groups?: string[];
  /** The game version the channel is about, when a game has several (WoW: retail, forever). */
  version?: string;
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

const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
/** Whether a feed's channel name is the one expected (loose: "BeastyqT" matches "Beastyqt"). */
export const sameChannelName = (author: string, expected: string) => {
  const a = flat(author);
  const e = flat(expected);
  if (!a || !e) return false;
  // A short expected name ("LS", "Dom") must start the channel's name, or "ls" would match half of YouTube.
  return e.length <= 4 ? a.startsWith(e) : a.includes(e) || e.includes(a);
};

/** The channel's feed address id: the given one, or the one read from its handle. */
async function resolveId(channel: CreatorChannel): Promise<string> {
  return channel.id ?? (channel.handle ? await handleId(channel.handle) : "");
}

/** One channel's latest uploads (shorts, reactions and off-topic titles left out), sorted into categories. Cached for hours: a handful of requests per hour in all. */
async function channelVideos(channel: CreatorChannel): Promise<Video[]> {
  "use cache: remote";
  cacheLife("hours");
  const id = await resolveId(channel);
  if (!id) throw new Error(`No channel id for ${channel.name}`);
  const res = await fetch(FEED + id, { headers: { Accept: "application/atom+xml" } });
  if (!res.ok) throw new Error(`YouTube feed ${res.status} for ${channel.name}`);
  const videos = parseFeed(await res.text());
  // An id given by hand is trusted; one found from a handle must carry the expected name.
  if (!channel.id && videos[0] && !sameChannelName(videos[0].channel, channel.expect ?? channel.name)) {
    throw new Error(`@${channel.handle} is "${videos[0].channel}", not ${channel.name}`);
  }
  const only = channel.only ? new RegExp(channel.only, "i") : null;
  const skip = channel.skip ? new RegExp(channel.skip, "i") : null;
  return videos
    .filter(
      (v) =>
        !v.short &&
        !isNoise(v.title) &&
        (!only || only.test(v.title)) &&
        (!skip || !skip.test(v.title)) &&
        (!channel.keep || isAoe4Video({ id: "", name: channel.name, lang: channel.lang, keep: channel.keep }, v.title)),
    )
    .map((v) => ({
      ...v,
      channel: channel.name,
      lang: channel.lang,
      category: categoryOf(v.title, v.description) ?? channel.category,
      groups: channel.groups,
      version: channel.version,
    }));
}

/** Latest uploads of every channel of a list, one copy of each video. A channel whose feed fails is left out. */
export async function creatorVideos(channels: CreatorChannel[]): Promise<Video[]> {
  const lists = await Promise.all(channels.map((c) => channelVideos(c).catch(() => [] as Video[])));
  const byId = new Map<string, Video>();
  for (const v of lists.flat()) {
    const seen = byId.get(v.id);
    // The same video on two channels (a stream and its rebroadcast): keep one, with every section it belongs to.
    if (!seen) byId.set(v.id, v);
    else if (v.groups) seen.groups = [...new Set([...(seen.groups ?? []), ...v.groups])];
  }
  return [...byId.values()];
}

export type ChannelState = "ok" | "no-id" | "unreachable" | "wrong-name" | "silent";
export interface ChannelStatus {
  state: ChannelState;
  id?: string;
  /** Videos in the feed (15 at most) / kept after the filters. */
  total: number;
  kept: number;
  /** ISO date of the newest upload in the feed. */
  lastUpload?: string;
}

/** Whether a channel is found and alive: used by the "followed channels" page, never by the video lists. */
export async function inspectChannel(channel: CreatorChannel): Promise<ChannelStatus> {
  "use cache: remote";
  cacheLife("hours");
  let id: string | undefined;
  try {
    id = await resolveId(channel);
  } catch {
    return { state: "unreachable", total: 0, kept: 0 };
  }
  if (!id) return { state: "no-id", total: 0, kept: 0 };
  try {
    const res = await fetch(FEED + id, { headers: { Accept: "application/atom+xml" } });
    if (!res.ok) return { state: "unreachable", id, total: 0, kept: 0 };
    const all = parseFeed(await res.text());
    if (!channel.id && all[0] && !sameChannelName(all[0].channel, channel.expect ?? channel.name)) return { state: "wrong-name", id, total: all.length, kept: 0 };
    const kept = (await channelVideos(channel).catch(() => [] as Video[])).length;
    const lastUpload = all.map((v) => v.published ?? "").sort().at(-1) || undefined;
    return { state: all.length ? "ok" : "silent", id, total: all.length, kept, lastUpload };
  } catch {
    return { state: "unreachable", id, total: 0, kept: 0 };
  }
}
