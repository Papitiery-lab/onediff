import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";

export async function generateMetadata() {
  return autoSeo("/wow/forever/meta", (await getTranslations("ComingSoon"))("pages.wowForeverMeta"));
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("foreverSoonPve")}</h1>
      <EmptyState>{t("foreverSoonText")}</EmptyState>
      <Link href="/wow/forever/personnage" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("foreverGoSheet")}
      </Link>
    </div>
  );
}
