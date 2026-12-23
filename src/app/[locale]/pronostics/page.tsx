import type { Metadata } from "next";
import { autoSeo } from "@/core/site/seo";
import { io } from "next/cache";
import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageSources } from "@/components/common/page-sources";
import { Card, CardContent } from "@/components/ui/card";
import { currentUser } from "@/core/account/current";
import { hasDatabase, type Db } from "@/core/db";
import { COIN, predictionBadge, START_COINS, votingState, WEEKLY_COINS } from "@/core/predictions/scoring";
import { pandaEnabled, pandaPastByIds, pandaUpcoming, type PandaGame } from "@/esport/pandascore/client";
import { VoteSlot } from "@/esport/components/vote-slot";
import { claimBadgeCoins, leaderboard, pendingKeys, pendingTournaments, settleTournament, standingIn, userPredictions, wallet, weeklyClaimed, type Ranking } from "@/core/predictions/store";
import { matchDate, requestTime, tournamentHref } from "@/esport/components/format";
import { isPausedGame } from "@/core/site/features";
import { CALENDAR_ID, isCalendarGame, isPredGame, loadTournament, ongoingTournaments, PRED_GAMES, type PredGame, type PredMatch } from "@/core/predictions/games";
import { lastSeason, seasonAt, seasonReward } from "@/core/predictions/season";
import { regionOf } from "@/games/lol/esport/region";
import { HowItWorks } from "@/esport/components/how-it-works";
import { WeeklyClaim } from "@/esport/components/weekly-claim";
import { Link } from "@/i18n/navigation";
import { GameTile } from "@/components/common/game-tile";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Predictions");
  return { ...(await autoSeo("/pronostics", t("metaTitle"))), description: t("pitch") };
}

const BADGE_TONE: Record<string, string> = {
  bronze: "border-[#c8401c]/60 text-[#e0764f]",
  silver: "border-foreground/30 text-muted-foreground",
  gold: "border-mustard/70 text-mustard-text",
  platinum: "border-teal/60 text-teal-text",
  diamond: "border-info/70 text-info-text",
  conqueror: "border-brand/70 text-brand-text",
};

/** "Team A vs Team B", each with its logo when the source gives one. */
function Versus({ m }: { m: PredMatch }) {
  const side = (i: 0 | 1) => (
    <span className="inline-flex items-center gap-1.5">
      {m.logos?.[i] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={m.logos[i]!} alt="" width={22} height={22} loading="lazy" className="size-[22px] shrink-0 object-contain" />
      )}
      {m.opponents[i]}
    </span>
  );
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
      {side(0)} <span className="text-muted-foreground">vs</span> {side(1)}
    </span>
  );
}

function Badge({ points, locale }: { points: number; locale: "fr" | "en" }) {
  const b = predictionBadge(points, locale);
  if (!b.name || !b.tier) return null;
  return <span className={cn("rounded-md border px-1.5 py-0.5 font-pixel text-xs leading-none", BADGE_TONE[b.tier.key])}>{b.name}</span>;
}

/** Reads the results of the tournaments that have waiting votes and settles them. Light: a few cached pages at most. */
async function settleAll(db: Db) {
  for (const game of PRED_GAMES.filter(isCalendarGame)) {
    if (!pandaEnabled()) break;
    const keys = await pendingKeys(db, game);
    const played = keys.length ? await pandaPastByIds(game as PandaGame, keys) : [];
    if (played?.length) await settleTournament(db, game, CALENDAR_ID, played.map((m) => ({ key: m.key, winner: m.winner, sides: m.opponents })));
  }
  for (const game of PRED_GAMES.filter((g) => !isCalendarGame(g)))
    for (const id of await pendingTournaments(db, game)) {
      const t = await loadTournament(game, id);
      if (!t) continue;
      await settleTournament(db, game, id, t.matches.map((m) => ({ key: m.key, winner: m.winner, sides: m.opponents })));
    }
}

const GAME_NAME: Record<PredGame, string> = { aoe4: "Age of Empires IV", sc2: "StarCraft II", lol: "League of Legends", cs2: "Counter-Strike 2", valorant: "Valorant", "pokemon-champions": "Pokémon Champions (VGC)" };

