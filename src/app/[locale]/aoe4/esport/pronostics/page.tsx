import type { Metadata } from "next";
import { io } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageSources } from "@/components/common/page-sources";
import { Card, CardContent } from "@/components/ui/card";
import { currentUser } from "@/core/account/current";
import { hasDatabase, type Db } from "@/core/db";
import { COIN, predictionBadge, votingState, WEEKLY_COINS } from "@/core/predictions/scoring";
import { claimBadgeCoins, leaderboard, pendingTournaments, settleTournament, standingOf, userPredictions, wallet, weeklyClaimed, type Ranking } from "@/core/predictions/store";
import { matchDate, requestTime, tournamentHref } from "@/esport/components/format";
import { aoe4Tournament, aoe4Tournaments } from "@/esport/liquipedia/client";
import { wikiPage } from "@/esport/liquipedia/player";
import type { Match } from "@/esport/liquipedia/tournament";
import { WeeklyClaim } from "@/esport/components/weekly-claim";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Predictions");
  return { title: t("metaTitle") };
}

const BADGE_TONE: Record<string, string> = {
  bronze: "border-[#c8401c]/60 text-[#e0764f]",
  silver: "border-foreground/30 text-muted-foreground",
  gold: "border-mustard/70 text-mustard",
  platinum: "border-teal/60 text-teal",
  diamond: "border-info/70 text-info-text",
  conqueror: "border-brand/70 text-brand-text",
};

function Badge({ points, locale }: { points: number; locale: "fr" | "en" }) {
  const b = predictionBadge(points, locale);
  if (!b.name || !b.tier) return null;
  return <span className={cn("rounded-md border px-1.5 py-0.5 font-pixel text-[11px] leading-none", BADGE_TONE[b.tier.key])}>{b.name}</span>;
}

/** Reads the results of the tournaments that have waiting votes and settles them. Light: a few cached pages at most. */
async function settleAll(db: Db) {
  for (const page of await pendingTournaments(db, "aoe4")) {
    const t = await aoe4Tournament(page);
    if (!t || t === "missing") continue;
    const results = t.stages.flatMap((s) => s.groups.flatMap((g) => g.matches)).map((m) => ({ key: m.key, winner: m.winner, sides: m.opponents }));
    await settleTournament(db, "aoe4", page, results);
  }
}

