import { Suspense } from "react";
import { ForeverGuideVideos } from "@/games/wow/components/forever-guide-videos";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { ProfessionTips } from "@/games/wow/components/forever-tips-groups";
import { professionOf } from "@/games/wow/forever-encounters";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/or-metiers", (await getTranslations("WowAdvice"))("economyTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return (
    <div className="space-y-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <ProfessionTips searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <SavoirTopicList version="forever" topic="economy" title={t("economyTitle")} intro={t("economyIntro")} searchParams={searchParams} exclude={(e) => professionOf(e) !== null} translatedOnly />
      </Suspense>
      <Suspense fallback={null}>
        <ForeverGuideVideos topic="economy" limit={8} />
      </Suspense>
    </div>
  );
}
