import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { num, type Lang } from "@/i18n/format";
import { seoMetadata } from "@/core/site/seo";
import { sc2Tournaments } from "@/esport/liquipedia/client";
import { RaceMark } from "@/games/sc2/components/marks";
import { TournamentList } from "@/games/sc2/components/tournaments";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { getLadder } from "@/games/sc2/pulse/client";
import { REGIONS } from "@/games/sc2/pulse/model";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  return seoMetadata({ path: "/sc2/esport", locale, title: t("esportTitle"), description: t("prosHint") });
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
  const t = await getTranslations("Sc2");
  const data = await sc2Tournaments();
  if (!data) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("liquipediaDown")}{" "}
        <a className="underline underline-offset-2" href="https://liquipedia.net/starcraft2/Portal:Tournaments">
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
      <Block title={t("winners")}>
        <TournamentList list={data.finished.slice(0, 12)} result empty={t("noWinners")} />
      </Block>
    </>
  );
}

/** The pros of the three Grandmaster ladders, best rating first. */
async function Pros() {
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const ladders = (await Promise.all(REGIONS.map((r) => getLadder(r)))).filter((l) => l !== null);
  const seen = new Set<number>();
  const pros = ladders
    .flatMap((l) => l.rows.map((r) => ({ ...r, region: l.region })))
    .filter((r) => r.pro)
    .sort((a, b) => b.rating - a.rating)
    .filter((r) => !seen.has(r.pro!.id) && seen.add(r.pro!.id))
    .slice(0, 16);
  if (pros.length === 0) return <p className="text-sm text-muted-foreground">{t("unavailable")}</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {pros.map((r) => (
        <li key={r.pro!.id}>
          <Link href={`/sc2/joueurs/${r.id}`} className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-info/60">
            <RaceMark race={r.race} label={r.race ? t(`races.${r.race}`) : ""} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.pro!.nickname}</span>
              <span className="block truncate text-xs text-muted-foreground">{[r.pro!.team, t(`regions.${r.region}`)].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="font-mono text-sm tabular-nums">{num(r.rating, lang)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function Sc2Esport() {
  const t = await getTranslations("Sc2");
  return (
    <div className="space-y-10">
      <h1 className="text-4xl font-semibold tracking-tight">{t("esportTitle")}</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Tournaments />
      </Suspense>
      <section className="space-y-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t("prosOnLadder")}</h2>
          <p className="text-sm text-muted-foreground">{t("prosHint")}</p>
        </div>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/60" />}>
          <Pros />
        </Suspense>
      </section>
      <Sc2Sources pulse liquipedia />
    </div>
  );
}
