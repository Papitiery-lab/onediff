import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { SavoirIndex } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/conseils", (await getTranslations("WowAdvice"))("foreverTitle"));
}

export default function Page() {
  return <SavoirIndex version="forever" />;
}