async function Open({ now }: { now: number }) {
  const t = await getTranslations("Predictions");
  const data = await aoe4Tournaments();
  if (!data) return null;
  const pages = data.ongoing.slice(0, 3).map((x) => wikiPage(x.url)).filter((p): p is string => Boolean(p));
  const loaded = await Promise.all(pages.map((p) => aoe4Tournament(p)));
  const open: { page: string; name: string; m: Match }[] = [];
  for (const tp of loaded) {
    if (!tp || tp === "missing") continue;
    for (const m of tp.stages.flatMap((s) => s.groups.flatMap((g) => g.matches))) if (votingState(m, now) === "open") open.push({ page: tp.page, name: tp.name, m });
  }
  open.sort((a, b) => (a.m.date ?? "").localeCompare(b.m.date ?? ""));
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{t("toPredict")}</h2>
      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noneOpen")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {open.slice(0, 8).map(({ page, name, m }) => (
            <li key={`${page}:${m.key}`}>
              <Link href={`${tournamentHref(page)}?match=${encodeURIComponent(m.key)}`} className="block rounded-lg border border-border p-3 text-sm hover:border-info">
                <span className="block text-xs text-muted-foreground">{[name, matchDate(m.date)].filter(Boolean).join(" · ")}</span>
                <span className="font-medium">
                  {m.opponents[0]} <span className="text-muted-foreground">vs</span> {m.opponents[1]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Content({ search }: { search: Promise<{ tri?: string }> }) {
  const by: Ranking = (await search).tri === "coins" ? "coins" : "points";
  const [t, locale] = await Promise.all([getTranslations("Predictions"), getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  await io();
  const now = requestTime();
  const c = await currentUser();
  if (!c)
    return (
      <>
        <p className="text-muted-foreground">{hasDatabase() ? t("pitch") : t("unavailable")}</p>
        {hasDatabase() && (
          <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground">
            {t("signIn")}
          </Link>
        )}
        <Suspense fallback={null}>
          <Open now={now} />
        </Suspense>
      </>
    );

  await settleAll(c.db);
  // Coins of the badge tiers earned in any game, paid once each.
  const badgeCoins = await claimBadgeCoins(c.db, c.user.id);
  const claimed = await weeklyClaimed(c.db, c.user.id);
  const [board, me, mine, w] = await Promise.all([
    leaderboard(c.db, null, 30, by),
    standingOf(c.db, c.user.id, null, by),
    userPredictions(c.db, c.user.id, "aoe4", 20),
    wallet(c.db, c.user.id),
  ]);
  return (
    <>
      <Card size="sm" className="featured-gold">
        <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <p className="text-xs text-muted-foreground">{t("yourPoints")}</p>
            <p className="font-pixel text-3xl tabular-nums">{me?.points ?? 0}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{COIN}</p>
            <p className="font-pixel text-3xl text-mustard tabular-nums">{w.balance}</p>
          </div>
          <Badge points={me?.points ?? 0} locale={lang} />
          <p className="text-sm text-muted-foreground">
            {me ? t("record", { rank: me.rank, won: me.won, total: me.won + me.lost }) : t("noVotesYet")}
            {w.pending > 0 && <span className="block">{t("inPlay", { n: w.pending })}</span>}
          </p>
          {(() => {
            const b = predictionBadge(me?.points ?? 0, lang);
            return <p className="ml-auto text-sm text-muted-foreground">{t("nextStep", { left: b.to - b.count })}</p>;
          })()}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {claimed ? <p className="text-muted-foreground">{t("weeklyClaimed")}</p> : <WeeklyClaim amount={WEEKLY_COINS} />}
        {badgeCoins > 0 && <p className="font-medium text-success">{t("badgeCoins", { n: badgeCoins })}</p>}
        <p className="text-xs text-muted-foreground">{t("earnHelp")}</p>
      </div>

      <Suspense fallback={<p className="text-sm text-muted-foreground">{t("loading")}</p>}>
        <Open now={now} />
      </Suspense>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t("leaderboard")}</h2>
            <nav aria-label={t("leaderboard")} className="flex gap-1.5 text-xs">
              {(["points", "coins"] as const).map((r) => (
                <Link
                  key={r}
                  href={r === "points" ? "/aoe4/esport/pronostics" : "/aoe4/esport/pronostics?tri=coins"}
                  scroll={false}
                  aria-current={by === r ? "true" : undefined}
                  className={cn("rounded-md border px-2.5 py-1", by === r ? "border-info bg-info/15" : "border-border text-muted-foreground hover:text-foreground")}
                >
                  {r === "points" ? t("byPoints") : COIN}
                </Link>
              ))}
            </nav>
          </div>
          {board.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("emptyBoard")}</p>
          ) : (
            <ol className="divide-y divide-foreground/10 text-sm">
              {board.map((s, i) => (
                <li key={s.userId} className={cn("flex items-center gap-3 py-2", s.userId === c.user.id && "font-semibold")}>
                  <span className="w-6 text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <Badge points={s.points} locale={lang} />
                  <span className="w-16 text-right tabular-nums">{by === "coins" ? s.coins : s.points}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("history")}</h2>
          {mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noVotesYet")}</p>
          ) : (
            <ul className="divide-y divide-foreground/10 text-sm">
              {mine.map((p) => (
                <li key={`${p.tournament}:${p.matchKey}`} className="flex items-center gap-3 py-2">
                  <Link href={`${tournamentHref(p.tournament)}?match=${encodeURIComponent(p.matchKey)}`} className="min-w-0 flex-1 truncate hover:text-brand-text hover:underline">
                    <span className="font-medium">{p.pickName}</span> <span className="text-muted-foreground">({p.sides[0]} vs {p.sides[1]})</span>
                  </Link>
                  <span className={cn("shrink-0 text-xs", p.status === "won" ? "text-success" : "text-muted-foreground")}>
                    {p.status === "won" ? `+${p.points}${p.stake > 0 ? ` · +${p.payout - p.stake} ${COIN}` : ""}` : p.status === "lost" && p.stake > 0 ? `${t("lost")} · -${p.stake} ${COIN}` : t(p.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

export default async function PredictionsPage({ searchParams }: { searchParams: Promise<{ tri?: string }> }) {
  const t = await getTranslations("Predictions");
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-pixel text-3xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("rules")}</p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">{t("loading")}</p>}>
        <Content search={searchParams} />
      </Suspense>
      <PageSources summary={<a className="underline underline-offset-2" href="https://liquipedia.net/ageofempires">Liquipedia</a>}>{t("source")}</PageSources>
    </div>
  );
}