/** Where a match is shown on the site, where its vote buttons are. */
function matchHref(game: PredGame, tournament: string, key: string) {
  if (isCalendarGame(game)) return `/pronostics?jeu=${game}`;
  if (game === "aoe4") return `${tournamentHref(tournament)}?match=${encodeURIComponent(key)}`;
  if (game === "pokemon-champions") return `/pokemon-champions/esport/${tournament}`;
  return `/${game}/esport/tournois/${tournament}`;
}

async function Open({ now, games }: { now: number; games: PredGame[] }) {
  const t = await getTranslations("Predictions");
  const open: { game: PredGame; id: string; name: string; m: PredMatch }[] = [];
  const followed: { game: PredGame; id: string; name: string }[] = [];
  /** Followed tournaments whose matches are all still "to be determined": no vote can open yet. */
  const waiting: string[] = [];
  /** Followed tournaments with matches between two known sides but no published date: voting stays closed (a vote needs a start time). */
  const undated: string[] = [];
  await Promise.all(
    games.map(async (game) => {
      if (isCalendarGame(game)) return;
      const ids = await ongoingTournaments(game).catch(() => []);
      const loaded = await Promise.all(ids.map((id) => loadTournament(game, id).catch(() => null)));
      for (const tp of loaded) if (tp) followed.push({ game, id: tp.id, name: tp.name });
      for (const tp of loaded) {
        if (!tp || tp.matches.some((m) => votingState(m, now) === "open" || m.winner)) continue;
        if (tp.matches.some((m) => !m.date && m.opponents[0] && m.opponents[1])) undated.push(tp.name);
        else waiting.push(tp.name);
      }
      for (const tp of loaded) if (tp) for (const m of tp.matches) if (votingState(m, now) === "open") open.push({ game, id: tp.id, name: tp.name, m });
    }),
  );
  open.sort((a, b) => (a.m.date ?? "").localeCompare(b.m.date ?? ""));
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{t("toPredict")}</h2>
      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">{followed.length === 0 ? t("sourcesDown") : t("noneOpen")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {open.slice(0, 12).map(({ game, id, name, m }) => (
            <li key={`${game}:${id}:${m.key}`} className="overflow-hidden rounded-xl border border-border bg-card">
              <Link href={matchHref(game, id, m.key)} className="block p-3 text-sm hover:bg-muted/50">
                <span className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <GameTile game={game} className="size-5 shrink-0 rounded-md" />
                  <span className="line-clamp-2 min-w-0 break-words">{[GAME_NAME[game], name, matchDate(m.date)].filter(Boolean).join(" · ")}</span>
                </span>
                <Versus m={m} />
              </Link>
              {/* Vote and bet right here: no need to open the match first. */}
              <VoteSlot game={game} tournament={id} match={m} now={now} />
            </li>
          ))}
        </ul>
      )}
      {undated.length > 0 && <p className="rounded-lg border border-info/40 bg-info/10 p-3 text-sm">{t("undatedNote", { names: undated.join(", ") })}</p>}
      {waiting.length > 0 && <p className="rounded-lg border border-info/40 bg-info/10 p-3 text-sm">{t("waitingNote", { names: waiting.join(", ") })}</p>}
      {followed.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{t("followed")}</span>
          {followed.map((f) => (
            <Link key={`${f.game}:${f.id}`} href={f.game === "aoe4" ? tournamentHref(f.id) : f.game === "pokemon-champions" ? `/pokemon-champions/esport/${f.id}` : `/${f.game}/esport/tournois/${f.id}`} className="inline-flex min-h-10 items-center rounded-md border border-border px-2 hover:border-info">
              {f.name}
            </Link>
          ))}
        </p>
      )}
    </section>
  );
}

