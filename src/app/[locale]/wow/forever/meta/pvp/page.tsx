import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";

export async function generateMetadata() {
  return autoSeo("/wow/forever/meta/pvp", (await getTranslations("Wow"))("foreverSoonPvp"));
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("foreverSoonPvp")}</h1>
      <EmptyState>{t("foreverSoonText")}</EmptyState>
      <Link href="/wow/forever/personnage" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("foreverGoSheet")}
      </Link>
    </div>
  );
}
