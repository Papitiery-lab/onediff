import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { EncounterTips } from "@/games/wow/components/forever-tips-groups";
import { isEncounterTip } from "@/games/wow/forever-encounters";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/donjons", (await getTranslations("WowAdvice"))("dungeonTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return (
    <div className="space-y-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <SavoirTopicList version="forever" topic="dungeon" title={t("dungeonTitle")} intro={t("dungeonIntro")} searchParams={searchParams} exclude={isEncounterTip} translatedOnly />
      </Suspense>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <EncounterTips kind="dungeon" />
      </Suspense>
    </div>
  );
}
