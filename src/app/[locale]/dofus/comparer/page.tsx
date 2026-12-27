import { getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { CompareBuilds } from "@/games/dofus/components/compare-ui";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/comparer", t("cmpTitle"), t("cmpSeo"));
}

export default async function ComparePage() {
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("cmpTitle")} className="py-3 sm:py-4" />
      <CompareBuilds />
      <DofusSources />
    </div>
  );
}
