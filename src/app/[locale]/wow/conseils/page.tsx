import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { SavoirIndex } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/conseils", (await getTranslations("WowAdvice"))("title"));
}

export default function Page() {
  return <SavoirIndex version="retail" />;
}
