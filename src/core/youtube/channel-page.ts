import type { Video } from "@/games/aoe4/youtube/feed";

/**
 * YouTube answers 503 to the RSS feeds from a datacenter address (the VPS), while the channel's public page still loads.
 * This reads that page ("/channel/<id>/videos", asked in English): the video grid is in the `ytInitialData` script.
 * The page gives "11 hours ago" and "8.8K views", not exact dates and counts: the date is estimated, which is enough
 * to sort and to show "il y a 2 jours". Shorts are not in the grid with the same shape, so they are left out.
 */
const UNIT_MS: Record<string, number> = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2629800000, year: 31557600000 };

/** "2 days ago" → the ISO date that long before `now`; undefined when the text is not an age. */
export function ageToDate(text: string | undefined, now: number): string | undefined {
  const m = text?.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?\s+ago/i);
  if (!m) return undefined;
  return new Date(now - Number(m[1]) * UNIT_MS[m[2].toLowerCase()]).toISOString();
}

/** "8.8K views", "1,234 views", "2M views", "No views" → a number. */
export function viewsToNumber(text: string | undefined): number | undefined {
  if (!text) return undefined;
  if (/^no views/i.test(text.trim())) return 0;
  const m = text.match(/([\d.,]+)\s*([KMB])?\s*views?/i);
  if (!m) return undefined;
  const n = Number(m[1].replace(/,/g, m[2] ? "." : ""));
  if (!Number.isFinite(n)) return undefined;
  return Math.round(n * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] ?? "").toUpperCase() as "K"] ?? 1));
}

type Lockup = {
  contentId?: string;
  contentType?: string;
  metadata?: { lockupMetadataViewModel?: { title?: { content?: string }; metadata?: { contentMetadataViewModel?: { metadataRows?: { metadataParts?: { text?: { content?: string } }[] }[] } } } };
};

/** The channel's latest uploads and its name, read from the HTML of its "videos" page. Empty when the page has no grid. */
export function parseChannelPage(html: string, now = Date.now()): { channel: string; videos: Video[] } {
  const raw = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/)?.[1];
  if (!raw) return { channel: "", videos: [] };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { channel: "", videos: [] };
  }
  const videos: Video[] = [];
  let channel = "";
  const walk = (o: unknown) => {
    if (!o || typeof o !== "object") return;
    const rec = o as Record<string, unknown>;
    const lock = rec.lockupViewModel as Lockup | undefined;
    if (lock?.contentType === "LOCKUP_CONTENT_TYPE_VIDEO" && lock.contentId) {
      const meta = lock.metadata?.lockupMetadataViewModel;
      const parts = (meta?.metadata?.contentMetadataViewModel?.metadataRows ?? []).flatMap((r) => (r.metadataParts ?? []).map((p) => p.text?.content ?? ""));
      const title = meta?.title?.content;
      if (title) {
        videos.push({
          id: lock.contentId,
          title,
          channel: "",
          published: parts.map((p) => ageToDate(p, now)).find(Boolean),
          views: parts.map(viewsToNumber).find((v) => v != null),
        });
      }
      return;
    }
    const cm = rec.channelMetadataRenderer as { title?: string } | undefined;
    if (cm?.title && !channel) channel = cm.title;
    for (const k in rec) walk(rec[k]);
  };
  walk(data);
  return { channel, videos: videos.map((v) => ({ ...v, channel })) };
}
