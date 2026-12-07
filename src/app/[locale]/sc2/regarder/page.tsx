import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { seoMetadata } from "@/core/site/seo";
import { num, type Lang } from "@/i18n/format";
import { parseWatchFilter, WatchFilters, WatchTabs, type WatchFilter } from "@/games/sc2/components/watch-filters";
import { mentionsRace } from "@/games/sc2/youtube/race";
import { sc2LiveStreams } from "@/games/sc2/watch/live";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  return seoMetadata({ path: "/sc2/regarder", locale, title: t("watchTitle"), description: t("watchHint") });
}

async function Streams({ searchParams }: { searchParams: Promise<WatchFilter> }) {
  const filter = parseWatchFilter(await searchParams);
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const all = await sc2LiveStreams();
  if (all === null) return <EmptyState>{t("watchDown")}</EmptyState>;
  const streams = all
    .filter((s) => !filter.lang || s.lang === filter.lang)
    .filter((s) => !filter.race || mentionsRace(`${s.title} ${s.tags.join(" ")}`, filter.race));
  return (
    <>
      <WatchFilters path="/sc2/regarder" filter={filter} />
      {streams.length === 0 ? <EmptyState>{t("watchNone")}</EmptyState> : (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {streams.map((s) => (
        <li key={s.login}>
          <a href={`https://www.twitch.tv/${s.login}`} rel="noopener" className="group block overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-info/60">
            <span className="relative block aspect-video bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- Twitch preview */}
              <img src={s.thumbnail} alt="" loading="lazy" className="size-full object-cover" />
              <span className="absolute top-2 left-2 rounded bg-danger px-1.5 py-0.5 text-[11px] font-bold text-white">{t("live")}</span>
              <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-xs text-white">{t("viewers", { n: num(s.viewers, lang) })}</span>
            </span>
            <span className="block space-y-0.5 px-3.5 py-3">
              <span className="flex items-center gap-1.5 font-semibold">
                {s.name} <span className="rounded bg-muted px-1.5 text-[10px] font-bold text-muted-foreground uppercase">{s.lang}</span>
                <ArrowUpRight className="ml-auto size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </span>
              <span className="line-clamp-2 text-sm text-muted-foreground">{s.title}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
      )}
    </>
  );
}

export default async function Sc2Watch({ searchParams }: PageProps<"/[locale]/sc2/regarder">) {
  const t = await getTranslations("Sc2");
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("watchTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("watchHint")}</p>
      </div>
      <WatchTabs current="live" />
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <Streams searchParams={searchParams as Promise<WatchFilter>} />
      </Suspense>
      <p className="text-xs text-muted-foreground">{t("watchSource")}</p>
    </div>
  );
}
