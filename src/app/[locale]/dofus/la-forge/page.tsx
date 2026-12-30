import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { FoldedIntro, PageBand } from "@/components/common/page-band";
import { ForgeUi } from "@/games/dofus/components/forge-ui";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/la-forge", t("solverTitle"), t("solverSeo"));
}

export default async function SolverPage() {
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("solverTitle")} className="py-3 sm:py-4" />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <ForgeUi />
      </Suspense>
      <FoldedIntro label={t("howItWorks")}>
        <p>{t("solverIntro")}</p>
        <p>{t("solverSurvNote")}</p>
      </FoldedIntro>
      <DofusSources />
    </div>
  );
}
