import type { Video } from "@/games/aoe4/youtube/feed";

/**
 * YouTube answers 503 to the RSS feeds from a datacenter address (the VPS), while the channel's public page still loads.
 * This reads that page ("/channel/<id>/videos", asked in English): the video grid is in the `ytInitialData` script.
 * The page gives "11 hours ago" and "8.8K views", not exact dates and counts: the date is estimated, which is enough
 * to sort and to show "il y a 2 jours". Shorts are not in the grid with the same shape, so they are left out.
 */
const UNIT_MS: Record<string, number> = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2629800000, year: 31557600000 };
// YouTube sometimes answers in the language of the server's country whatever is asked (the VPS is in France): the ages of
// the four languages it may pick are read, or every video came out undated and one channel filled "Dernières sorties" (23/12).
const UNITS: [RegExp, keyof typeof UNIT_MS][] = [
  [/^(second|seconde|segundo|sekunde|s$)/i, "second"], [/^(minut|min$)/i, "minute"], [/^(hour|heure|hora|stunde|hr?s?$|std$)/i, "hour"],
  [/^(day|jour|d[ií]a|tag|[dj]$)/i, "day"], [/^(week|semaine|semana|woche|sem$|wk?s?$)/i, "week"], [/^(month|mois|mes|monat|mo$|m$)/i, "month"], [/^(year|an|a[ñn]o|jahr|yr?s?$)/i, "year"],
];

/** "2 days ago", "il y a 2 jours", "hace 2 días", "vor 2 Tagen" → the ISO date that long before `now`; undefined when the text is not an age. */
export function ageToDate(text: string | undefined, now: number): string | undefined {
  if (!text || !/\bago\b|il y a|\bhace\b|\bvor\b/i.test(text)) return undefined;
  // The first number followed by a time unit: a longer text ("9,300 views 2 days ago") has other numbers before it.
  for (const m of text.matchAll(/(\d+)\s*([\p{L}]+)/gu)) {
    const unit = UNITS.find(([re]) => re.test(m[2]))?.[1];
    if (unit) return new Date(now - Number(m[1]) * UNIT_MS[unit]).toISOString();
  }
  return undefined;
}

/** "8.8K views", "1,234 views", "2M views", "No views", "8,8 k vues", "1 234 vues", "2 M de vues" → a number. */
export function viewsToNumber(text: string | undefined): number | undefined {
  if (!text) return undefined;
  if (/^(no views|aucune vue)/i.test(text.trim())) return 0;
  // The card now writes "13 k" alone and keeps the word in its spoken label ("13 mille vues", "13 thousand views").
  const spoken = text.match(/([\d.,]+)\s*(mille|thousand|millions?|milliards?|billions?)\s*(?:de\s+)?(?:vues?|views?)/i);
  if (spoken) {
    const n = Number(spoken[1].replace(",", "."));
    const by = /^(mille|thousand)/i.test(spoken[2]) ? 1e3 : /^million/i.test(spoken[2]) ? 1e6 : 1e9;
    return Number.isFinite(n) ? Math.round(n * by) : undefined;
  }
  const bare = text.trim().match(/^([\d.,]+)\s*(k|M|Md|B)$/i);
  if (bare) {
    const n = Number(bare[1].replace(",", "."));
    const by = { k: 1e3, m: 1e6, md: 1e9, b: 1e9 }[bare[2].toLowerCase() as "k"];
    return Number.isFinite(n) ? Math.round(n * by) : undefined;
  }
  const en = text.match(/([\d.,]+)\s*([KMB])?\s*views?/i);
  if (en) {
    const n = Number(en[1].replace(/,/g, en[2] ? "." : ""));
    if (!Number.isFinite(n)) return undefined;
    return Math.round(n * ({ K: 1e3, M: 1e6, B: 1e9 }[(en[2] ?? "").toUpperCase() as "K"] ?? 1));
  }
  // French: a comma for decimals, spaces between thousands, "k", "M" or "Md" before "vues".
  const fr = text.match(/([\d\s\u00a0\u202f.,]+?)\s*(k|M|Md)?\s*(?:de\s+)?vues?/i);
  if (!fr) return undefined;
  const n = Number(fr[1].replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
  if (!Number.isFinite(n)) return undefined;
  return Math.round(n * ({ k: 1e3, m: 1e6, md: 1e9 }[(fr[2] ?? "").toLowerCase() as "k"] ?? 1));
}

type Lockup = {
  contentId?: string;
  contentType?: string;
  metadata?: { lockupMetadataViewModel?: { title?: { content?: string }; metadata?: { contentMetadataViewModel?: { metadataRows?: { metadataParts?: { text?: { content?: string }; accessibilityLabel?: string }[] }[] } } } };
};

/** Every text found in a piece of the page, links and ids left out. */
function textsOf(o: unknown, out: string[] = []): string[] {
  if (typeof o === "string") {
    if (/\s/.test(o) && !o.startsWith("http")) out.push(o);
  } else if (o && typeof o === "object") for (const k in o as Record<string, unknown>) textsOf((o as Record<string, unknown>)[k], out);
  return out;
}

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
      const parts = (meta?.metadata?.contentMetadataViewModel?.metadataRows ?? []).flatMap((r) => (r.metadataParts ?? []).flatMap((p) => [p.accessibilityLabel ?? "", p.text?.content ?? ""]));
      const title = meta?.title?.content;
      // YouTube moves these two texts around: when the usual place is empty, every other short text of the card is tried
      // (shortest first, the title left out), or the card came out with no date and no views (23/12).
      const loose = parts.some(Boolean) ? [] : textsOf(lock).filter((t) => t !== title && t.length <= 200).sort((x, y) => x.length - y.length);
      if (title) {
        videos.push({
          id: lock.contentId,
          title,
          channel: "",
          published: parts.map((p) => ageToDate(p, now)).find(Boolean) ?? loose.map((p) => ageToDate(p, now)).find(Boolean),
          views: parts.map(viewsToNumber).find((v) => v != null) ?? loose.map(viewsToNumber).find((v) => v != null),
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
