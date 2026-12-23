/** A video as 1DIFF shows it, whatever the source (channel feed or build guide). */
export interface Video {
  id: string;
  title: string;
  channel: string;
  channelId?: string;
  /** ISO date. */
  published?: string;
  views?: number;
  short?: boolean;
  /** The start of the description, for matching only. */
  description?: string;
  /** Spoken language, when the channel is known. */
  lang?: "fr" | "en" | "es";
  /** Kind of video (competition, replay, analysis, guide, meta, news), judged from the title or the channel. */
  category?: "competition" | "replay" | "analysis" | "guide" | "meta" | "news";
  /** The sections of a game the channel covers (WoW: pvp, mplus, raid, pve). */
  groups?: string[];
  /** The game version the channel is about, when a game has several (WoW: retail, forever). */
  version?: string;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

export function decodeXml(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e] ?? m;
  });
}

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1];

/**
 * Reads a channel's RSS feed (https://www.youtube.com/feeds/videos.xml?channel_id=…):
 * its 15 latest uploads, with view counts. Entries without a video id are skipped.
 */
export function parseFeed(xml: string): Video[] {
  const videos: Video[] = [];
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = tag(entry, "yt:videoId")?.trim();
    if (!id) continue;
    const views = entry.match(/<media:statistics views="(\d+)"/)?.[1];
    const link = entry.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? "";
    videos.push({
      id,
      title: decodeXml(tag(entry, "title") ?? "").trim(),
      channel: decodeXml(tag(tag(entry, "author") ?? "", "name") ?? "").trim(),
      channelId: tag(entry, "yt:channelId")?.trim(),
      published: tag(entry, "published")?.trim(),
      views: views ? Number(views) : undefined,
      short: link.includes("/shorts/"),
      description: decodeXml(tag(entry, "media:description") ?? "").trim().slice(0, 500) || undefined,
    });
  }
  return videos;
}

/** The video id of a YouTube address in any form (watch, embed, youtu.be, shorts), or null. */
export function youtubeId(url: string | undefined): string | null {
  if (!url) return null;
  const m = url.trim().match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** 320×180, no black bars. */
export const thumbUrl = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

/**
 * Newest first, and no channel takes the whole row (Martin, 23/12: four videos of the same channel on the home page).
 * When `n` cuts the list, a channel gets two places at most as long as other channels have something to show; a video
 * without a date (a feed read from the channel page) is placed by its rank in its own channel.
 */
export const RECENT_DAYS = 45;

export function latest(videos: Video[], n: number): Video[] {
  // An undated video (channel page not understood) is placed by its rank in its own channel, which YouTube gives newest
  // first: the 1st two days before the newest dated video, the 2nd four… A guess used to sort only, never shown, so a channel's newest video
  // no longer goes behind every dated one, however old (23/12).
  // Counted back from the newest dated video of the list (no clock read: these lists are also built ahead of time).
  const now = Math.max(0, ...videos.map((v) => (v.published ? Date.parse(v.published) : 0)));
  const rank = new Map<string, number>();
  const when = new Map<Video, number>();
  for (const v of videos) {
    if (v.published) when.set(v, Date.parse(v.published));
    else {
      const r = rank.get(v.channel) ?? 0;
      rank.set(v.channel, r + 1);
      when.set(v, now - (r + 1) * 2 * 86_400_000);
    }
  }
  const sorted = [...videos].sort((a, b) => (when.get(b) ?? 0) - (when.get(a) ?? 0));
  if (n >= sorted.length) return sorted;
  // A cut list is "the latest releases": nothing older than RECENT_DAYS before the newest video, even to fill the row
  // (Martin, 23/12: videos of January and April among the latest, pushed in by the two places per channel).
  const all = sorted.filter((v) => (when.get(v) ?? 0) >= now - RECENT_DAYS * 86_400_000);
  const channels = new Set(all.map((v) => v.channel)).size;
  const cap = Math.max(2, Math.ceil(n / channels));
  const count = new Map<string, number>();
  const picked = new Set<Video>();
  for (const v of all) {
    if (picked.size >= n) break;
    const c = count.get(v.channel) ?? 0;
    if (c >= cap) continue;
    count.set(v.channel, c + 1);
    picked.add(v);
  }
  // Fewer channels than places: the rest goes to the newest left.
  for (const v of all) if (picked.size < n) picked.add(v);
  return all.filter((v) => picked.has(v));
}

/** The latest videos in the page's language (FR on /, EN on /en); filled up with English ones when that language has too few (audit 23/12). */
export function latestInLang(videos: Video[], n: number, lang: "fr" | "en"): Video[] {
  const own = latest(videos.filter((v) => v.lang === lang), n);
  if (own.length >= n) return own;
  const ids = new Set(own.map((v) => v.id));
  const fill = latest(videos.filter((v) => !ids.has(v.id) && (v.lang === "en" || !v.lang)), n - own.length);
  return latest([...own, ...fill], n);
}

/** Most viewed among the videos published in the last `days` days before `now`. */
export function mostViewed(videos: Video[], n: number, now: number, days = 30): Video[] {
  const since = now - days * 86_400_000;
  return videos
    .filter((v) => v.views != null && v.published && Date.parse(v.published) >= since)
    .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
    .slice(0, n);
}
