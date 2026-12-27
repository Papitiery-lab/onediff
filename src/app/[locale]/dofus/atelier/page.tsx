import { getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { CraftWorkshop } from "@/games/dofus/components/craft-ui";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/atelier", t("craftTitle"), t("craftSeo"));
}

export default async function CraftPage() {
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("craftTitle")} className="py-3 sm:py-4" />
      <CraftWorkshop />
      <DofusSources />
    </div>
  );
}
