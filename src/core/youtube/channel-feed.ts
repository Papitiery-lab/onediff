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
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; 1DIFF/1.0; +https://onediff.app)", "Accept-Language": "en" };

// YouTube answers 429 when a page asks about a hundred channels at once: at most 4 requests in flight,
// and two retries with a pause when it says "slow down" (429) or fails on its side (5xx).
const MAX_IN_FLIGHT = 4;
let inFlight = 0;
const waiting: (() => void)[] = [];
async function slot<T>(run: () => Promise<T>): Promise<T> {
  if (inFlight >= MAX_IN_FLIGHT) await new Promise<void>((go) => waiting.push(go));
  inFlight++;
  try {
    return await run();
  } finally {
    inFlight--;
    waiting.shift()?.();
  }
}

/** A GET that never floods YouTube. Resolves with the response (any status) or throws on a network error. */
async function politeFetch(url: string, accept?: string): Promise<Response> {
  return slot(async () => {
    const go = () => fetch(url, { headers: accept ? { ...HEADERS, Accept: accept } : HEADERS });
    // YouTube's feeds answer 503 now and then (seen from a plain browser too): three tries, a longer pause each time.
    let res = await go();
    for (const pause of [800, 2000]) {
      if (res.status !== 429 && res.status < 500) break;
      await new Promise((r) => setTimeout(r, pause));
      res = await go();
    }
    return res;
  });
}

/**
 * A handle's channel id, read from its public page (cached for days, an id never changes).
 * "" when the handle does not exist (404); throws when YouTube itself is the problem, so nothing wrong is cached.
 */
async function handleId(handle: string): Promise<string> {
  "use cache: remote";
  cacheLife("days");
  const res = await politeFetch(`https://www.youtube.com/@${encodeURIComponent(handle)}`);
  if (res.status === 404) return "";
  if (!res.ok) throw new Error(`YouTube page ${res.status} for @${handle}`);
  const html = await res.text();
  // The channel's own id is "externalId" (or the canonical link). The first "channelId" on the page can belong to another channel
  // (a featured or related one): reading it made good handles look like "wrong channel".
  return /"externalId":"(UC[\w-]{22})"/.exec(html)?.[1] ?? /rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(html)?.[1] ?? "";
}

/** A channel's feed text: shared by the video lists and the "followed channels" page, so each channel is asked once per cache period. null = no such channel (404). Throws when YouTube is busy or down. */
async function feedXml(id: string): Promise<string | null> {
  "use cache: remote";
  cacheLife("hours");
  const res = await politeFetch(FEED + id, "application/atom+xml");
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`YouTube feed ${res.status} for ${id}`);
  return res.text();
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
  const xml = await feedXml(id);
  if (xml == null) throw new Error(`No feed for ${channel.name}`);
  const videos = parseFeed(xml);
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

export type ChannelState = "ok" | "no-id" | "wrong-name" | "silent";
export interface ChannelStatus {
  state: ChannelState;
  id?: string;
  /** Videos in the feed (15 at most) / kept after the filters. */
  total: number;
  kept: number;
  /** ISO date of the newest upload in the feed. */
  lastUpload?: string;
}

/**
 * Whether a channel is found and alive: used by the "followed channels" page, never by the video lists.
 * "no-id" = YouTube says the handle or the channel does not exist. When YouTube itself is busy or down this THROWS
 * (so the answer is never cached) and the page shows "YouTube ne répond pas", a different thing from "pas retrouvée".
 */
export async function inspectChannel(channel: CreatorChannel): Promise<ChannelStatus> {
  const id = await resolveId(channel);
  if (!id) return { state: "no-id", total: 0, kept: 0 };
  const xml = await feedXml(id);
  if (xml == null) return { state: "no-id", id, total: 0, kept: 0 };
  const all = parseFeed(xml);
  if (!channel.id && all[0] && !sameChannelName(all[0].channel, channel.expect ?? channel.name)) return { state: "wrong-name", id, total: all.length, kept: 0 };
  const kept = (await channelVideos(channel).catch(() => [] as Video[])).length;
  const lastUpload = all.map((v) => v.published ?? "").sort().at(-1) || undefined;
  return { state: all.length ? "ok" : "silent", id, total: all.length, kept, lastUpload };
}
