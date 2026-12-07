import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { tftTournaments } from "@/esport/liquipedia/client";
import { TftTournamentList } from "@/games/tft/components/tournaments";

export async function generateMetadata() {
  return { title: (await getTranslations("Tft"))("esportTitle") };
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
  const t = await getTranslations("Tft");
  const data = await tftTournaments();
  if (!data) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("liquipediaDown")}{" "}

      </p>
    );
  }
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block title={t("ongoing")}>
          <TftTournamentList list={data.ongoing.slice(0, 8)} empty={t("noOngoing")} />
        </Block>
        <Block title={t("upcoming")}>
          <TftTournamentList list={data.upcoming.slice(0, 8)} empty={t("noUpcoming")} />
        </Block>
      </div>
      <Block title={t("finished")}>
        <TftTournamentList list={data.finished.slice(0, 12)} empty={t("noFinished")} />
      </Block>
    </>
  );
}

export default async function TftEsport() {
  const t = await getTranslations("Tft");
  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("esportTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("esportIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Tournaments />
      </Suspense>
      <PageSources summary={t("liquipediaCredit")}>{t("sourceLiquipedia")}</PageSources>
    </div>
  );
}
