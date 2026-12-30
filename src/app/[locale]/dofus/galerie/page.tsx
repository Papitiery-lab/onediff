import { getLocale, getTranslations } from "next-intl/server";
import { DOFUS_GALLERY } from "@/core/site/features";
import { redirect } from "@/i18n/navigation";
import { FoldedIntro, PageBand } from "@/components/common/page-band";
import { GalleryUi } from "@/games/dofus/components/gallery-ui";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/galerie", t("galleryTitle"), t("gallerySeo"));
}

export default async function GalleryPage() {
  if (!DOFUS_GALLERY) redirect({ href: "/dofus/builds-videos", locale: await getLocale() });
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("galleryTitle")} text={t("galleryTagline")} className="py-3 sm:py-4" />
      <GalleryUi />
      <FoldedIntro label={t("howItWorks")}>
        <p>{t("galleryIntro")}</p>
      </FoldedIntro>
      <DofusSources />
    </div>
  );
}
