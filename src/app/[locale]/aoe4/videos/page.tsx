import { EmptyState } from "@/components/common/empty-state";
import { VideosTabs } from "@/games/aoe4/components/videos-tabs";
import { seoPage } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { civCodeLabel } from "@/games/aoe4/aoe4guides/civs";
import { aoe4Videos } from "@/games/aoe4/youtube/client";
import { CHANNELS } from "@/games/aoe4/youtube/channels";
import { latest, mostViewed, youtubeId, type Video } from "@/games/aoe4/youtube/feed";
import { isTierListVideo, videoMentionsCiv } from "@/games/aoe4/youtube/civ-match";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { CIV_IDS, civLabel } from "@/games/aoe4/aoe4world/labels";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { CategoryFilter } from "@/components/common/category-filter";
import { isCategory } from "@/core/youtube/categories";
import { PageSources } from "@/components/common/page-sources";
import { cn } from "@/lib/utils";
import { compact, shortDate, type Lang } from "@/i18n/format";

export const generateMetadata = () => seoPage("videos", "/aoe4/videos");

const LANGS = ["fr", "en", "es"] as const;
type VideoLang = (typeof LANGS)[number];
const isVideoLang = (v: unknown): v is VideoLang => LANGS.includes(v as VideoLang);

const GRID = "grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4";

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[26px] font-bold tracking-tight">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

async function ChannelVideos({ searchParams }: { searchParams: Promise<{ langue?: string; civ?: string; tier?: string; tri?: string; categorie?: string }> }) {
  const { langue, civ: civParam, tier: tierParam, tri, categorie } = await searchParams;
  const category = isCategory(categorie) ? categorie : undefined;
  const order = tri === "ancien" ? "ancien" : "recent";
  const tier = tierParam === "1";
  const civ = civParam && CIV_IDS.includes(civParam) ? civParam : undefined;
  const only = isVideoLang(langue) ? langue : undefined;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Videos");
  const all = await aoe4Videos();
  const byLang = only ? all.filter((v) => v.lang === only) : all;
  const byCiv = civ ? byLang.filter((v) => videoMentionsCiv(v, civ)) : byLang;
  const byTier = tier ? byCiv.filter(isTierListVideo) : byCiv;
  const videos = category ? byTier.filter((v) => v.category === category) : byTier;
  const href = (l?: string, c?: string, tl = tier) => {
    const q = new URLSearchParams();
    if (l) q.set("langue", l);
    if (c) q.set("civ", c);
    if (tl) q.set("tier", "1");
    if (category) q.set("categorie", category);
    if (order === "ancien") q.set("tri", "ancien");
    return q.size ? `/aoe4/videos?${q}` : "/aoe4/videos";
  };
  const meta = (v: Video) =>
    [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");

  const recent = order === "ancien" ? [...latest(videos, 1000)].reverse().slice(0, 12) : latest(videos, 12);
  // The window ends at the newest upload, so the list follows the hourly feeds without reading the clock.
  const newest = latest(all, 1)[0]?.published;
  const popular = newest ? mostViewed(videos, 8, Date.parse(newest)) : [];

  return (
    <>
      <nav aria-label={t("langFilter")} className="flex flex-wrap gap-2">
        {[undefined, ...LANGS].map((l) => (
          <Link
            key={l ?? "all"}
            href={href(l, civ)}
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
        <Link
          href={href(only, civ, !tier)}
          scroll={false}
          aria-pressed={tier}
          className={cn(
            "rounded-lg border px-3 py-1.5 text-sm transition-colors",
            tier ? "border-info bg-info-surface font-semibold text-info-text" : "border-border text-muted-foreground hover:border-info/60 hover:text-foreground",
          )}
        >
          {t("tierListOnly")}
        </Link>
      </nav>

      <CategoryFilter path="/aoe4/videos" keep={{ langue: only, civ, tier: tier ? "1" : undefined, tri: order === "ancien" ? "ancien" : undefined }} current={category} />

      <nav aria-label={t("sort")} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">{t("sort")}</span>
        {(["recent", "ancien"] as const).map((o) => {
          const q = new URLSearchParams();
          if (only) q.set("langue", only);
          if (civ) q.set("civ", civ);
          if (tier) q.set("tier", "1");
          if (category) q.set("categorie", category);
          if (o === "ancien") q.set("tri", "ancien");
          return (
            <Link
              key={o}
              href={q.size ? `/aoe4/videos?${q}` : "/aoe4/videos"}
              scroll={false}
              aria-current={o === order ? "page" : undefined}
              className={cn(
                "rounded-lg border px-3 py-1.5 transition-colors",
                o === order ? "border-info bg-info-surface font-semibold text-info-text" : "border-border text-muted-foreground hover:border-info/60 hover:text-foreground",
              )}
            >
              {t(o === "recent" ? "sortRecent" : "sortOldest")}
            </Link>
          );
        })}
      </nav>

      <CivPicker
        label={t("civFilter")}
        all={{ label: t("allCivs"), href: href(only), active: !civ }}
        choices={CIV_IDS.map((id) => ({ key: id, slug: id, label: civLabel(id, lang), href: href(only, id), active: id === civ }))}
      />

      {all.length === 0 ? (
        <EmptyState>{t("youtubeDown")}</EmptyState>
      ) : (
        <>
          <Section title={t("latest")}>
            {recent.length ? (
              <div className={GRID}>
                {recent.map((v) => (
                  <VideoCard key={v.id} video={v} meta={meta(v)} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{civ ? t("noneCiv", { civ: civLabel(civ, lang) }) : t("none")}</p>
            )}
          </Section>
          {popular.length > 0 && (
            <Section title={t("popular")} hint={t("popularHint")}>
              <div className={GRID}>
                {popular.map((v, i) => (
                  <VideoCard key={v.id} video={v} meta={meta(v)} badge={`#${i + 1}`} />
                ))}
              </div>
            </Section>
          )}
        </>
      )}
    </>
  );
}

async function BuildVideos() {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Videos");
  const builds = (await listBuildsWide().catch(() => [])).flatMap((b) => {
    const id = youtubeId(b.video);
    return id ? [{ b, video: { id, title: b.title, channel: b.creatorName ?? b.author ?? "" } satisfies Video }] : [];
  });
  if (builds.length === 0) return null;
  return (
    <Section title={t("builds")} hint={t("buildsHint")}>
      <div className={GRID}>
        {builds.slice(0, 12).map(({ b, video }) => (
          <VideoCard key={b.id} video={video} page={`/aoe4/builds/${b.id}`} meta={[civCodeLabel(b.civ, lang), video.channel].filter(Boolean).join(" · ")} />
        ))}
      </div>
      <Link href="/aoe4/builds" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("allBuilds")}
      </Link>
    </Section>
  );
}

export default async function VideosPage({ searchParams }: PageProps<"/[locale]/aoe4/videos">) {
  const t = await getTranslations("Aoe4Videos");
  return (
    <div className="space-y-12">
      <header className="space-y-2">
        <VideosTabs current="videos" />
        <h1>{t("title")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("intro")}</p>
        <PageSources>
          {t("source", { channels: CHANNELS.map((c) => c.name).join(", ") })}
        </PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <ChannelVideos searchParams={searchParams as Promise<{ langue?: string; civ?: string; tier?: string; tri?: string; categorie?: string }>} />
      </Suspense>
      <Suspense fallback={null}>
        <BuildVideos />
      </Suspense>
    </div>
  );
}
