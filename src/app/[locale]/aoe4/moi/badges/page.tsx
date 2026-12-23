import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { OwnProgressTabs } from "@/games/aoe4/components/own-progress-tabs";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { localRedirect } from "@/i18n/local-redirect";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { BadgesView } from "@/games/aoe4/components/badges-view";

const PATH = "/aoe4/moi/badges";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  // Personal page: kept out of search results.
  return seoMetadata({ path: PATH, locale, title: t("mine.title"), description: t("mine.description"), noindex: true });
}

async function Mine() {
  const mine = await myProfiles();
  if (mine.length === 0) await localRedirect("/compte");
  return <BadgesView ids={mine} own />;
}

/** "Mon profil" menu: every badge of the signed-in player's accounts added up. */
export default async function MyBadges() {
  const t = await getTranslations("Aoe4Progress");
  return (
    <section className="space-y-6">
      <PageBand tone="aoe4" title={t("myBadges")} />
      <OwnProgressTabs current="badges" />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("computingYourBadges")}</p>}>
        <Mine />
      </Suspense>
    </section>
  );
}
