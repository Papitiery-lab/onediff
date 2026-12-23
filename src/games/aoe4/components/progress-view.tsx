import { pick } from "@/i18n/format";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import { getTranslations, getLocale } from "next-intl/server";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { Flame, Medal, Target, Trophy } from "lucide-react";
import { GoalSlot } from "@/games/aoe4/components/goal-slot";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { MyProfileHeader } from "@/games/aoe4/components/my-profile-header";
import { mergeGames, parseProfileIds, type AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { summaryOrNull, getPlayer, getSeasonPeaks, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { byModeOrder, civLabel, isListedMode, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { computeFacts, type GameFacts } from "@/games/aoe4/analysis/aoe4";
import { ageupKind, rankGroup } from "@/games/aoe4/analysis/age-benchmark";
import { bracketOf, myMarks } from "@/games/aoe4/analysis/rank-marks";
import { income10Of, unitCosts } from "@/games/aoe4/analysis/economy";
import { oneDiffRating } from "@/games/aoe4/analysis/rating";
import { compositionsByPhase } from "@/games/aoe4/analysis/compositions";
import { impactPoints } from "@/games/aoe4/analysis/mvp";
import { endStatuses } from "@/games/aoe4/analysis/scoreboard";
import { townCenterIdle } from "@/games/aoe4/analysis/missed";
import { playerSplits } from "@/games/aoe4/analysis/player-split";
import { countedVillagerDeaths } from "@/games/aoe4/analysis/villager-losses";
import { getUnitCosts, getUnits } from "@/games/aoe4/data/counters";
import { Sparkline } from "@/components/common/sparkline";
import {
  assess,
  civChallenge,
  coachLine,
  GOAL_HITS,
  goalCatalog,
  streaks,
  weekStart,
  weeklyGoals,
  type Axis,
  type FactsById,
  type Goal,
} from "@/games/aoe4/coach/coach";
import { FOCUS_TOPICS, proInsightsFor, type MatchedInsight } from "@/games/aoe4/analysis/pro-insights";
import { HabitCards } from "@/games/aoe4/components/habit-cards";
import { RatingCurves } from "@/games/aoe4/components/rating-curves";
import { LeagueCards } from "@/games/aoe4/components/league-cards";
import { CivMasteries } from "@/games/aoe4/components/civ-masteries";
import { PersonalGoals } from "@/games/aoe4/components/personal-goals";
import { currentUser } from "@/core/account/current";
import { getGoalPicks } from "@/games/aoe4/gamification/personal-goals";
import { GamificationHelp } from "@/games/aoe4/components/gamification-help";
import { BadgeSync } from "@/games/aoe4/components/badge-sync";
import { AccountSwitch } from "@/games/aoe4/components/account-switch";
import { SeasonPanel } from "@/games/aoe4/components/season-panel";
import { BadgeShowcase } from "@/games/aoe4/components/badge-showcase";
import { MomentBadges } from "@/games/aoe4/components/moment-badges";
import { MetaBadges } from "@/games/aoe4/components/meta-badges";
import { RhythmBadges } from "@/games/aoe4/components/rhythm-badges";
import { StyleBadges } from "@/games/aoe4/components/style-badges";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";
import { weekRecap } from "@/games/aoe4/gamification/week-recap";
import { WeekRecapCard } from "./week-recap-card";
import { TwentyReportCard } from "./twenty-report-card";
import { REPORT_GAMES, twentyReport } from "@/games/aoe4/gamification/twenty-report";


export type ProgressSearch = { ids?: string; mode?: string; compte?: string; objectif?: string };
type Search = ProgressSearch;
const BASELINE = 10;
const SUMMARY_WAIT_MS = 1500;

/** Detailed facts for the games we may analyse (aoe4world summaries), at most `limit`. */
/** The same unit data as the game page, so the 1DIFF rating and the impact read the same here (cached for days). Started early, with the games list. */
const unitData = () => Promise.all([getUnits().catch(() => null), getUnitCosts().catch(() => null)]);

async function factsFor(games: AccountGame[], limit: number, data: ReturnType<typeof unitData>): Promise<FactsById> {
  const allowed = games.slice(0, limit);
  const out: FactsById = new Map();
  const [units, costs] = await data;
  const costOf = costs ? unitCosts(costs) : undefined;
  await Promise.all(
    allowed.map(async (g) => {
      // A summary not cached yet is waited for a moment only (Martin, 06/12: switching modes was slow);
      // its read goes on and fills the cache for the next visit.
      const summary = await Promise.race([summaryOrNull(g.account, g.game.game_id), new Promise<null>((r) => setTimeout(() => r(null), SUMMARY_WAIT_MS))]);
      const player = summary?.players.find((p) => Number(p.profileId) === g.account);
      if (!player) return;
      const facts = computeFacts(player) as GameFacts;
      // Ranked games are also read against the winners of the same mode and rank (coach axes).
      const bracket = bracketOf(rankGroup(g.me?.rating ?? g.me?.mmr));
      if (bracket && summary) {
        const kind = ageupKind(summary.leaderboard, summary.players.filter((p) => Number(p.team) === Number(player.team)).length);
        facts.rank = { kind, bracket, marks: myMarks(player, summary, income10Of(player, summary.duration), facts.averageBank) };
      }
      if (summary) {
        const rated = oneDiffRating(summary, g.account, units ? compositionsByPhase(summary, units, g.account) : []);
        const impact = impactPoints(summary, costOf).find((x) => x.profileId === g.account);
        const statuses = (endStatuses(summary, costOf).get(g.account) ?? []).map((x) => x.id);
        const idle = townCenterIdle(player, summary.duration);
        const split = costOf ? playerSplits(summary, costOf).find((x) => x.profileId === g.account) : undefined;
        const villagerDeaths = countedVillagerDeaths(player);
        facts.extra = {
          rating: rated && !rated.short ? rated.score : null,
          impact: impact ? impact.points : null,
          impactShare: impact ? impact.teamShare : null,
          pressure: impact ? impact.villagersKilled + impact.villagersDenied : null,
          teamGame: summary.players.filter((p) => Number(p.team) === Number(player.team)).length > 1,
          mvp: statuses.includes("mvp"),
          aggressor: statuses.includes("aggressor"),
          idle: idle ? Math.round((100 * idle.idle) / idle.window) : null,
          vLost10: summary.duration >= 600 ? villagerDeaths.filter((t) => t <= 600).length : null,
          vLost: impact ? impact.villagersLost : null,
          spent: split && split.total > 0 ? Math.round(100 * (1 - split.unspent / split.total)) : null,
        };
      }
      out.set(g.game.game_id, facts);
    }),
  );
  return out;
}

function Bar({ value, max, tone = "bg-brand" }: { value: number; max: number; tone?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden bg-muted" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className={`h-full ${tone}`} style={{ width: `${Math.round((100 * value) / Math.max(1, max))}%` }} />
    </div>
  );
}

const axisTone = (a: Axis) => (a.score >= 70 ? "bg-success" : a.score >= 40 ? "bg-brand" : "bg-danger");

const fmt = (v: number, unit: string) =>
  unit === "time" ? `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, "0")}` : unit === "s" ? `${Math.round(v)} s` : unit === "%" ? `${Math.round(v)} %` : String(v).replace(".", ",");

/** The measure over the recent games, oldest on the left, with the target line: green dots reach it, red ones don't. */
function GoalCurve({ curve }: { curve: NonNullable<Goal["curve"]> }) {
  const t = useTranslations("Aoe4Progress");
  const { values, limit, better, unit } = curve;
  if (values.length < 2) return null;
  const ok = (v: number) => (better === "lower" ? v <= limit : v >= limit);
  const show = (v: number) => fmt(Math.round(v * 10) / 10, unit);
  return (
    <figure className="space-y-1">
      <Sparkline
        points={values.map((v) => ({ value: v, average: v, won: ok(v) }))}
        lowerIsBetter={better === "lower"}
        target={limit}
        targetLabel={t("targetLine", { value: show(limit) })}
        format={show}
        label={t("goalCurve", { n: values.length })}
      />
      <figcaption className="flex justify-between text-xs text-muted-foreground">
        <span>{t("goalCurve", { n: values.length })}</span>
        <span>{t("latestValue", { value: show(values[values.length - 1]) })}</span>
      </figcaption>
    </figure>
  );
}

/** The first sentence of a pro tip, cut short (Martin, 14/12: "trop long"); the link opens the whole tip. */
function shortTip(text: string, max = 120) {
  const first = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return first.length <= max ? first : `${first.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

function GoalCard({ g, tip }: { g: Goal; tip?: MatchedInsight }) {
  const t = useTranslations("Aoe4Progress");
  const lang = useLocale();
  const skill = g.results !== undefined;
  const status = g.done
    ? t("goalDone")
    : skill && g.results!.length === 0
      ? t("weekStarts")
      : skill
        ? t("hitsOf", { n: g.progress, of: g.target, games: g.results!.length })
        : t("progressOf", { n: g.progress, of: g.target });
  const tipText = tip ? (lang === "en" && tip.en ? tip.en : tip.fr) : null;
  return (
    <Card size="sm" className={g.done ? "border-success/60" : ""}>
      <CardContent className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <p className="font-medium">{g.title}</p>
          <span className={`shrink-0 text-right text-xs tabular-nums ${g.done ? "text-success" : "text-muted-foreground"}`}>{status}</span>
        </div>
        <Bar value={g.progress} max={g.target} tone={g.done ? "bg-success" : "bg-brand"} />
        <p className="text-sm text-muted-foreground">{g.detail}</p>
        {skill && g.results!.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>{t("thisWeek")}</span>
            {g.results!.map((r, i) => (
              <span key={i} title={r ? t("ok") : t("missed")} className={`grid size-4 place-items-center rounded-sm text-xs font-bold text-white ${r ? "bg-success" : "bg-danger/80"}`}>
                {r ? "✓" : "✗"}
              </span>
            ))}
          </div>
        )}
        {g.curve && <GoalCurve curve={g.curve} />}
        {tip && tipText && (
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs leading-relaxed">
            <span className="font-medium">{t("whatTheProsSay")}{" "}</span>
            {shortTip(tipText)}{" "}
            <a href={tip.link} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-text underline-offset-4 hover:underline">
              {t("see")}</a>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** Current season (solo and team) and past seasons of the main account, straight in the overview (Martin, 06/12). */
async function Seasons({ id }: { id: number }) {
  const [player, peaks] = await Promise.all([getPlayer(id).catch(() => null), getSeasonPeaks(id)]);
  return player ? <SeasonPanel player={player} peaks={peaks} /> : null;
}

/** `embedded`: on someone's profile tab, where the profile head already says whose it is. `path` is the page the filters link back to. */
export async function ProgressView({ searchParams, embedded = false, path = "/aoe4/progression" }: { searchParams: Promise<Search>; embedded?: boolean; path?: string }) {
  const PATH = path;
  // Independent reads together (they used to run one after the other).
  const [lang, t, sp, th] = await Promise.all([getLocale() as Promise<Lang>, getTranslations("Aoe4Progress"), searchParams, getTranslations("Aoe4Habits")]);
  const data = unitData();
  // By default all the player's own accounts added up; ?compte= narrows to one of them.
  const mine = sp.ids ? [] : await myProfiles();
  const one = mine.find((id) => String(id) === sp.compte);
  const ids = sp.ids ? parseProfileIds([sp.ids]) : one ? [one] : mine;
  const keep = { ids: embedded ? undefined : sp.ids, compte: one ? String(one) : undefined };
  if (ids.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-muted-foreground">{t("linkYourAccountsToFollow")}</p>
        <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          {t("linkMyAccounts")}</Link>
      </div>
    );
  }

  // The slow part (the games and their summaries) is read apart: the header, the seasons and the blocks that only need the
  // accounts show at once, and the review arrives when it is ready (first visit after a release: 16 s of blank, 23/12).
  const body = (async () => {
    const lists = await Promise.all(
      ids.map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: 50 }).catch(() => ({ games: [] }))).games })),
    );
    const all = mergeGames(lists);
    // The game kind (rm_2v2, qm_3v3…) tells 1v1 to 4v4 apart; the leaderboard merges team games.
    const modes = [...new Set(all.map((g) => g.game.kind))].filter(isListedMode).sort(byModeOrder);
    const mode = sp.mode && modes.includes(sp.mode) ? sp.mode : undefined;
    const history = mode ? all.filter((g) => g.game.kind === mode) : all;

    const baseline = history.slice(0, BASELINE);
    // "This week" depends on the current time: read it at request time, not while prerendering.
    await io();
    const since = weekStart(new Date());
    const week = history.filter((g) => new Date(g.game.started_at) >= since);
    // The week's games, the last 10 and the 15 the goal curves draw.
    const recent = history.slice(0, 15);
    // The last 20 for « Tes 20 dernières parties » (18/12): 5 more summaries than the goals read, cached.
    const report20 = history.slice(0, REPORT_GAMES);
    // The signed-in player's goal picks are read while the summaries load.
    const meP = !embedded && !sp.ids ? currentUser() : null;
    const facts = await factsFor([...new Map([...week, ...baseline, ...recent, ...report20].map((g) => [g.game.game_id, g])).values()], 40, data);

    setAnalysisLang(lang);
    const a = assess(baseline, facts);
    const challenge = civChallenge(history);
    // The player's own picks replace the automatic goals (Martin, 14/12), on their own page only.
    const me = meP ? await meP : null;
    const picks = me ? await getGoalPicks(me.db, me.user.id).catch(() => []) : [];
    const slots = weeklyGoals(a, week, facts, recent, picks);
    const goals = slots.filter((g): g is Goal => g !== null);
    const catalog = me ? goalCatalog(a, facts, recent) : [];
    const customised = picks.some((p) => p !== "auto");
    const s = streaks(history);
    // One pro tip per skill goal, picked for the civilization played the most (knowledge base).
    const topCiv = a.topCivs[0]?.civilization;
    const goalTips = new Map(
      goals.flatMap((g) => {
        const tip = topCiv && FOCUS_TOPICS[g.key] ? proInsightsFor({ civ: topCiv, opponents: [], map: "", focus: [g.key] }, "fr", 1)[0] : undefined;
        return tip ? [[g.key, tip] as const] : [];
      }),
    );
    // Averages of the last games that have a summary (the rating needs a long enough game).
    const extras = baseline.map((g) => facts.get(g.game.game_id)?.extra).filter((x) => !!x);
    const mean = (xs: (number | null | undefined)[]) => {
      const v = xs.filter((x): x is number => typeof x === "number");
      return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null;
    };
    const r1 = mean(extras.map((x) => x!.rating));
    const i1 = mean(extras.map((x) => x!.impact));
    const s1 = mean(extras.filter((x) => (x!.impactShare ?? 1) < 1).map((x) => x!.impactShare));
    const lineStats = { rating: r1 === null ? null : Math.round(r1), impact: i1 === null ? null : Math.round(i1), share: s1 === null ? null : Math.round(100 * s1) };
    const weekProgress = {
      games: week.length,
      ratingGain: week.some((g) => typeof g.me?.rating_diff === "number") ? week.reduce((n, g) => n + (g.me?.rating_diff ?? 0), 0) : null,
      goalsDone: goals.filter((g) => g.done).length,
      goalsTotal: goals.length,
    };
    return {
      top: (
        <>
            <FilterLinks
              label={t("mode")}
              current={mode ?? "all"}
              items={[
                { value: "all", label: t("allModes"), href: withParams(PATH, keep, { mode: undefined }) },
                ...modes.map((m) => ({ value: m, label: modeLabel(m, lang), href: withParams(PATH, keep, { mode: m }) })),
              ]}
            />

            {/* Badges are saved for the signed-in player's accounts added up, not for one account alone or a profile opened by link. */}
            {!sp.ids && !one && (
              <Suspense fallback={null}>
                <BadgeSync profileIds={ids} week={weekProgress} weekId={since.toISOString().slice(0, 10)} />
              </Suspense>
            )}

            <p className="rounded-xl border border-info/30 bg-info/10 px-4 py-3 text-sm font-medium">{coachLine(a, s, goals)}</p>

            {/* One quiet line instead of four cards (Martin, 14/12): wins, average 1DIFF rating and average impact of the last games. */}
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>
                {pick(lang, `${a.games} dernières parties : `, `Last ${a.games} games: `)}
                <span className="font-medium text-foreground tabular-nums">
                  {a.winRate === null ? "—" : `${lang === "en" ? `${a.winRate}%` : `${String(a.winRate).replace(".", ",")} %`}`}
                </span>{" "}
                <span className="tabular-nums">{pick(lang, `(${a.wins} V / ${a.games - a.wins} D)`, `(${a.wins} W / ${a.games - a.wins} L)`)}</span>
              </span>
              {lineStats.rating !== null && (
                <span>
                  {pick(lang, "Note 1DIFF moyenne : ", "Average 1DIFF rating: ")}
                  <span className="font-medium text-foreground tabular-nums">{lineStats.rating}</span>
                </span>
              )}
              {lineStats.impact !== null && (
                <span>
                  {pick(lang, "Impact moyen : ", "Average impact: ")}
                  <span className="font-medium text-foreground tabular-nums">{lineStats.impact}</span>
                  {lineStats.share !== null && <span className="tabular-nums">{pick(lang, ` (${lineStats.share} % de l'équipe)`, ` (${lineStats.share}% of the team)`)}</span>}
                </span>
              )}
            </p>

            {week.length > 0 && (
              <WeekRecapCard
                r={weekRecap(week, baseline.filter((g) => !week.includes(g)), facts, goals)}
                lang={lang}
              />
            )}
            <TwentyReportCard r={twentyReport(report20, facts)} lang={lang} />

            <section id="objectifs-semaine" className="scroll-mt-24 space-y-3">
              <h2 className="no-pixel flex items-center gap-2 text-lg font-semibold">
                <Target className="size-5 text-brand-text" /> {t("thisWeekSGoals")}</h2>
              <p className="text-sm text-muted-foreground">
                {customised ? t("picksLead", { hits: GOAL_HITS }) : t("goalsLead", { hits: GOAL_HITS })}
                {me && <> {t("slotsHint")}</>}</p>
              <div className="grid gap-3 md:grid-cols-3">
                {slots.map((g, i) =>
                  me ? (
                    <GoalSlot
                      key={i}
                      index={i}
                      current={picks[i] ?? "auto"}
                      choices={catalog}
                      groups={(["eco", "safety", "onediff"] as const).map((k) => ({ key: k, label: t(`pickGroup.${k}`) }))}
                      labels={{ choose: t("slotChoose"), change: t("slotChange"), auto: t("slotAuto"), autoHelp: t("slotAutoHelp"), none: t("slotNone"), saving: t("slotSaving") }}
                    >
                      {g && <GoalCard g={g} tip={goalTips.get(g.key)} />}
                    </GoalSlot>
                  ) : (
                    g && <GoalCard key={g.key} g={g} tip={goalTips.get(g.key)} />
                  ),
                )}
              </div>
            </section>

            {/* Goals the player picks (Martin, 14/12), on their own page only: all their accounts added up. */}
            {!embedded && !sp.ids && (
              <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">{t("readingYourLatestGames")}</p>}>
                <PersonalGoals profileIds={mine} path={PATH} status={sp.objectif} />
              </Suspense>
            )}

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">{t("reviewOfYour")}{" "}{a.games} {t("lastGames")}</h2>
              {a.axes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("aoe4worldDoesnTHaveA")}</p>
              ) : (
                <Card>
                  <CardContent className="space-y-4">
                    {a.axes.map((x) => (
                      <div key={x.key} className="space-y-1.5">
                        <div className="flex flex-col gap-x-3 text-sm sm:flex-row sm:justify-between">
                          <span className="font-medium">{x.label}</span>
                          <span className="text-muted-foreground">{x.display}</span>
                        </div>
                        <Bar value={x.score} max={100} tone={axisTone(x)} />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </section>

            <section className="grid gap-3 sm:grid-cols-3">
              <Card size="sm">
                <CardContent className="flex gap-3">
                  <Flame className={`size-6 shrink-0 ${s.currentKind === "win" ? "text-brand-text" : "text-muted-foreground"}`} />
                  <div>
                    <p className="font-medium">
                      {s.currentKind === "win" ? pick(lang, `${s.current} victoire${s.current > 1 ? "s" : ""} d'affilée`, `${s.current} win${s.current > 1 ? "s" : ""} in a row`) : s.currentKind === "loss" ? pick(lang, `${s.current} défaite${s.current > 1 ? "s" : ""} de suite`, `${s.current} loss${s.current > 1 ? "es" : ""} in a row`) : pick(lang, "Pas encore de série", "No streak yet")}
                    </p>
                    <p className="text-sm text-muted-foreground">{t("currentStreak")}</p>
                  </div>
                </CardContent>
              </Card>
              <Card size="sm">
                <CardContent className="flex gap-3">
                  <Trophy className="size-6 shrink-0 text-brand-text" />
                  <div>
                    <p className="font-medium">{s.bestWin} {t("wins")}</p>
                    <p className="text-sm text-muted-foreground">{t("bestStreakOverYour")}{" "}{history.length} {t("lastGames")}</p>
                  </div>
                </CardContent>
              </Card>
              <Card size="sm">
                <CardContent className="flex gap-3">
                  <Medal className="size-6 shrink-0 text-brand-text" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="font-medium">
                      {challenge ? t("challengeLine", { civ: civLabel(challenge.civilization, lang), games: challenge.games, next: challenge.next }) : t("noChallenge")}
                    </p>
                    {challenge && <Bar value={challenge.games - challenge.previous} max={challenge.next - challenge.previous} />}
                  </div>
                </CardContent>
              </Card>
            </section>
        </>
      ),
      badges: (
          <section id="badges" className="scroll-mt-24 space-y-3">
            <h2 className="text-lg font-semibold">{t("badgesOfTheWeek")}</h2>
            <Suspense fallback={<p className="text-sm text-muted-foreground">{t("computingYourBadges")}</p>}>
              <MomentBadges profileIds={ids} week={weekProgress} />
            </Suspense>
          </section>
      ),
    };
  })();
  // Both places below wait for it: a failure is reported there, not as an unhandled rejection here.
  body.catch(() => {});

  return (
    <>
      {!embedded && (
        <Suspense fallback={null}>
          {/* The accounts sit in the header line (Martin, 14/12). */}
          <MyProfileHeader
            ids={ids}
            aside={
              mine.length > 1 ? (
                <AccountSwitch
                  inline
                  accounts={mine}
                  current={one ?? "all"}
                  allHref={withParams(PATH, { mode: sp.mode }, {})}
                  accountHref={(id) => withParams(PATH, { mode: sp.mode }, { compte: String(id) })}
                />
              ) : undefined
            }
          />
        </Suspense>
      )}

      {!embedded && (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
          <Seasons id={ids[0]} />
        </Suspense>
      )}

      <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">…</p>}>
        <BadgeShowcase profileIds={ids} own={!sp.ids} />
      </Suspense>

      <Suspense
        fallback={
          <div className="space-y-3">
            <p className="animate-pulse text-sm text-muted-foreground">{t("computingYourReview")}</p>
            <div className="h-12 animate-pulse rounded-xl bg-muted/30" aria-hidden />
            <div className="h-44 animate-pulse rounded-xl bg-muted/30" aria-hidden />
            <div className="h-44 animate-pulse rounded-xl bg-muted/30" aria-hidden />
          </div>
        }
      >
        {body.then((b) => b.top)}
      </Suspense>

      <section id="ligues" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold">{th("leaguesTitle")}</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
          <LeagueCards profileIds={ids} />
        </Suspense>
      </section>

      <section id="cote" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold">{t("ratingCurvesTitle")}</h2>
        <Suspense fallback={<div className="aspect-[720/150] w-full animate-pulse rounded-xl bg-muted/40" aria-hidden />}>
          <RatingCurves id={ids[0]} />
        </Suspense>
      </section>

      <section id="habitudes" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold">{th("habitsTitle")}</h2>
        <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">{t("readingYourLatestGames")}</p>}>
          <HabitCards profileIds={ids} />
        </Suspense>
      </section>

      <Suspense fallback={null}>{body.then((b) => b.badges)}</Suspense>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("civilizationMasteries")}</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("computingYourMasteries")}</p>}>
          <CivMasteries profileIds={ids} />
        </Suspense>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("yourPlayStyle")}</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("readingYourLatestGames")}</p>}>
          <StyleBadges profileIds={ids} own={!sp.ids} />
        </Suspense>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("yourRhythm")}</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("readingYourPlaySchedule")}</p>}>
          <RhythmBadges profileIds={ids} />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <MetaBadges profileIds={ids} />
      </Suspense>

      <GamificationHelp />
    </>
  );
}

