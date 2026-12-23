import { Suspense } from "react";
import { ForeverGuideVideos } from "@/games/wow/components/forever-guide-videos";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { LevelingGuide } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/niveau", (await getTranslations("WowAdvice"))("levelingTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return (
    <div className="space-y-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <LevelingGuide version="forever" title={t("levelingTitle")} intro={t("levelingIntro")} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <ForeverGuideVideos topic="leveling" limit={8} />
      </Suspense>
    </div>
  );
}
