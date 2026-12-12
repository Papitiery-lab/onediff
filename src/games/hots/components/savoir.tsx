import { getLocale, getTranslations } from "next-intl/server";
import { SAVOIR, isUncertain, type SavoirLine } from "@/games/hots/model";

/** "▶ HotS_Fox" links to the source videos, so every tip can be checked and the creators get the views. */
export function VideoLinks({ ids }: { ids: string[] }) {
  return (
    <span className="ml-1 inline-flex flex-wrap gap-x-2">
      {ids.map((id) => (
        <a key={id} href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener" className="text-sm font-medium whitespace-nowrap text-info-text underline-offset-2 hover:underline">
          ▶ {SAVOIR.videos[id] ?? "YouTube"}
        </a>
      ))}
    </span>
  );
}

export async function SavoirList({ lines }: { lines: SavoirLine[] }) {
  const t = await getTranslations("Hots");
  return (
    <ul className="space-y-2.5">
      {lines.map((l, i) => (
        <li key={i} className={`text-base leading-relaxed ${l.sub ? "ml-5 list-[circle]" : "list-disc"} ml-5`}>
          {l.t}
          {isUncertain(l.t) && <span className="ml-2 rounded bg-brand/15 px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-brand-text">{t("recheck")}</span>}
          <VideoLinks ids={l.v} />
        </li>
      ))}
    </ul>
  );
}

/** Creator tips of one hero: what to do with it, and how to play against it. */
export async function HeroSavoir({ slug }: { slug: string }) {
  const [t, locale] = await Promise.all([getTranslations("Hots"), getLocale()]);
  const s = SAVOIR.heroes[slug];
  if (!s || (!s.lines.length && !s.counters.length)) return null;
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("savoirTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("savoirHint")}
          {locale === "en" && ` ${t("savoirFrOnly")}`}
        </p>
        {s.note && <p className="mt-1 text-sm text-muted-foreground">{t("savoirNote", { note: s.note })}</p>}
      </div>
      {s.lines.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <SavoirList lines={s.lines} />
        </div>
      )}
      {s.counters.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-2 font-semibold">{t("counterTitle")}</h3>
          <SavoirList lines={s.counters} />
        </div>
      )}
    </section>
  );
}
