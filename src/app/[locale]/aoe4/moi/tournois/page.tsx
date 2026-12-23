import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { currentUser } from "@/core/account/current";
import { localRedirect } from "@/i18n/local-redirect";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { DraftSeriesSection } from "@/games/aoe4/components/draft-series";
import { TourneysView } from "@/games/aoe4/components/tourneys-view";
import { tourneysOf } from "@/games/aoe4/tourney/store";

const PATH = "/aoe4/moi/tournois";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  // Personal page: kept out of search results.
  return seoMetadata({ path: PATH, locale, title: t("mine.title"), description: t("mine.description"), noindex: true });
}

async function Mine() {
  const c = await currentUser();
  if (!c) {
    await localRedirect("/compte");
    return null;
  }
  const [list, profiles] = await Promise.all([tourneysOf(c.db, { userId: c.user.id }).catch(() => []), myProfiles()]);
  const items = list.map((t) => ({ t, e: t.state.entrants.findIndex((x) => x.userId === c.user.id), organizer: t.ownerId === c.user.id }));
  return (
    <>
      <TourneysView items={items} own />
      {profiles.map((id) => <DraftSeriesSection key={id} id={id} />)}
    </>
  );
}

/** "Mes tournois" in the "Mon profil" menu (Martin 23/12): the signed-in player's 1DIFF tournaments, all accounts together. */
export default async function MyTourneysPage() {
  const t = await getTranslations("Aoe4MyTourneys");
  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("lead")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Mine />
      </Suspense>
    </section>
  );
}
