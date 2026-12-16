import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { findVideo, isVideoId } from "@/core/youtube/all-videos";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { watchUrl } from "@/games/aoe4/youtube/feed";
import { compact, shortDate, type Lang } from "@/i18n/format";

export async function generateMetadata({ params }: PageProps<"/[locale]/lecteur/[id]">) {
  const [{ id }, locale, t] = await Promise.all([params, getLocale(), getTranslations("VideoPlayer")]);
  return seoMetadata({ path: `/lecteur/${id}`, locale, title: t("title"), description: t("description"), noindex: true });
}

async function Player({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const t0 = Number(typeof query.t === "string" ? query.t : 0);
  const start = Number.isInteger(t0) && t0 > 0 ? `&start=${t0}` : "";
  if (!isVideoId(id)) notFound();
  const [t, lang, { video, related }] = await Promise.all([getTranslations("VideoPlayer"), getLocale() as Promise<Lang>, findVideo(id)]);
  const meta = (v: NonNullable<typeof video>) =>
    [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-3">
        <div className="aspect-video overflow-hidden rounded-xl border border-border bg-black">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${start}`}
            title={video?.title ?? t("title")}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="size-full"
          />
        </div>
        {video && (
          <div className="space-y-1">
            <h1 className="text-xl leading-snug font-semibold sm:text-2xl">{video.title}</h1>
            <p className="text-sm text-muted-foreground">{meta(video)}</p>
          </div>
        )}
        <a href={watchUrl(id)} target="_blank" rel="noopener noreferrer" data-direct className="inline-flex items-center gap-1.5 text-sm text-brand-text hover:underline">
          {t("onYoutube")}
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
      {related.length > 0 && (
        <aside className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">{t("related")}</h2>
          <div className="grid grid-cols-2 gap-x-2 gap-y-4 lg:grid-cols-1">
            {related.map((v) => (
              <VideoCard key={v.id} video={v} meta={meta(v)} page={`/lecteur/${v.id}`} sameTab />
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}

export default function LecteurPage({ params, searchParams }: PageProps<"/[locale]/lecteur/[id]">) {
  return (
    <Suspense fallback={<div className="aspect-video max-w-4xl animate-pulse rounded-xl bg-muted" />}>
      <Player params={params} searchParams={searchParams} />
    </Suspense>
  );
}
