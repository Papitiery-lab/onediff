import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/equipement", (await getTranslations("WowAdvice"))("gearTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <SavoirTopicList version="forever" topic="gear" title={t("gearTitle")} intro={t("gearIntro")} searchParams={searchParams} />
    </Suspense>
  );
}
