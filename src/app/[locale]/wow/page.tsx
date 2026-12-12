import { Suspense } from "react";
import { GameDayTip, CreatorOpinions } from "@/core/tips/creator-tips";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { compact, shortDate, type Lang } from "@/i18n/format";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest } from "@/games/aoe4/youtube/feed";
import { wowVideos } from "@/games/wow/youtube/client";
import { wowTournaments } from "@/esport/liquipedia/client";
import { getAffixes } from "@/games/wow/raiderio";
import { DEFAULT_GOAL } from "@/games/wow/model";
import { ClassCards } from "@/games/wow/components/class-cards";
import { CharacterSearch, WowSources, WowTournamentList } from "@/games/wow/components/wow-parts";

export const generateMetadata = () => seoPage("wow", "/wow");

const CARD = "rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card";

function Head({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-[26px] font-bold tracking-tight">{title}</h2>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-brand-text hover:underline">
        {more} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

async function VideosPreview() {
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const all = await wowVideos();
  const mine = all.filter((v) => v.lang === lang);
  const videos = latest(mine.length >= 4 ? mine : all, 4);
  if (videos.length === 0) return null;
  return (
    <section>
      <Head title={t("videosTitle")} href="/wow/videos" more={t("seeVideos")} />
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 lg:grid-cols-4">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} meta={[v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ")} />
        ))}
      </div>
    </section>
  );
}

async function Tournaments() {
  const t = await getTranslations("Wow");
  const data = await wowTournaments();
  if (!data) return <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>;
  const list = [...data.ongoing, ...data.upcoming].slice(0, 4);
  return <WowTournamentList list={list.length ? list : data.finished.slice(0, 4)} empty={t("noUpcoming")} />;
}

async function Affixes() {
  const t = await getTranslations("Wow");
  const data = await getAffixes("eu", (await getTranslations("Wow"))("apiLocale"));
  if (!data || data.affixes.length === 0) return <p className="text-sm text-muted-foreground">{t("affixesDown")}</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {data.affixes.map((a) => (
        <li key={a.id} title={a.description} className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium">
          {a.name}
        </li>
      ))}
    </ul>
  );
}

export default async function WowHome() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-14">
      <section data-big-search className="relative isolate pt-6 text-center sm:pt-10">
        <HeroBackdrop game="/wow" />
        <h1 className="hero-title mb-6 text-4xl font-extrabold tracking-tight sm:text-[52px]">{t("title")}</h1>
        <CharacterSearch />
      </section>

      <section>
        <h2 className="mb-1 text-[26px] font-bold tracking-tight">{t("classesTitle")}</h2>
        <p className="mb-4 text-sm text-muted-foreground">{t("classesIntro")}</p>
        <ClassCards />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className={`${CARD} px-5 pt-5 pb-3`}>
          <Head title={t("tournaments")} href="/wow/esport" more={t("seeTournaments")} />
          <Suspense fallback={null}>
            <Tournaments />
          </Suspense>
        </div>
        <div className={`${CARD} flex flex-col justify-between gap-4 p-5`}>
          <h2 className="text-[26px] font-bold tracking-tight">{t("goalTitle", { goal: DEFAULT_GOAL })}</h2>
          <p className="text-sm text-muted-foreground">{t("goalText")}</p>
          <Suspense fallback={null}>
            <Affixes />
          </Suspense>
          <Link href="/wow/mythique-plus" className="text-sm font-medium text-brand-text hover:underline">
            {t("seeMythic")}
          </Link>
        </div>
      </section>

      <Suspense fallback={<div className="h-36 animate-pulse rounded-xl bg-muted/60" />}>
        <GameDayTip game="wow" tags={["retail"]} />
      </Suspense>

      <Suspense fallback={null}>
        <VideosPreview />
      </Suspense>

      <WowSources />
    </div>
  );
}
