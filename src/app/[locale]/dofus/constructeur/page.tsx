import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { FoldedIntro, PageBand } from "@/components/common/page-band";
import { BuildEditor } from "@/games/dofus/components/build-editor";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/constructeur", t("builderTitle"), t("builderSeo"));
}

export default async function BuilderPage() {
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("builderTitle")} className="py-3 sm:py-4" />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <BuildEditor />
      </Suspense>
      <FoldedIntro label={t("howItWorks")}>
        <p>{t("builderIntro")}</p>
        <p>{t("builderBand")}</p>
      </FoldedIntro>
      <DofusSources />
    </div>
  );
}
