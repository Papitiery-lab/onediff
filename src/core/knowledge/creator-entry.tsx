import { ChevronDown } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

export type CreatorEntryData = {
  kind: "build" | "plan" | "counter" | "reflex" | "tip";
  title: string;
  steps?: string[];
  text: string;
  /** YouTube video id. The creator's name is not shown (Martin's choice), the link is. */
  video: string;
  /** ISO date of the video, shown for advice that depends on the meta of the moment. */
  date?: string;
  uncertain?: boolean;
  test?: boolean;
  /** Small reserve under the text (date of the video for prices, difficulty cuts…). */
  notes?: string[];
};

/** First sentence of a tip, cut at about 140 characters: the line shown while the card is folded (the whole text stays in the page). */
export const firstLine = (text: string) => {
  const m = text.match(/^.*?[.!?](?=\s|$)/);
  const line = (m ? m[0] : text).trim();
  return line.length > 140 ? `${line.slice(0, 137).trimEnd()}…` : line;
};

/**
 * One tip learned from a creator's video. Folded on its title, its first line and its tags; a tap opens the steps, the full summary and the
 * link to the video. Everything is in the served HTML (details/summary, no loading on click), so nothing is hidden from search engines
 * (Martin 23/12: no tip disappears, they are only quicker to find). Shared by the games' "what creators say" pages.
 */
export async function CreatorEntry({ e }: { e: CreatorEntryData }) {
  const [t, format] = await Promise.all([getTranslations("CreatorTips"), getFormatter()]);
  return (
    <li data-tip className="rounded-xl border border-border bg-card">
      <details className="group">
        <summary className="flex min-h-10 cursor-pointer list-none items-start gap-2 rounded-xl p-3.5 hover:bg-muted/40 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1 space-y-0.5">
            {(e.title || e.uncertain || e.test) && (
              <span className="flex flex-wrap items-center gap-2 font-medium">
                {e.title}
                {e.uncertain && <span className="rounded-full border border-warning/50 px-2 py-0.5 text-xs font-normal text-warning-text">{t("uncertain")}</span>}
                {e.test && <span className="rounded-full border border-info/50 px-2 py-0.5 text-xs font-normal text-info-text">{t("test")}</span>}
              </span>
            )}
            <span className="line-clamp-1 block text-sm text-muted-foreground group-open:hidden">{firstLine(e.text)}</span>
          </span>
          <ChevronDown aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-1.5 px-3.5 pb-3.5">
          <p className="text-sm text-muted-foreground">{e.text}</p>
          {e.notes?.map((n) => (
            <p key={n} className="text-xs text-warning-text">
              {n}
            </p>
          ))}
          {e.steps && e.steps.length > 0 && (
            <ol className="list-decimal space-y-0.5 pl-5 text-sm">
              {e.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          )}
          {e.date && <p className="text-xs text-muted-foreground">{t("videoDate", { date: format.dateTime(new Date(`${e.date}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" }) })}</p>}
          <a href={`https://youtu.be/${e.video}`} target="_blank" rel="noopener noreferrer" className="video-link">
            ▶ {t("watch")}
          </a>
        </div>
      </details>
    </li>
  );
}
