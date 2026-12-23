import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/or-metiers", (await getTranslations("WowAdvice"))("economyTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return <SavoirTopicList version="forever" topic="economy" title={t("economyTitle")} intro={t("economyIntro")} searchParams={searchParams} />;
}
