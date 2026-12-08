import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { hotsTournaments } from "@/esport/liquipedia/client";
import { HotsTournamentList } from "@/games/hots/components/tournaments";
import { HotsSources } from "@/games/hots/components/sources";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Hots"), getLocale()]);
  return seoMetadata({ path: "/hots/esport", locale, title: t("esportTitle"), description: t("esportHint") });
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="rounded-xl border border-border bg-card px-4">{children}</div>
    </section>
  );
}

async function Tournaments() {
  const t = await getTranslations("Hots");
  const data = await hotsTournaments();
  if (!data) return <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>;
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block title={t("ongoing")}>
          <HotsTournamentList list={data.ongoing.slice(0, 8)} empty={t("noOngoing")} />
        </Block>
        <Block title={t("upcoming")}>
          <HotsTournamentList list={data.upcoming.slice(0, 8)} empty={t("noUpcoming")} />
        </Block>
      </div>
      <Block title={t("winners")}>
        <HotsTournamentList list={data.finished.slice(0, 12)} empty={t("noWinners")} />
      </Block>
    </>
  );
}

export default async function HotsEsport() {
  const t = await getTranslations("Hots");
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("esportTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("esportHint")}</p>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Tournaments />
      </Suspense>
      <HotsSources liquipedia />
    </div>
  );
}
