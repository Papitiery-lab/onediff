import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Radio, Trophy } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { dateRange, requestTime } from "@/esport/components/format";
import { regionOf } from "@/games/lol/esport/region";
import { getTournament } from "@/games/lol/esport/data";
import { isLive, parisDay, stages, standings, statusOn, teamsOf } from "@/games/lol/esport/model";
import { MatchRow, stageLabel, TeamLogo, TeamName } from "@/games/lol/esport/components";
import { VoteSlot } from "@/esport/components/vote-slot";
import { LeaguepediaSources } from "@/games/lol/esport/sources";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

/** The wiki page from the address segments: underscores stand for spaces. */
const pageOf = (segments: string[]) => segments.map((s) => decodeURIComponent(s).replace(/_/g, " ")).join("/");

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/esport/tournois/[...page]">) {
  const [{ page }, locale, t] = await Promise.all([params, getLocale(), getTranslations("LolEsport")]);
  return seoMetadata({
    path: `/lol/esport/tournois/${page.join("/")}`,
    locale,
    title: `${pageOf(page)} · League of Legends`,
    description: t("tournamentSeo"),
    noindex: true,
  });
}

async function Body({ params }: { params: Promise<{ page: string[] }> }) {
  const [{ page }, t, lang] = await Promise.all([params, getTranslations("LolEsport"), getLocale() as Promise<Lang>]);
  const data = await getTournament(pageOf(page));
  if (data === "missing") notFound();
  if (!data)
    return (
      <>
        <h1 className="sr-only">{pageOf(page)}</h1>
        <EmptyState>{t("unavailable")}</EmptyState>
      </>
    );
  await io();
  const now = requestTime();
  const { tournament: x, matches, teams } = data;
  const status = statusOn(x, parisDay(new Date(now).toISOString()));
  const live = matches.some((m) => isLive(m, now));
  const table = standings(matches);
  const groups = stages(matches);
  const meta = [regionOf(x.name, lang) ?? x.region, x.country, dateRange(x.start, x.end, lang), x.prize].filter(Boolean).join(" · ");

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <Link href="/lol/esport" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> {t("back")}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-4xl font-semibold tracking-tight">{x.name}</h1>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
              live || status === "ongoing" ? "bg-danger/15 text-danger" : "bg-muted text-muted-foreground",
            )}
          >
            {(live || status === "ongoing") && <Radio className="size-3.5" aria-hidden />}
            {t(`status.${status}`)}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{meta}</p>
      </header>

      {x.winner && (
        <section className="flex items-center gap-4 rounded-xl border border-mustard/60 bg-mustard/10 p-4">
          <TeamLogo name={x.winner} teams={teams} size={64} />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-bold text-mustard-text uppercase">
              <Trophy className="size-3.5" aria-hidden /> {t("champion")}
            </p>
            <p className="truncate text-2xl font-semibold">{x.winner}</p>
            {x.runnerUp && x.finalScore && (
              <p className="text-sm text-muted-foreground">
                {t("beats", { team: x.runnerUp })} · {t("finalScore", { score: x.finalScore.join("–") })}
              </p>
            )}
          </div>
        </section>
      )}

      {table.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("standings")}</h2>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[22rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="w-8 py-2 pl-3 font-normal">#</th>
                  <th className="py-2 pr-2 font-normal">{t("team")}</th>
                  <th className="py-2 pr-2 text-right font-normal">{t("wins")}</th>
                  <th className="py-2 pr-2 text-right font-normal">{t("losses")}</th>
                  <th className="py-2 pr-3 text-right font-normal">{t("games")}</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {table.map((r, i) => (
                  <tr key={r.team} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pl-3 text-muted-foreground">{i + 1}</td>
                    <td className="py-2 pr-2 font-sans">
                      <TeamName name={r.team} teams={teams} t={t} />
                    </td>
                    <td className="py-2 pr-2 text-right text-success">{r.wins}</td>
                    <td className="py-2 pr-2 text-right text-danger">{r.losses}</td>
                    <td className="py-2 pr-3 text-right text-muted-foreground">
                      {r.gamesWon}–{r.gamesLost}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.name} className="space-y-3">
          <h2 className="text-lg font-semibold">{stageLabel(g.name, t)}</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {g.matches.map((m) => (
              <li key={m.id}>
                <MatchRow m={m} teams={teams} t={t} lang={lang} now={now} />
                <VoteSlot
                  game="lol"
                  tournament={pageOf(page).replace(/ /g, "_")}
                  now={now}
                  className="-mt-px rounded-b-xl border border-t-0 border-border bg-card"
                  match={{ key: m.id, date: m.hasTime ? m.date : m.date.slice(0, 10), opponents: m.teams, winner: m.winner, games: [] }}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("teams")}</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {teamsOf(matches)
            .sort((a, b) => a.localeCompare(b))
            .map((name) => (
              <li key={name} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
                <TeamName name={name} teams={teams} t={t} />
              </li>
            ))}
        </ul>
      </section>
      <LeaguepediaSources />
    </article>
  );
}

export default function LolTournamentPage({ params }: PageProps<"/[locale]/lol/esport/tournois/[...page]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <Body params={params} />
    </Suspense>
  );
}
