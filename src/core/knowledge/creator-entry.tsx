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

/** One tip learned from a creator's video: title, steps, the short summary and a link to the video. Shared by the games' "what creators say" pages. */
export async function CreatorEntry({ e }: { e: CreatorEntryData }) {
  const [t, format] = await Promise.all([getTranslations("CreatorTips"), getFormatter()]);
  return (
    <li className="space-y-1.5 rounded-xl border border-border bg-card p-3.5">
      <p className="flex flex-wrap items-center gap-2 font-medium empty:hidden">
        {e.title}
        {e.uncertain && <span className="rounded-full border border-warning/50 px-2 py-0.5 text-xs font-normal text-warning-text">{t("uncertain")}</span>}
        {e.test && <span className="rounded-full border border-info/50 px-2 py-0.5 text-xs font-normal text-info-text">{t("test")}</span>}
      </p>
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
      <a href={`https://youtu.be/${e.video}`} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-medium text-info-text hover:underline">
        ▶ {t("watch")}
      </a>
    </li>
  );
}
