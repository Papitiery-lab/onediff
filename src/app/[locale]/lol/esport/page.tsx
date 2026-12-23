import { io } from "next/cache";
import { PageBand } from "@/components/common/page-band";
import { Suspense } from "react";
import { Trophy } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { VoteSlot } from "@/esport/components/vote-slot";
import { LeaguepediaSources } from "@/games/lol/esport/sources";
import { seoPage } from "@/core/site/seo";
import { dateRange, requestTime } from "@/esport/components/format";
import { getOverview } from "@/games/lol/esport/data";
import { matchLists, parisDay, statusOn, type EsTournamentCard } from "@/games/lol/esport/model";
import { MatchRow, TeamLogo, tournamentHref, type T, type Teams } from "@/games/lol/esport/components";
import { regionOf } from "@/games/lol/esport/region";
import type { Lang } from "@/i18n/format";

export const generateMetadata = () => seoPage("lolEsport", "/lol/esport");

function Row({ x, teams, t, lang, finished }: { x: EsTournamentCard; teams: Teams; t: T; lang: Lang; finished?: boolean }) {
  return (
    <li>
      <Link href={tournamentHref(x.page)} className="group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
        {finished && x.winner ? <TeamLogo name={x.winner} teams={teams} size={36} /> : <span className="size-9 shrink-0" aria-hidden />}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{x.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {finished && x.winner && x.runnerUp && x.finalScore ? (
              <>
                <span className="text-foreground">{x.winner}</span> {t("beats", { team: x.runnerUp })} · {x.finalScore.join("–")}
              </>
            ) : (
              [regionOf(x.name, lang) ?? x.region, x.country].filter(Boolean).join(" · ")
            )}
          </span>
        </span>
        <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">{dateRange(x.start, x.end, lang)}</span>
      </Link>
    </li>
  );
}

function Block({ title, list, empty, ...rest }: { title: string; list: EsTournamentCard[]; empty: string; teams: Teams; t: T; lang: Lang; finished?: boolean }) {
  return (
    <section className="min-w-0 space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="rounded-xl border border-border bg-card px-4">
        {list.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((x) => (
              <Row key={x.page} x={x} {...rest} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

async function Content() {
  const [o, t, lang] = await Promise.all([getOverview(), getTranslations("LolEsport"), getLocale() as Promise<Lang>]);
  if (!o) return <EmptyState>{t("unavailable")}</EmptyState>;
  await io();
  const now = requestTime();
  const today = parisDay(new Date(now).toISOString());
  const { live, upcoming, results } = matchLists(o.matches, now);
  const by = (s: ReturnType<typeof statusOn>) => o.tournaments.filter((x) => statusOn(x, today) === s);
  const name = new Map(o.tournaments.map((x) => [x.page, x]));
  const withTournament = (page: string) => {
    const x = name.get(page);
    return x ? { name: x.name, href: tournamentHref(x.page) } : undefined;
  };
  const next = [...live, ...upcoming.slice(0, 6 - live.length)];
  const finished = by("finished")
    .filter((x) => x.winner)
    .sort((a, b) => b.end.localeCompare(a.end))
    .slice(0, 12);

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="min-w-0 space-y-3">
          <h2 className="text-lg font-semibold">{t("upcoming")}</h2>
          {next.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noUpcoming")}</p>
          ) : (
            <ul className="space-y-3">
              {next.map((m) => (
                <li key={m.id}>
                  <MatchRow m={m} teams={o.teams} t={t} lang={lang} now={now} tournament={withTournament(m.tournament)} />
                  <VoteSlot
                    game="lol"
                    tournament={m.tournament.replace(/ /g, "_")}
                    now={now}
                    className="-mt-px rounded-b-xl border border-t-0 border-border bg-card"
                    match={{ key: m.id, date: m.hasTime ? m.date : m.date.slice(0, 10), opponents: m.teams, winner: m.winner, games: [] }}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="min-w-0 space-y-3">
          <h2 className="text-lg font-semibold">{t("results")}</h2>
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noResults")}</p>
          ) : (
            <ul className="space-y-3">
              {results.slice(0, 6).map((m) => (
                <li key={m.id}>
                  <MatchRow m={m} teams={o.teams} t={t} lang={lang} now={now} tournament={withTournament(m.tournament)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block title={t("ongoing")} list={by("ongoing")} empty={t("noOngoing")} teams={o.teams} t={t} lang={lang} />
        <Block title={t("comingTournaments")} list={by("upcoming").reverse()} empty={t("noComing")} teams={o.teams} t={t} lang={lang} />
      </div>
      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold">{t("winners")}</h2>
        {finished.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noWinners")}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {finished.map((x) => (
              <li key={x.page} className="min-w-0">
                <Link
                  href={tournamentHref(x.page)}
                  className="flex h-full items-center gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-info"
                >
                  <TeamLogo name={x.winner} teams={o.teams} size={56} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-sm font-semibold">
                      <Trophy className="size-3.5 shrink-0 text-mustard-text" aria-hidden />
                      <span className="truncate">{x.winner}</span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{x.name}</span>
                    {(regionOf(x.name, lang) ?? x.region) && <span className="block truncate text-xs text-muted-foreground">{regionOf(x.name, lang) ?? x.region}</span>}
                    <span className="block truncate text-xs tabular-nums text-muted-foreground">
                      {x.runnerUp && x.finalScore ? `${t("beats", { team: x.runnerUp })} · ${x.finalScore.join("–")} · ` : ""}
                      {dateRange(x.start, x.end, lang)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default async function LolEsportPage() {
  const t = await getTranslations("LolEsport");
  return (
    <div className="space-y-8">
      <PageBand tone="lol" title={t("title")} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Content />
      </Suspense>
      <LeaguepediaSources />
    </div>
  );
}
