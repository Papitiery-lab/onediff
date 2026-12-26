import { getTranslations } from "next-intl/server";
import { FoldedIntro, PageBand } from "@/components/common/page-band";
import { FightTracker } from "@/games/dofus/components/fight-tracker";
import { DofusSources } from "@/games/dofus/components/sources";
import { CATALOG } from "@/games/dofus/catalog";
import { className } from "@/games/dofus/catalog-lite";
import { dofusSeo } from "@/games/dofus/seo";
import { getLocale } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/suivi", t("trackerTitle"), t("trackerSeo"));
}

export default async function TrackerPage() {
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const classes = CATALOG.classes.map((c) => ({ slug: c.s, name: className(c, lang === "en" ? "en" : "fr"), img: c.img }));
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("trackerTitle")} className="py-3 sm:py-4" />
      <FightTracker classes={classes} />
      <FoldedIntro label={t("howItWorks")}>
        <p>{t("trackerIntro")}</p>
        <p>{t("trackerBand")}</p>
      </FoldedIntro>
      <DofusSources />
    </div>
  );
}
