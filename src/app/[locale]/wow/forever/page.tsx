import { SectionTitle } from "@/components/common/section-title";
import { GameHero } from "@/components/common/game-hero";
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FavoriteList } from "@/games/wow/components/favorites";
import { ForeverHistory } from "@/games/wow/components/forever-input";
import { ForeverVideos, hasForeverVideos } from "@/games/wow/components/forever-videos";
import { CharacterSearch, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/forever", (await getTranslations("Wow"))("foreverHomeTitle"));
}

const TOPICS = ["dungeons", "raids", "pvp"] as const;

async function VideosBlock() {
  const [t, any] = await Promise.all([getTranslations("Wow"), hasForeverVideos([...TOPICS])]);
  if (!any) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <SectionTitle>{t("foreverVideosTitle")}</SectionTitle>
        <Link href="/wow/forever/guides" className="text-sm font-medium text-brand-text hover:underline">{t("foreverVideosAll")}</Link>
      </div>
      <ForeverVideos topics={[...TOPICS]} limit={4} hideEmpty />
    </section>
  );
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <GameHero game="/wow" title={t("foreverHomeTitle")} lead={t("foreverHomeIntro")}>
        <CharacterSearch forever />
      </GameHero>
      <FavoriteList only="/wow/forever/" />
      <ForeverHistory title={t("foreverRecent")} empty={t("foreverHistoryEmpty")} />
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/60" />}>
        <VideosBlock />
      </Suspense>
      <p className="text-sm text-muted-foreground">{t("foreverWarn")}</p>
      <WowSources />
    </div>
  );
}
