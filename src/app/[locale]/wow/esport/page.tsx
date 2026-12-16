import { OPEN } from "@/core/site/features";
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { wowTournaments } from "@/esport/liquipedia/client";
import { WowTournamentList } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/esport", (await getTranslations("Wow"))("esportTitle"));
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
  const t = await getTranslations("Wow");
  const data = await wowTournaments();
  if (!data) return <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>;
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block title={t("ongoing")}>
          <WowTournamentList list={data.ongoing.slice(0, 8)} empty={t("noOngoing")} />
        </Block>
        <Block title={t("upcoming")}>
          <WowTournamentList list={data.upcoming.slice(0, 8)} empty={t("noUpcoming")} />
        </Block>
      </div>
      <Block title={t("finished")}>
        <WowTournamentList list={data.finished.slice(0, 12)} empty={t("noFinished")} />
      </Block>
    </>
  );
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("esportTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("esportIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Tournaments />
      </Suspense>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("follow")}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { href: "/wow/mythique-plus", title: t("esportFollowRankings"), hint: t("esportFollowRankingsHint") },
            { href: "/wow/mythique-plus/tier-list", title: t("tierTitle"), hint: t("esportFollowTierHint") },
            ...(OPEN.blizzard ? [{ href: "/wow/pvp", title: t("pvpMetaTitle"), hint: t("pvpMetaIntro") }] : []),
          ].map((c) => (
            <Link key={c.href} href={c.href} className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
              <span className="block font-medium">{c.title}</span>
              <span className="block text-sm text-muted-foreground">{c.hint}</span>
            </Link>
          ))}
        </div>
      </section>
      <PageSources summary={t("liquipediaCredit")}>{t("sourceLiquipedia")}</PageSources>
    </div>
  );
}