/** Matches of a PandaScore game: they have no tournament page on the site, so each one carries its vote buttons here. */
async function Calendar({ game, now, league, alone, vue }: { game: PredGame; now: number; league?: string; alone: boolean; vue: string }) {
  if (!pandaEnabled()) return null;
  const t = await getTranslations("Predictions");
  const all = await pandaUpcoming(game as PandaGame);
  if (!all) return <p className="text-sm text-muted-foreground">{t("calendarDown", { game: GAME_NAME[game] })}</p>;
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const leagueOf = (m: { label: string | null }) => m.label?.split(" · ")[0] ?? "";
  const open = all.filter((m) => votingState(m, now) === "open");
  // League filter (Martin, 15/12): leagues with a vote open, each with its region as a hint; only on a game page.
  const leagues = [...new Set(open.map(leagueOf).filter(Boolean))].sort();
  const major = league ? open.filter((m) => leagueOf(m) === league) : open;
  // Top tiers first when the calendar is long; the rest only fill in.
  const list = [...major.filter((m) => m.tier && "sab".includes(m.tier.toLowerCase())), ...major.filter((m) => !(m.tier && "sab".includes(m.tier.toLowerCase())))].slice(0, alone ? 60 : 10);
  list.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{GAME_NAME[game]}</h2>
      {alone && game === "lol" && leagues.length > 1 && (
        <nav aria-label={t("league")} className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted-foreground">{t("league")}</span>
          {[null, ...leagues].map((l) => (
            <Link
              key={l ?? "all"}
              href={`/pronostics?${[vue !== "matchs" && `vue=${vue}`, `jeu=${game}`, l && `ligue=${encodeURIComponent(l)}`].filter(Boolean).join("&")}`}
              aria-current={(league ?? null) === l ? "true" : undefined}
              title={l ? (regionOf(l, lang) ?? undefined) : undefined}
              className={cn("inline-flex min-h-10 items-center rounded-md border px-2", (league ?? null) === l ? "border-info bg-info/15" : "border-border text-muted-foreground hover:text-foreground")}
            >
              {l ?? t("allLeagues")}
            </Link>
          ))}
        </nav>
      )}
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noneOpen")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((m) => (
            <li key={m.key} className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="space-y-0.5 px-4 py-3 text-sm">
                <p className="truncate text-xs text-muted-foreground">{[m.label, matchDate(m.date)].filter(Boolean).join(" · ")}</p>
                <Versus m={m} />
              </div>
              <VoteSlot game={game} tournament={CALENDAR_ID} match={m} now={now} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Content({ search }: { search: Promise<{ tri?: string; jeu?: string; vue?: string; ligue?: string }> }) {
  const [t, locale] = await Promise.all([getTranslations("Predictions"), getLocale()]);
  const sp = await search;
  // One table with both columns (Martin, 12/12): the ranking is by points, then 1Coins.
  const by: Ranking = "points";
  const vue = sp.vue === "classement" || sp.vue === "mes" ? sp.vue : "matchs";
  const game = isPredGame(sp.jeu) && sp.jeu !== "cs2" && !isPausedGame(sp.jeu) ? sp.jeu : null;
  const games = game ? [game] : PRED_GAMES.filter((g) => g !== "cs2" && g !== "valorant" && !isPausedGame(g) && (!isCalendarGame(g) || pandaEnabled()));
  const topOf = (voted: boolean) => (
    <>
      <nav aria-label={t("title")} className="flex flex-wrap gap-1.5 border-b border-border pb-2 text-sm">
        {(["matchs", "classement", "mes"] as const).map((v) => (
          <Link
            key={v}
            href={`/pronostics?${[v !== "matchs" && `vue=${v}`, game && `jeu=${game}`].filter(Boolean).join("&")}`}
            aria-current={vue === v ? "page" : undefined}
            className={cn("rounded-lg px-3 py-1.5", vue === v ? "bg-info/15 font-semibold" : "text-muted-foreground hover:text-foreground")}
          >
            {t(v === "matchs" ? "tabMatches" : v === "classement" ? "tabBoard" : "tabMine")}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("games")} className="flex flex-wrap gap-1.5 text-xs">
        {[null, ...PRED_GAMES.filter((g) => g !== "cs2" && g !== "valorant" && !isPausedGame(g))].map((g) => (
          <Link
            key={g ?? "all"}
            href={`/pronostics?${[vue !== "matchs" && `vue=${vue}`, g && `jeu=${g}`].filter(Boolean).join("&")}`}
            aria-current={game === g ? "true" : undefined}
            title={g ? GAME_NAME[g] : undefined}
            className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1", game === g ? "border-info bg-info/15" : "border-border text-muted-foreground hover:text-foreground")}
          >
            {g ? (
              <>
                <GameTile game={g} className="size-6 rounded-md" />
                <span className="sr-only">{GAME_NAME[g]}</span>
              </>
            ) : (
              t("allGames")
            )}
          </Link>
        ))}
      </nav>
    </>
  );
  const lang = locale === "en" ? "en" : "fr";
  await io();
  const now = requestTime();
  const c = await currentUser();
  if (!c)
    return (
      <>
        {topOf(false)}
        {!hasDatabase() && <p className="text-muted-foreground">{t("unavailable")}</p>}
        {hasDatabase() && (
          <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground">
            {t("signIn")}
          </Link>
        )}
        <Suspense fallback={null}>
          <Open now={now} games={games} />
        </Suspense>
        {games.filter(isCalendarGame).map((g) => (
          <Suspense key={g} fallback={null}>
            <Calendar game={g} now={now} league={sp.ligue} alone={games.length === 1} vue={vue} />
          </Suspense>
        ))}
      </>
    );

  // Settling reads results from outside and used to hold the whole page back: it now runs once the page is sent (the next visit shows it).
  const db = c.db;
  after(() => settleAll(db).catch(() => undefined));
  // Coins of the badge tiers earned in any game, paid once each.
  const badgeCoins = await claimBadgeCoins(c.db, c.user.id);
  const claimed = await weeklyClaimed(c.db, c.user.id);
  // One ranking query for the table and for "my place" (it used to run twice, the second time for every player).
  const [ranking, mine, w] = await Promise.all([
    leaderboard(c.db, game, 10000, by),
    userPredictions(c.db, c.user.id, game, 20),
    wallet(c.db, c.user.id),
  ]);
  const board = ranking.slice(0, 30);
  const me = standingIn(ranking, c.user.id);
  const past = vue === "classement" ? await lastSeason(c.db).catch(() => null) : null;
  return (
    <>
      {topOf(Boolean(me))}
      <Card size="sm" className="featured-gold max-sm:order-5">
        <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <p className="text-xs text-muted-foreground">{t("yourPoints")}</p>
            <p className="font-pixel text-3xl tabular-nums">{me?.points ?? 0}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t("coinsBalance")}</p>
            <p className="font-pixel text-3xl text-mustard-text tabular-nums">
              {w.balance} <span className="text-base">{COIN}</span>
            </p>
            <p className="text-xs text-muted-foreground">{t("coinsBreakdown", { start: START_COINS, bets: w.bets, grants: w.grants })}</p>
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

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm max-sm:order-5">
        {claimed ? <p className="text-muted-foreground">{t("weeklyClaimed")}</p> : <WeeklyClaim amount={WEEKLY_COINS} />}
        {badgeCoins > 0 && <p className="font-medium text-success">{t("badgeCoins", { n: badgeCoins })}</p>}
      </div>

      {vue === "matchs" && (
        <>
          <Suspense fallback={<p className="text-sm text-muted-foreground">{t("loading")}</p>}>
            <Open now={now} games={games} />
          </Suspense>
          {games.filter(isCalendarGame).map((g) => (
            <Suspense key={g} fallback={null}>
              <Calendar game={g} now={now} league={sp.ligue} alone={games.length === 1} vue={vue} />
            </Suspense>
          ))}
        </>
      )}

      <div className="grid gap-8">
        {vue === "classement" && <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("leaderboard")}</h2>
          {board.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("emptyBoard")}</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="w-8 py-2 font-normal">#</th>
                  <th className="py-2 font-normal">{t("colPlayer")}</th>
                  <th className="py-2 text-right font-normal">{t("colPoints")}</th>
                  <th className="py-2 text-right font-normal">{COIN}</th>
                  <th className="hidden py-2 text-right font-normal sm:table-cell">{t("colRecord")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-foreground/10">
                {board.map((s, i) => (
                  <tr key={s.userId} className={cn(s.userId === c.user.id && "font-semibold")}>
                    <td className="py-2 text-muted-foreground tabular-nums">{i + 1}</td>
                    <td className="py-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate">{s.name}</span>
                        <Badge points={s.points} locale={lang} />
                      </span>
                    </td>
                    <td className="py-2 text-right tabular-nums">{s.points}</td>
                    <td className="py-2 text-right tabular-nums">{s.coins}</td>
                    <td className="hidden py-2 text-right text-muted-foreground tabular-nums sm:table-cell">{s.won}/{s.won + s.lost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {past && past.rows.length > 0 && (
            <div className="space-y-1 pt-4">
              <h3 className="text-sm font-semibold">{t("pastSeason", { season: past.season })}</h3>
              <ol className="text-sm text-muted-foreground">
                {past.rows.map((r) => (
                  <li key={r.rank} className="flex gap-3 py-0.5">
                    <span className="w-6 tabular-nums">{r.rank}</span>
                    <span className="min-w-0 flex-1 truncate">{r.name}</span>
                    {seasonReward(r.rank) > 0 && <span className="text-xs text-mustard-text">{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : t("seasonTop10")} +{seasonReward(r.rank)}</span>}
                    <span className="tabular-nums">{r.points}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>}
        {vue === "mes" && <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("history")}</h2>
          {mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noVotesYet")}</p>
          ) : (
            <ul className="divide-y divide-foreground/10 text-sm">
              {mine.map((p) => (
                <li key={`${p.tournament}:${p.matchKey}`} className="flex items-center gap-3 py-2">
                  <Link href={matchHref(p.game as PredGame, p.tournament, p.matchKey)} className="min-w-0 flex-1 truncate hover:text-brand-text hover:underline">
                    <span className="font-medium">{p.pickName}</span> <span className="text-muted-foreground">({p.sides[0]} vs {p.sides[1]})</span>
                  </Link>
                  <span className={cn("shrink-0 text-xs", p.status === "won" ? "text-success" : "text-muted-foreground")}>
                    {p.status === "won" ? `+${p.points}${p.stake > 0 ? ` · +${p.payout - p.stake} ${COIN}` : ""}` : p.status === "lost" && p.stake > 0 ? `${t("lost")} · -${p.stake} ${COIN}` : t(p.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>}
      </div>
    </>
  );
}

/** Tells when the running season ends: points and 1Coins restart then (seasons last a quarter, from 2027). */
async function SeasonNotice() {
  await io();
  const season = seasonAt(requestTime());
  const t = await getTranslations("Predictions");
  const locale = await getLocale();
  const date = new Date(season.endsAt).toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
  return <p className="text-sm font-medium text-mustard-text">{t("seasonNotice", { date })}</p>;
}

export default async function PredictionsPage({ searchParams }: { searchParams: Promise<{ tri?: string; jeu?: string; vue?: string; ligue?: string }> }) {
  const t = await getTranslations("Predictions");
  return (
    <div className="flex flex-col gap-8">
      <div className="space-y-2">
        <h1 className="font-pixel text-3xl">{t("title")}</h1>
        <p className="text-muted-foreground">{t("pitch")}</p>
        {/* The rules, the season and the three steps sit in one fold (audit 23/12): the page opens on the matches. */}
        <HowItWorks voted>
          <div className="space-y-3 pb-2">
            <p className="text-sm text-muted-foreground">{t("rules")}</p>
            <Suspense fallback={null}>
              <SeasonNotice />
            </Suspense>
            <ol className="grid gap-2 text-sm sm:grid-cols-3">
              {(["how1", "how2", "how3"] as const).map((k, i) => (
                <li key={k} className="flex gap-3 rounded-lg border border-border p-3 max-sm:gap-2 max-sm:p-2 max-sm:text-xs">
                  <span className="font-pixel text-brand-text">{i + 1}</span>
                  <span>{t(k)}</span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-muted-foreground">{t("earnHelp")}</p>
          </div>
        </HowItWorks>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">{t("loading")}</p>}>
        <Content search={searchParams} />
      </Suspense>
      <PageSources summary={
          <>
            <a className="underline underline-offset-2" href="https://liquipedia.net">Liquipedia</a>, <a className="underline underline-offset-2" href="https://pandascore.co">PandaScore</a>
          </>
        }>{t("source")}</PageSources>
    </div>
  );
}
