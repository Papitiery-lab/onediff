import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";

export async function generateMetadata() {
  return { title: (await getTranslations("ComingSoon"))("pages.wowForeverGuides") };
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
