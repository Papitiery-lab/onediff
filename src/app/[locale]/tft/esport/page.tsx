import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { tftTournaments } from "@/esport/liquipedia/client";
import { TournamentList } from "@/games/sc2/components/tournaments";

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
        <a className="underline underline-offset-2" href="https://liquipedia.net/tft/Portal:Tournaments">
          {t("seeOnLiquipedia")}
        </a>
      </p>
    );
  }
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block title={t("ongoing")}>
          <TournamentList list={data.ongoing.slice(0, 8)} empty={t("noOngoing")} />
        </Block>
        <Block title={t("upcoming")}>
          <TournamentList list={data.upcoming.slice(0, 8)} empty={t("noUpcoming")} />
        </Block>
      </div>
      <Block title={t("finished")}>
        <TournamentList list={data.finished.slice(0, 12)} result empty={t("noFinished")} />
      </Block>
    </>
  );
}

const LINKS = [
  { href: "https://liquipedia.net/tft/Portal:Tournaments", key: "linkLiquipedia" },
  { href: "https://teamfighttactics.leagueoflegends.com/en-us/news/esports/", key: "linkRiot" },
  { href: "https://play.toornament.com/", key: "linkToornament" },
] as const;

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
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("follow")}</h2>
        <ul className="grid gap-2 sm:grid-cols-3">
          {LINKS.map((l) => (
            <li key={l.key}>
              <a href={l.href} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium transition-colors hover:border-info/60">
                <span>
                  {t(`${l.key}`)}
                  <span className="block text-xs font-normal text-muted-foreground">{t(`${l.key}Hint`)}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </section>
      <PageSources summary={t("liquipediaCredit")}>{t("sourceLiquipedia")}</PageSources>
    </div>
  );
}
