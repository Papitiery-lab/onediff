import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/niveau", (await getTranslations("WowAdvice"))("levelingTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return <SavoirTopicList version="forever" topic="leveling" title={t("levelingTitle")} intro={t("levelingIntro")} searchParams={searchParams} />;
}
