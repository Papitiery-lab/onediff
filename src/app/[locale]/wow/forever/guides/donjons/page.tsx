import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/donjons", (await getTranslations("WowAdvice"))("dungeonTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return <SavoirTopicList version="forever" topic="dungeon" title={t("dungeonTitle")} intro={t("dungeonIntro")} searchParams={searchParams} />;
}
