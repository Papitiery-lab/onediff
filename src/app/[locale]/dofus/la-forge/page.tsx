import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { FoldedIntro } from "@/components/common/page-band";
import { CATALOG } from "@/games/dofus/catalog";
import { ForgeUi } from "@/games/dofus/components/forge-ui";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/la-forge", t("solverTitle"), t("solverSeo"));
}

export default async function SolverPage() {
  const [t, locale] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(CATALOG.meta.at));
  return (
    <div className="space-y-6">
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <ForgeUi />
      </Suspense>
      <FoldedIntro label={t("howItWorks")}>
        <p>{t("solverIntro")}</p>
        <p>{t("solverSurvNote")}</p>
      </FoldedIntro>
      <p className="text-xs text-muted-foreground">{t("poutchVersion", { v: CATALOG.meta.version, date })}</p>
      <DofusSources />
    </div>
  );
}
