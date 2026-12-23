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

/** Newest first. */
export function latest(videos: Video[], n: number): Video[] {
  return [...videos].sort((a, b) => (b.published ?? "").localeCompare(a.published ?? "")).slice(0, n);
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
