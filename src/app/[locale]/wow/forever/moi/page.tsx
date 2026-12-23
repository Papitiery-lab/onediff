import { seoMetadata } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { ForeverMine } from "@/games/wow/components/forever-mine";

export async function generateMetadata() {
  const title = (await getTranslations("Nav"))("myProfile");
  return seoMetadata({ path: "/wow/forever/moi", locale: await getLocale(), title, description: title, noindex: true });
}

export default async function Page() {
  const [t, w] = await Promise.all([getTranslations("Nav"), getTranslations("Wow")]);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("myProfile")}</h1>
      <ForeverMine empty={w("foreverMineEmpty")} cta={w("foreverGoSheet")} />
    </div>
  );
}
