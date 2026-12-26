import { getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { MyBuilds } from "@/games/dofus/components/my-builds";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/builds", t("myBuilds"), t("myBuildsSeo"));
}

export default async function BuildsPage() {
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("myBuilds")} text={t("buildsBand")} />
      <MyBuilds />
      <DofusSources />
    </div>
  );
}
