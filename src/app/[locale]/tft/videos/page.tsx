import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { PageSources } from "@/components/common/page-sources";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest, mostViewed, type Video } from "@/games/aoe4/youtube/feed";
import { TFT_CHANNELS } from "@/games/tft/youtube/channels";
import { tftVideos } from "@/games/tft/youtube/client";
import { compact, shortDate, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  return { title: (await getTranslations("Tft"))("videosTitle") };
}

const LANGS = ["fr", "en"] as const;
const GRID = "grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4";

async function Videos({ searchParams }: { searchParams: Promise<{ langue?: string }> }) {
  const { langue } = await searchParams;
  const only = LANGS.find((l) => l === langue);
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const all = await tftVideos();
  const videos = only ? all.filter((v) => v.lang === only) : all;
  const meta = (v: Video) => [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");
  const newest = latest(all, 1)[0]?.published;
  const popular = newest ? mostViewed(videos, 8, Date.parse(newest)) : [];
  return (
    <>
      <nav aria-label={t("langFilter")} className="flex flex-wrap gap-2">
        {[undefined, ...LANGS].map((l) => (
          <Link
            key={l ?? "all"}
            href={l ? `/tft/videos?langue=${l}` : "/tft/videos"}
            scroll={false}
            aria-current={l === only ? "page" : undefined}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm transition-colors",
              l === only ? "border-info bg-info-surface font-semibold text-info-text" : "border-border text-muted-foreground hover:border-info/60 hover:text-foreground",
            )}
          >
            {t("lang", { l: l ?? "all" })}
          </Link>
        ))}
      </nav>
      {all.length === 0 ? (
        <EmptyState>{t("youtubeDown")}</EmptyState>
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

export default async function TftVideos({ searchParams }: PageProps<"/[locale]/tft/videos">) {
  const t = await getTranslations("Tft");
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("videosTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("videosIntro")}</p>
        <PageSources>{t("sourceYoutube", { channels: TFT_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Videos searchParams={searchParams as Promise<{ langue?: string }>} />
      </Suspense>
    </div>
  );
}
