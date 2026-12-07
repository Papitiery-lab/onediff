import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { PageSources } from "@/components/common/page-sources";
import { seoPage } from "@/core/site/seo";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest, mostViewed, type Video } from "@/games/aoe4/youtube/feed";
import { LOL_CHANNELS } from "@/games/lol/youtube/channels";
import { lolVideos } from "@/games/lol/youtube/client";
import { isTopic, TOPICS, topicsOf } from "@/games/lol/youtube/topics";
import { compact, shortDate, type Lang } from "@/i18n/format";

export const generateMetadata = () => seoPage("lolVideos", "/lol/videos");

const PATH = "/lol/videos";
const LANGS = ["fr", "en"] as const;
const GRID = "grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4";
type Search = { langue?: string; theme?: string };

async function Videos({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const only = LANGS.find((l) => l === sp.langue);
  const topic = isTopic(sp.theme) ? sp.theme : undefined;
  const [t, lang] = await Promise.all([getTranslations("LolVideos"), getLocale() as Promise<Lang>]);
  const all = await lolVideos();
  const videos = all.filter((v) => (!only || v.lang === only) && (!topic || topicsOf(v.title).includes(topic)));
  const meta = (v: Video) =>
    [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");
  const newest = latest(all, 1)[0]?.published;
  const popular = newest ? mostViewed(videos, 8, Date.parse(newest)) : [];
  const keep = { langue: only, theme: topic };

  return (
    <>
      <div className="space-y-1">
        <FilterLinks
          label={t("langFilter")}
          current={only ?? "all"}
          items={[
            { value: "all", label: t("lang", { l: "all" }), href: withParams(PATH, keep, { langue: undefined }) },
            ...LANGS.map((l) => ({ value: l, label: t("lang", { l }), href: withParams(PATH, keep, { langue: l }) })),
          ]}
        />
        <FilterLinks
          label={t("topicFilter")}
          current={topic ?? "all"}
          items={[
            { value: "all", label: t("topic.all"), href: withParams(PATH, keep, { theme: undefined }) },
            ...TOPICS.map((x) => ({ value: x, label: t(`topic.${x}`), href: withParams(PATH, keep, { theme: x }) })),
          ]}
        />
      </div>
      {all.length === 0 ? (
        <EmptyState>{t("unavailable")}</EmptyState>
      ) : videos.length === 0 ? (
        <EmptyState>{t("empty")}</EmptyState>
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="text-[26px] font-bold tracking-tight">{t("latest")}</h2>
            <div className={GRID}>
              {latest(videos, 12).map((v) => (
                <VideoCard key={v.id} video={v} meta={meta(v)} />
              ))}
            </div>
          </section>
          {popular.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-[26px] font-bold tracking-tight">{t("popular")}</h2>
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

export default async function LolVideos({ searchParams }: PageProps<"/[locale]/lol/videos">) {
  const t = await getTranslations("LolVideos");
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <PageSources>{t("source", { channels: LOL_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Videos searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </div>
  );
}
