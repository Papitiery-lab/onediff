import { cacheLife } from "next/cache";
import { parseFeed, type Video } from "@/games/aoe4/youtube/feed";
import { parseChannelPage } from "./channel-page";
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
  /**
   * Regex source: the game's own words. A channel none of whose recent uploads speaks of the game (title or description)
   * is left out whole: a wrong id or handle then shows nothing instead of someone else's videos (23/12: a gymnastics club
   * shown as the AoE IV tournament channel).
   */
  topic?: string;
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
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; 1DIFF/1.0; +https://onediff.app)", "Accept-Language": "en", Cookie: "SOCS=CAI; CONSENT=PENDING+987" };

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
    // A network failure is answered like a 503: the callers store it briefly instead of throwing.
    // YouTube's feeds answer 503 now and then (seen from a plain browser too): three tries, a longer pause each time.
    const safe = () => go().catch(() => new Response(null, { status: 503 }));
    let res = await safe();
    for (const pause of [800, 2000]) {
      if (res.status !== 429 && res.status < 500) break;
      await new Promise((r) => setTimeout(r, pause));
      res = await safe();
    }
    return res;
  });
}

// Why nothing here throws inside a cache function: a thrown error is never stored, so while YouTube was down
// (or a handle was wrong) EVERY page view asked again, a hundred channels at a time. Failures are now answers like
// any other: stored for a short while (YouTube busy) or for a long while (the channel does not exist).
const DOWN = { stale: 60, revalidate: 1800, expire: 3600 } as const;
const GONE = { stale: 3600, revalidate: 86400, expire: 7 * 86400 } as const;
const UNDATED = { stale: 600, revalidate: 3600, expire: 2 * 86400 } as const;
const FEED_LIFE = { stale: 600, revalidate: 6 * 3600, expire: 2 * 86400 } as const;

/**
 * A handle's channel id, read from its public page (an id never changes).
 * "" when the handle does not exist (404); null when YouTube itself is the problem (kept 30 minutes only).
 */
async function handleId(handle: string): Promise<string | null> {
  "use cache: remote";
  const res = await politeFetch(`https://www.youtube.com/@${encodeURIComponent(handle)}`);
  if (res.status === 404) {
    cacheLife(GONE);
    return "";
  }
  if (!res.ok) {
    cacheLife(DOWN);
    return null;
  }
  const html = await res.text();
  // The channel's own id is "externalId" (or the canonical link). The first "channelId" on the page can belong to another channel
  // (a featured or related one): reading it made good handles look like "wrong channel".
  const id =
    /"externalId":"(UC[\w-]{22})"/.exec(html)?.[1] ??
    /rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(html)?.[1] ??
    "";
  cacheLife(id ? { stale: 86400, revalidate: 14 * 86400, expire: 30 * 86400 } : GONE);
  return id;
}

let feedBlockedUntil = 0;

/** The channel's latest uploads read from its public "videos" page: the way round when the RSS feed is refused (503). */
async function pageVideos(id: string): Promise<{ channel: string; videos: Video[] }> {
  "use cache: remote";
  // hl and gl ask for the English page whatever the server's country: the ages ("2 days ago") are read from it.
  const res = await politeFetch(`https://www.youtube.com/channel/${id}/videos?hl=en&gl=US&persist_hl=1`);
  const page = res.ok ? parseChannelPage(await res.text()) : { channel: "", videos: [] };
  // A read with no date at all is a page we did not understand: asked again within the hour, not kept six.
  cacheLife(page.videos.length === 0 ? DOWN : page.videos.some((v) => v.published) ? FEED_LIFE : UNDATED);
  return page;
}

type Feed = { xml: string | null } | { down: number };

