import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { intlLocale, type Lang } from "@/i18n/format";
import { PageBand } from "@/components/common/page-band";
import { GameVideos, type VideoSearch } from "@/components/common/game-videos";
import { ShowMore } from "@/components/common/show-more";
import { PageSources } from "@/components/common/page-sources";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { DOFUS_CHANNELS } from "@/games/dofus/youtube/channels";
import { dofusVideos } from "@/games/dofus/youtube/client";
import { classesOf } from "@/games/dofus/youtube/classes";
import { dofusSeo } from "@/games/dofus/seo";
import classes from "@/games/dofus/data/classes.json";
import picks from "@/games/dofus/data/video-picks.json";
import type { ClassInfo } from "@/games/dofus/model";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/videos", t("videosTitle"), t("videosSeo"));
}

type Pick = { id: string; title: string; channel: string; published: string; views?: number; cls: string; tag: "top1" | "air" };

/** Hand-picked series: "Dans la tête du TOP 1" (one class per episode) and the Sacrieur Air videos. They follow the class filter. */
async function Picks({ searchParams }: { searchParams: Promise<VideoSearch> }) {
  const d = await getTranslations("Dofus");
  const lang = (await getLocale()) as Lang;
  const sp = await searchParams;
  const list = (picks as Pick[]).filter((p) => !sp.classe || p.cls === sp.classe);
  if (list.length === 0) return null;
  const meta = (p: Pick) => [p.channel, new Date(p.published).toLocaleDateString(intlLocale(lang), { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" })].join(" · ");
  const block = (tag: Pick["tag"], title: string, hint: string) => {
    const l = list.filter((p) => p.tag === tag);
    if (l.length === 0) return null;
    return (
      <section className="space-y-3">
        <div>
          <h2 className="text-[26px] font-bold tracking-tight">{title}</h2>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
        <ShowMore
          initial={3}
          step={9}
          kind="items"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          items={l.map((p) => (
            <VideoCard key={p.id} video={{ id: p.id, title: p.title, channel: p.channel, published: p.published, views: p.views, lang: "fr" }} meta={meta(p)} />
          ))}
        />
      </section>
    );
  };
  return (
    <>
      {block("air", d("picksAir"), d("picksAirHint"))}
      {block("top1", d("picksTop1"), d("picksTop1Hint"))}
    </>
  );
}

export default async function DofusVideos({ searchParams }: PageProps<"/[locale]/dofus/videos">) {
  const t = await getTranslations("GameVideos");
  const d = await getTranslations("Dofus");
  const lang = (await getLocale()) === "en" ? "e" : "n";
  const items = (classes as unknown as ClassInfo[]).map((c) => ({ value: c.s, label: c[lang] }));
  return (
    <div className="space-y-8">
      <header>
        <PageBand tone="dofus" title={d("videosTitle")} text={d("videosBand")} />
        <PageSources>{t("source", { channels: DOFUS_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Picks searchParams={searchParams as Promise<VideoSearch>} />
        <GameVideos path="/dofus/videos" videos={dofusVideos} searchParams={searchParams as Promise<VideoSearch>} classFilter={{ label: d("videosClass"), all: d("videosAllClasses"), items, of: classesOf }} />
      </Suspense>
    </div>
  );
}
