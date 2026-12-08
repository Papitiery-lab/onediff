import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { seoMetadata } from "@/core/site/seo";
import { compact, shortDate, type Lang } from "@/i18n/format";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest, mostViewed, type Video } from "@/games/aoe4/youtube/feed";
import { isTierListVideo } from "@/games/aoe4/youtube/civ-match";
import { parseWatchFilter, WatchFilters, WatchTabs, type WatchFilter } from "@/games/sc2/components/watch-filters";
import { mentionsRace } from "@/games/sc2/youtube/race";
import { sc2Videos } from "@/games/sc2/youtube/client";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  return seoMetadata({ path: "/sc2/videos", locale, title: t("videosTitle"), description: t("videosHint") });
}

const GRID = "grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4";

async function List({ searchParams }: { searchParams: Promise<WatchFilter> }) {
  const filter = parseWatchFilter(await searchParams);
  const [t, lang, all] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>, sc2Videos()]);
  const videos = all
    .filter((v) => !filter.lang || v.lang === filter.lang)
    .filter((v) => !filter.race || mentionsRace(`${v.title} ${v.description ?? ""}`, filter.race))
    .filter((v) => !filter.tier || isTierListVideo(v))
    .filter((v) => !filter.category || v.category === filter.category);
  const meta = (v: Video) => [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");
  const newest = latest(all, 1)[0]?.published;
  const popular = newest ? mostViewed(videos, 8, Date.parse(newest)) : [];
  return (
    <>
      <WatchFilters path="/sc2/videos" filter={filter} withTier />
      {all.length === 0 ? (
        <EmptyState>{t("youtubeDown")}</EmptyState>
      ) : videos.length === 0 ? (
        <EmptyState>{t("noVideos")}</EmptyState>
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="text-[26px] font-bold tracking-tight">{t("latestVideos")}</h2>
            <div className={GRID}>
              {latest(videos, 12).map((v) => (
                <VideoCard key={v.id} video={v} meta={meta(v)} />
              ))}
            </div>
          </section>
          {popular.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-[26px] font-bold tracking-tight">{t("popularVideos")}</h2>
              <div className={GRID}>
                {popular.map((v, i) => (
                  <VideoCard key={v.id} video={v} meta={meta(v)} badge={`#${i + 1}`} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

export default async function Sc2Videos({ searchParams }: PageProps<"/[locale]/sc2/videos">) {
  const t = await getTranslations("Sc2");
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("videosTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("videosHint")}</p>
      </div>
      <WatchTabs current="videos" />
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <List searchParams={searchParams as Promise<WatchFilter>} />
      </Suspense>
    </div>
  );
}
