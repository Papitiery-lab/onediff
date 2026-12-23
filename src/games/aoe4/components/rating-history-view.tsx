import { EmptyState } from "@/components/common/empty-state";
import { OwnProgressTabs } from "./own-progress-tabs";
import { Link } from "@/i18n/navigation";
import { Suspense, type ReactNode } from "react";
import { SharedPlayerHead } from "./shared-player-head";
import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { getPlayer, getSeasonPeaks } from "@/games/aoe4/aoe4world/client";
import { getRatingHistory, playedModes, type RatingPoint } from "@/games/aoe4/aoe4world/rating-history";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { RatingChart, type ChartSeries } from "@/games/aoe4/components/rating-chart";
import { SeasonPanel } from "@/games/aoe4/components/season-panel";
import { getLocale, getTranslations } from "next-intl/server";
import { intlLocale, type Lang } from "@/i18n/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


export type HistorySearch = { ids?: string; mode?: string; compte?: string };

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="font-pixel text-xs uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 font-pixel text-2xl tabular-nums">{value}</p>
      {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;

async function History({ searchParams, path }: { searchParams: Promise<HistorySearch>; path: string }) {
  const sp = await searchParams;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4History");
  const ts = await getTranslations("Aoe4Stats");
  const dateFmt = new Intl.DateTimeFormat(intlLocale(lang), { day: "numeric", month: "short", year: "numeric" });
  const ids = sp.ids ? parseProfileIds([sp.ids]) : profileIds(await readSession());
  if (ids.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-muted-foreground">
          {t("linkPrompt")}
        </p>
        <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          {t("link")}
        </Link>
      </div>
    );
  }

  const players = (await Promise.all(ids.map((id) => getPlayer(id).catch(() => null)))).filter((p) => p !== null);
  if (players.length === 0) return <EmptyState>{t("notFound")}</EmptyState>;

  const base = { ids: sp.ids };
  const account = players.find((p) => String(p.profile_id) === sp.compte) ?? players[0];
  const modes = playedModes(players);
  const mode = modes.find((m) => m.mode === sp.mode) ?? modes[0];

  const histories = mode
    ? await Promise.all(
        players.map(async (p) => ({ player: p, points: await getRatingHistory(p.profile_id, mode.filter).catch(() => [] as RatingPoint[]) })),
      )
    : [];
  const withGames = histories.filter((h) => h.points.length > 0);
  const series: ChartSeries[] = withGames.map((h) => ({
    name: h.player.name,
    points: h.points.map((p) => ({ t: p.t, rating: p.rating, opponents: p.opponents, diff: p.diff, result: p.result, civ: civLabel(p.civilization, lang) })),
  }));
  const points = withGames.flatMap((h) => h.points.map((p) => ({ ...p, name: h.player.name }))).sort((a, b) => b.t - a.t);
  const opp = points.filter((p) => p.opponents !== null);
  const best = withGames
    .map((h) => ({ name: h.player.name, last: h.points[h.points.length - 1], first: h.points[0], max: Math.max(...h.points.map((p) => p.rating)) }))
    .sort((a, b) => b.last.rating - a.last.rating)[0];

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        {players.length > 1 && (
          <FilterLinks
            label={t("account")}
            current={String(account.profile_id)}
            items={players.map((p) => ({
              value: String(p.profile_id),
              label: p.name,
              href: withParams(path, { ...base, mode: sp.mode }, { compte: String(p.profile_id) }),
            }))}
          />
        )}
        <SeasonPanel player={account} peaks={await getSeasonPeaks(account.profile_id)} />
      </div>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold">{t("evolution")}</h2>
        {!mode ? (
          <EmptyState>{t("noGames")}</EmptyState>
        ) : (
          <>
            <FilterLinks
              label={t("mode")}
              current={mode.mode}
              items={modes.map((m) => ({ value: m.mode, label: ts("filter", { key: m.filter }), href: withParams(path, { ...base, compte: sp.compte }, { mode: m.mode }) }))}
            />
            {best && (
              <div className="grid gap-3 sm:grid-cols-4">
                <Tile label={t("current")} value={String(best.last.rating)} detail={withGames.length > 1 ? best.name : undefined} />
                <Tile label={t("best")} value={String(best.max)} detail={t("bestDetail", { count: points.length })} />
                <Tile
                  label={t("change")}
                  value={signed(best.last.rating - best.first.rating)}
                  detail={t("since", { date: dateFmt.format(best.first.t) })}
                />
                <Tile
                  label={t("opponents")}
                  value={opp.length ? String(Math.round(opp.reduce((s, p) => s + p.opponents!, 0) / opp.length)) : "–"}
                  detail={t("oppDetail")}
                />
              </div>
            )}
            <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
              <RatingChart series={series} />
            </div>
            {mode.filter.startsWith("rm_") && mode.filter !== "rm_1v1" ? (
              <p className="text-xs text-muted-foreground">
                {t("teamNote")}
              </p>
            ) : null}
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{t("table")}</summary>
              <Table className="mt-3">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("date")}</TableHead>
                    {withGames.length > 1 && <TableHead>{t("account")}</TableHead>}
                    <TableHead>{t("civ")}</TableHead>
                    <TableHead>{t("result")}</TableHead>
                    <TableHead className="text-right">{t("rating")}</TableHead>
                    <TableHead className="text-right">{t("diff")}</TableHead>
                    <TableHead className="text-right">{t("opponents")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {points.slice(0, 100).map((p) => (
                    <TableRow key={`${p.account}-${p.gameId}`}>
                      <TableCell>
                        <Link className="hover:text-brand-text" href={`/aoe4/joueurs/${p.account}/parties/${p.gameId}`}>
                          {dateFmt.format(p.t)}
                        </Link>
                      </TableCell>
                      {withGames.length > 1 && <TableCell>{p.name}</TableCell>}
                      <TableCell>{civLabel(p.civilization, lang)}</TableCell>
                      <TableCell>{p.result === "win" ? t("win") : p.result === "loss" ? t("loss") : "–"}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.rating}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.diff ? signed(p.diff) : "–"}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.opponents ?? "–"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </details>
          </>
        )}
      </section>
    </div>
  );
}

/** Someone else's history: the head of their profile; one's own: the page's title and intro. */
async function Head({ searchParams, own }: { searchParams: Promise<HistorySearch>; own: ReactNode }) {
  const [sp, tp] = await Promise.all([searchParams, getTranslations("Aoe4Player")]);
  return <SharedPlayerHead ids={sp.ids} current="historique" title={(name) => tp("historyOf", { name })} fallback={own} />;
}

/**
 * Rank history: one's own accounts at /aoe4/historique, someone else's at /aoe4/joueurs/<id>/historique
 * (with their profile head and tabs, Martin 14/12). `path` is where the filters link to.
 */
export async function RatingHistoryView({ searchParams, path }: { searchParams: Promise<HistorySearch>; path: string }) {
  const t = await getTranslations("Aoe4History");
  const own = (
    <header className="space-y-2">
      <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
      <p className="max-w-2xl text-muted-foreground">{t("intro")}</p>
      <OwnProgressTabs current="historique" />
    </header>
  );
  return (
    <div className="space-y-8">
      <Suspense fallback={own}>
        <Head searchParams={searchParams} own={own} />
      </Suspense>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <History searchParams={searchParams} path={path} />
      </Suspense>
    </div>
  );
}
