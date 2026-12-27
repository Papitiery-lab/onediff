import { getTranslations } from "next-intl/server";
import { FoldedIntro, PageBand } from "@/components/common/page-band";
import { PoutchUi } from "@/games/dofus/components/poutch-ui";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/poutch", t("poutchTitle"), t("poutchSeo"));
}

export default async function PoutchPage() {
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("poutchTitle")} text={t("poutchTagline")} className="py-3 sm:py-4" />
      <PoutchUi />
      <FoldedIntro label={t("howItWorks")}>
        <p>{t("poutchIntro")}</p>
      </FoldedIntro>
      <DofusSources />
    </div>
  );
}
