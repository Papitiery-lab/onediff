import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { tftTopEarners, tftTournaments } from "@/esport/liquipedia/client";
import { TftTournamentList } from "@/games/tft/components/tournaments";

export async function generateMetadata() {
  return autoSeo("/tft/esport", (await getTranslations("Tft"))("esportTitle"));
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

async function Pros() {
  const [t, list] = await Promise.all([getTranslations("Tft"), tftTopEarners()]);
  if (!list) return null;
  return (
    <section className="min-w-0 space-y-2">
      <h2 className="text-lg font-semibold">{t("prosTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("prosHint")}</p>
      <ol className="grid gap-2 sm:grid-cols-2">
        {list.slice(0, 20).map((p) => (
          <li key={p.name}>
            <a href={p.url} rel="noopener" className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-info/60">
              <span className="w-6 shrink-0 text-right font-mono text-sm text-muted-foreground">{p.rank}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.name}</span>
                {p.country && <span className="block truncate text-xs text-muted-foreground">{p.country}</span>}
              </span>
              <span className="shrink-0 font-mono text-sm text-teal-text">{p.earnings}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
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
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Pros />
      </Suspense>
      <PageSources summary={t("liquipediaCredit")}>{t("sourceLiquipedia")}</PageSources>
    </div>
  );
}