/** A channel's feed text: shared by the video lists and the "followed channels" page, so each channel is asked once per cache period. xml null = no such channel (404); down = YouTube busy or failing (kept 30 minutes). */
async function feedXml(id: string): Promise<Feed> {
  "use cache: remote";
  // YouTube answers 503 to the feeds from a datacenter address: after one such answer, the next channels skip the feed for a while.
  if (Date.now() < feedBlockedUntil) {
    cacheLife(DOWN);
    return { down: 503 };
  }
  const res = await politeFetch(FEED + id, "application/atom+xml");
  if (res.status === 503) feedBlockedUntil = Date.now() + 10 * 60_000;
  if (res.status === 404) {
    cacheLife(GONE);
    return { xml: null };
  }
  if (!res.ok) {
    cacheLife(DOWN);
    return { down: res.status };
  }
  const xml = await res.text();
  cacheLife(FEED_LIFE);
  return { xml };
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

/**
 * Whether a channel's recent uploads speak of the game: at least two of them (one when it has fewer than five) name it in
 * the title or the description. Always true without a `topic`.
 */
export function onTopic(videos: Pick<Video, "title" | "description">[], topic: string | undefined): boolean {
  if (!topic || videos.length === 0) return true;
  const re = new RegExp(topic, "i");
  return videos.filter((v) => re.test(v.title) || re.test(v.description ?? "")).length >= (videos.length < 5 ? 1 : 2);
}

/** The channel's feed address id: the given one, or the one read from its handle. */
async function resolveId(channel: CreatorChannel): Promise<string | null> {
  return channel.id ?? (channel.handle ? await handleId(channel.handle) : "");
}

/** One channel's latest uploads (shorts, reactions and off-topic titles left out), sorted into categories. Cached for hours; [] (not an error) when the channel cannot be read, so a failure is cached too. */
async function channelVideos(channel: CreatorChannel): Promise<Video[]> {
  "use cache: remote";
  cacheLife(FEED_LIFE);
  const id = await resolveId(channel);
  if (id === null) {
    cacheLife(DOWN);
    return [];
  }
  if (!id) {
    cacheLife(GONE);
    return [];
  }
  const feed = await feedXml(id);
  let videos: Video[];
  if ("xml" in feed && feed.xml != null) videos = parseFeed(feed.xml);
  else if ("down" in feed) {
    videos = (await pageVideos(id)).videos;
    if (videos.length === 0) {
      cacheLife(DOWN);
      return [];
    }
    if (!videos.some((v) => v.published)) cacheLife(UNDATED);
  } else {
    cacheLife(GONE);
    return [];
  }
  // An id given by hand is trusted; one found from a handle must carry the expected name.
  if (!channel.id && videos[0] && !sameChannelName(videos[0].channel, channel.expect ?? channel.name)) {
    cacheLife(GONE);
    return [];
  }
  if (!onTopic(videos, channel.topic)) return [];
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

// What each channel last answered, in this process: when YouTube refuses a channel for a while its last known videos stay
// on the page instead of the channel vanishing (Martin, 23/12). A few hundred short lists at most.
const LAST_GOOD = new Map<string, Video[]>();
const channelKey = (c: CreatorChannel) => `${c.id ?? `@${c.handle}`}|${c.only ?? ""}|${c.skip ?? ""}|${c.keep ?? ""}|${c.topic ? "t" : ""}`;

/** A channel's fresh list, or the last one it gave; a date read earlier is kept when the new read has none. */
export function withLastGood(key: string, fresh: Video[], memory: Map<string, Video[]> = LAST_GOOD): Video[] {
  const before = memory.get(key);
  if (fresh.length === 0) return before ?? [];
  const dates = new Map((before ?? []).map((v) => [v.id, v.published]));
  const merged = fresh.map((v) => (v.published ? v : { ...v, published: dates.get(v.id) }));
  memory.set(key, merged);
  return merged;
}

/** Latest uploads of every channel of a list, one copy of each video. A channel whose feed fails keeps its last known videos; one never read is left out. */
export async function creatorVideos(channels: CreatorChannel[]): Promise<Video[]> {
  const lists = await Promise.all(channels.map(async (c) => withLastGood(channelKey(c), await channelVideos(c))));
  const byId = new Map<string, Video>();
  for (const v of lists.flat()) {
    const seen = byId.get(v.id);
    // The same video on two channels (a stream and its rebroadcast): keep one, with every section it belongs to.
    if (!seen) byId.set(v.id, { ...v });
    else if (v.groups) seen.groups = [...new Set([...(seen.groups ?? []), ...v.groups])];
  }
  return [...byId.values()];
}

export type ChannelState = "ok" | "no-id" | "wrong-name" | "off-topic" | "silent";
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
  if (id === null) throw new Error(`YouTube page down for @${channel.handle}`);
  if (!id) return { state: "no-id", total: 0, kept: 0 };
  const feed = await feedXml(id);
  if ("down" in feed) throw new Error(`YouTube feed ${feed.down} for ${id}`);
  if (feed.xml == null) return { state: "no-id", id, total: 0, kept: 0 };
  const all = parseFeed(feed.xml);
  if (!channel.id && all[0] && !sameChannelName(all[0].channel, channel.expect ?? channel.name)) return { state: "wrong-name", id, total: all.length, kept: 0 };
  if (!onTopic(all, channel.topic)) return { state: "off-topic", id, total: all.length, kept: 0 };
  const kept = (await channelVideos(channel)).length;
  const lastUpload = all.map((v) => v.published ?? "").sort().at(-1) || undefined;
  return { state: all.length ? "ok" : "silent", id, total: all.length, kept, lastUpload };
}
