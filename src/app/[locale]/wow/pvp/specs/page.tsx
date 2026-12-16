import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { ClassGrid } from "@/games/wow/components/class-grid";
import { pvpHref } from "@/games/wow/classes";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/pvp/specs", (await getTranslations("Wow"))("pvpTopTitle"));
}

/** The class grid of the PvP side: one tap on a spec opens its best players and build in Solo Shuffle. Static, nothing fetched. */
export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("pvpTopTitle")}</h1>
      </header>
      <ClassGrid href={(c, s) => pvpHref(c, s)} intro={t("pvpTopIntro")} />
      <WowSources />
    </div>
  );
}
