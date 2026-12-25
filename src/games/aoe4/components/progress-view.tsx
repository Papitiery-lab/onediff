import { FoldSection } from "@/components/common/fold-section";
import { pick } from "@/i18n/format";
import { timed } from "@/core/site/perf";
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
import { getPlayer, getSeasonPeaks, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { byModeOrder, civLabel, isListedMode, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { gameReads } from "@/games/aoe4/gamification/game-reads";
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
import { getGoalPicks, listGoals } from "@/games/aoe4/gamification/personal-goals";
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
import { themeForWeakPoint, type Theme } from "@/games/aoe4/tips/tags";
import { focusOnGoal } from "@/app/[locale]/aoe4/progression/actions";
import { ChevronDown } from "lucide-react";
import { TwentyReportCard } from "./twenty-report-card";
import { REPORT_GAMES, twentyReport } from "@/games/aoe4/gamification/twenty-report";


export type ProgressSearch = { ids?: string; mode?: string; compte?: string; objectif?: string };
type Search = ProgressSearch;
const BASELINE = 10;
const SUMMARY_WAIT_MS = 1500;

/** Detailed facts for the games we may analyse, at most `limit`: stored reads first, the others from their aoe4world summary (game-reads.ts). */
async function factsFor(games: AccountGame[], limit: number): Promise<FactsById> {
  const { reads } = await gameReads(games.slice(0, limit), SUMMARY_WAIT_MS);
  return new Map([...reads].map(([id, r]) => [id, r.facts]));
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

/** One goal of the plan: its state on the last game read, its streak this week, and the detail on demand. */
function PlanGoalRow({ g, tip }: { g: Goal; tip?: MatchedInsight }) {
  const t = useTranslations("Aoe4Progress");
  const tp = useTranslations("Aoe4Plan");
  const lang = useLocale();
  const skill = g.results !== undefined;
  const last = skill && g.results!.length > 0 ? g.results![g.results!.length - 1] : null;
  // « Tout près » : the last game missed the mark by less than 15 %.
  const lastValue = g.curve?.values[g.curve.values.length - 1];
  const close = last === false && g.curve !== undefined && lastValue !== undefined && Math.abs(lastValue - g.curve.limit) <= 0.15 * Math.abs(g.curve.limit);
  const state = last === true ? "ok" : close ? "close" : last === false ? "retry" : "none";
  const tone = { ok: "text-success", close: "text-brand-text", retry: "text-info-text", none: "" }[state];
  const label = g.done ? t("goalDone") : tp("stateNone");
  const tipText = tip ? (lang === "en" && tip.en ? tip.en : tip.fr) : null;
  const dot = { ok: "bg-success", close: "bg-brand", retry: "bg-info", none: "bg-muted" }[state];
  return (
    <details className="group/goal min-w-0 flex-1 py-1" data-motion="1">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <span className={`size-3 shrink-0 ${dot}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{g.title}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {state === "none" ? (
              label
            ) : (
              <>
                {tp("lastGame")} {lastValue !== undefined && g.curve && <>{fmt(Math.round(lastValue * 10) / 10, g.curve.unit)}, </>}
                <span className={`font-semibold ${tone}`}>{{ ok: tp("stateOk"), close: tp("stateClose"), retry: tp("stateRetry"), none: "" }[state]}</span>
                {" · "}
                <span className="whitespace-nowrap">{g.done ? tp("weekDone") : tp("weekOf", { n: g.progress, of: g.target })}</span>
              </>
            )}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-pixel text-base tabular-nums">
            {g.progress}
            <span className="text-xs text-muted-foreground"> / {g.target}</span>
          </span>
          <span className="block text-xs text-muted-foreground">{tp("streak")}</span>
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open/goal:rotate-180" />
      </summary>
      <div className="space-y-2 pb-3">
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
        {/* The curve only where there is room for it (maquette UI/UX, 24/12). */}
        {g.curve && (
          <div className="hidden md:block">
            <GoalCurve curve={g.curve} />
          </div>
        )}
        {tip && tipText && (
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs leading-relaxed">
            <span className="font-medium">{t("whatTheProsSay")} </span>
            {shortTip(tipText)}{" "}
            <a href={tip.link} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-text underline-offset-4 hover:underline">
              {t("see")}
            </a>
          </p>
        )}
      </div>
    </details>
  );
}

/** The step of the beginner path (1 to 6, order of `PATHS.debutant`) that trains each theme. */
const PATH_STEP_OF_THEME: Partial<Record<Theme, number>> = { economy: 1, build: 2, defense: 3, army: 5, map: 6 };

function PlanFigure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-muted/40 px-3 py-2">
      <dd className="font-pixel text-lg tabular-nums">{children}</dd>
      <dt className="text-xs text-muted-foreground">{label}</dt>
    </div>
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
  const [lang, t, sp, th, tp, tw] = await Promise.all([getLocale() as Promise<Lang>, getTranslations("Aoe4Progress"), searchParams, getTranslations("Aoe4Habits"), getTranslations("Aoe4Plan"), getTranslations("Aoe4Week")]);
  const tpl = tp as unknown as (key: string, values?: Record<string, number | string>) => string;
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
  const body = timed("progress.review", async () => {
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
    const facts = await factsFor([...new Map([...week, ...baseline, ...recent, ...report20].map((g) => [g.game.game_id, g])).values()], 40);

    setAnalysisLang(lang);
    const a = assess(baseline, facts);
    const challenge = civChallenge(history);
    // The player's own picks replace the automatic goals (Martin, 14/12), on their own page only.
    const me = meP ? await meP : null;
    const picks = me ? await getGoalPicks(me.db, me.user.id).catch(() => []) : [];
    const report = twentyReport(report20, facts);
    // The next thing to work on is always the weakest axis of the review; its goal, when the catalogue has one for that
    // measure, and the step of the beginner path on the same theme.
    const weakest = [...a.axes].sort((x, y) => x.score - y.score)[0];
    const weakTheme = weakest ? themeForWeakPoint(weakest.key) : null;
    const pathStep = weakTheme ? PATH_STEP_OF_THEME[weakTheme] ?? null : null;
    const reportTrend = report.rating.recent !== null && report.rating.before !== null ? report.rating.recent - report.rating.before : null;
    const slots = weeklyGoals(a, week, facts, recent, picks);
    const goals = slots.filter((g): g is Goal => g !== null);
    const catalog = me ? goalCatalog(a, facts, recent) : [];
    const focusGoal = weakest ? catalog.find((c) => c.key === weakest.key) ?? null : null;
    const customised = picks.some((p) => p !== "auto");
    // « Ma semaine » counts the civilizations of the plan, like its page (every game when the plan has none).
    const planCivs = me ? new Set((await listGoals(me.db, me.user.id).catch(() => [])).map((g) => g.civ)) : new Set<string>();
    const planWeek = planCivs.size ? week.filter((g) => planCivs.has(g.me?.civilization ?? "")) : week;
    const weekCard = weekRecap(planWeek, [], facts, goals);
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
            <div className="grid gap-3 lg:grid-cols-2">
              <section id="objectifs-semaine" className="scroll-mt-24 space-y-2 rounded-xl border border-border bg-card/60 p-3 sm:p-4">
                <h3 className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
                  <Target className="size-4 self-center text-brand-text" aria-hidden /> {tp("objectivesTitle")}
                  <span className="text-xs font-normal text-muted-foreground">{tp("objectivesLead")}</span>
                </h3>
                <details className="text-xs text-muted-foreground">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-info-text">{tp("howItWorks")}</summary>
                  <p>
                    {customised ? t("picksLead", { hits: GOAL_HITS }) : t("goalsLead", { hits: GOAL_HITS })}
                    {me && <> {t("slotsHint")}</>}
                  </p>
                </details>
              <div className="divide-y divide-border">
                {slots.map((g, i) =>
                  me ? (
                    <GoalSlot
                      key={i}
                      row
                      index={i}
                      current={picks[i] ?? "auto"}
                      choices={catalog}
                      groups={(["eco", "safety", "onediff"] as const).map((k) => ({ key: k, label: t(`pickGroup.${k}`) }))}
                      labels={{ choose: t("slotChoose"), change: t("slotChange"), auto: t("slotAuto"), autoHelp: t("slotAutoHelp"), none: t("slotNone"), saving: t("slotSaving") }}
                    >
                      {g && <PlanGoalRow g={g} tip={goalTips.get(g.key)} />}
                    </GoalSlot>
                  ) : (
                    g && <PlanGoalRow key={g.key} g={g} tip={goalTips.get(g.key)} />
                  ),
                )}
              </div>
              </section>

              <section id="bilan" className="scroll-mt-24 space-y-3 rounded-xl border border-border bg-card/60 p-3 sm:p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <h3 className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
                    {tp("reviewTitle")} <span className="text-xs font-normal text-muted-foreground">{tp("reviewGames", { n: report.games || report20.length })}</span>
                  </h3>
                  {me && (
                    <Link href="/aoe4/progression/semaine" className="inline-flex min-h-11 items-center text-sm font-semibold text-info-text hover:underline">
                      {tw("title")}
                    </Link>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <PlanFigure label={tp("figResult")}>{tpl("record", { wins: report.wins, losses: report.losses })}</PlanFigure>
                  {report.rating.recent !== null && <PlanFigure label={tp("figRating")}>{report.rating.recent}</PlanFigure>}
                  {reportTrend !== null && (
                    <PlanFigure label={tp("figTrend")}>
                      <span className={reportTrend > 0 ? "text-success" : undefined}>
                        {reportTrend > 0 ? "+" : reportTrend < 0 ? "−" : ""}
                        {Math.abs(reportTrend)}
                      </span>
                    </PlanFigure>
                  )}
                  {lineStats.impact !== null && <PlanFigure label={tp("figImpact")}>{lineStats.impact}</PlanFigure>}
                </dl>
                <p className="text-xs text-muted-foreground">{tp("axes")}</p>
    {a.axes.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        {t("aoe4worldDoesnTHaveA")}</p>
    ) : (
      <div className="space-y-3">
          {[...a.axes].sort((x, y) => x.score - y.score).map((x) => (
            <div key={x.key} className="grid gap-x-3 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
              <div className="min-w-0 text-sm">
                <span className="block font-medium">{x.label}</span>
                <span className="block text-xs text-muted-foreground">{x.display}</span>
              </div>
              <Bar value={x.score} max={100} tone={axisTone(x)} />
            </div>
          ))}
      </div>
    )}
                <div className="space-y-2 rounded-lg border border-info/40 bg-info/10 p-3">
                  <p className="text-xs font-semibold text-info-text">{tp("nextTitle")}</p>
                  <p className="text-sm font-medium">
                    {weakest ? (
                      <>
                        {goals.length > 0 && goals.every((g) => g.done) && <>{tp("allDone")} </>}
                        {weakest.label} : {weakest.display}.
                      </>
                    ) : (
                      coachLine(a, s, goals)
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {me && weakest && focusGoal && !picks.includes(focusGoal.key) && !goals.some((g) => g.key === focusGoal.key) ? (
                      <form action={focusOnGoal}>
                        <input type="hidden" name="key" value={focusGoal.key} />
                        <button type="submit" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-bold text-on-brand btn-press">
                          {tp("makeGoal")}
                        </button>
                      </form>
                    ) : me && focusGoal ? (
                      <a href="#objectifs-semaine" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold">
                        {tp("alreadyGoal")}
                      </a>
                    ) : null}
                    <Link href="/aoe4/parcours" className="inline-flex min-h-11 items-center rounded-lg border border-info/60 px-4 text-sm font-semibold text-info-text hover:bg-info/10">
                      {pathStep ? tp("pathStep", { n: pathStep }) : tp("pathLink")}
                    </Link>
                  </div>
                </div>
                <TwentyReportCard r={report} lang={lang} />
              </section>
            </div>
        </>
      ),
      weekCard: me ? (
        <section className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
          <div>
            <h3 className="text-base font-semibold">{tw("title")}</h3>
            <p className="text-sm text-muted-foreground">
              {planWeek.length === 0 ? (
                tw("cardEmpty")
              ) : (
                <>
                  {tw("cardLead", { wins: weekCard.wins, games: weekCard.games })}
                  {weakest && <> {weakest.score >= 50 ? tw("cardLeadGood", { label: weakest.label }) : tw("cardLeadWork", { label: weakest.label })}</>}
                </>
              )}
            </p>
          </div>
          {planWeek.length > 0 && (
            <dl className="flex flex-wrap gap-x-6 gap-y-2">
              <div>
                <dd className="font-pixel text-xl tabular-nums">{tpl("record", { wins: weekCard.wins, losses: weekCard.losses })}</dd>
                <dt className="text-xs text-muted-foreground">{tw("cardGames", { n: weekCard.games })}</dt>
              </div>
              {weekCard.ratingGain !== null && (
                <div>
                  <dd className={`font-pixel text-xl tabular-nums ${weekCard.ratingGain > 0 ? "text-success" : ""}`}>
                    {weekCard.ratingGain > 0 ? "+" : weekCard.ratingGain < 0 ? "−" : ""}
                    {Math.abs(weekCard.ratingGain)}
                  </dd>
                  <dt className="text-xs text-muted-foreground">{tw("elo")}</dt>
                </div>
              )}
              {goals.length > 0 && (
                <div>
                  <dd className="font-pixel text-xl tabular-nums">
                    {goals.filter((g) => g.done).length}/{goals.length}
                  </dd>
                  <dt className="text-xs text-muted-foreground">{tw("goals")}</dt>
                </div>
              )}
            </dl>
          )}
          <Link href="/aoe4/progression/semaine" className="flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-bold text-on-brand btn-press">
            {tw("cardSee")}
          </Link>
        </section>
      ) : null,
      filter: (
            <FilterLinks
              label={t("mode")}
              current={mode ?? "all"}
              items={[
                { value: "all", label: t("allModes"), href: withParams(PATH, keep, { mode: undefined }) },
                ...modes.map((m) => ({ value: m, label: modeLabel(m, lang), href: withParams(PATH, keep, { mode: m }) })),
              ]}
            />
      ),
      rest: (
        <>
            {/* Badges are saved for the signed-in player's accounts added up, not for one account alone or a profile opened by link. */}
            {!sp.ids && !one && (
              <Suspense fallback={null}>
                <BadgeSync profileIds={ids} week={weekProgress} weekId={since.toISOString().slice(0, 10)} />
              </Suspense>
            )}
        <FoldSection title={<>{tp("streaksTitle")}</>}>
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
        </FoldSection>
        </>
      ),
      badges: (
          <FoldSection id="badges" title={<>{t("badgesOfTheWeek")}</>}>
            <Suspense fallback={<p className="text-sm text-muted-foreground">{t("computingYourBadges")}</p>}>
              <MomentBadges profileIds={ids} week={weekProgress} />
            </Suspense>
          </FoldSection>
      ),
    };
  });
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

      {/* « Mon plan » (Martin, 24/12) : one frame for the civilizations, the goals and the review; the rest of the page folds under it. */}
      <section id="mon-plan" className="featured-gold mr-2 mb-2 scroll-mt-24 space-y-3 p-3 sm:p-5">
        <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <h2>{tp("title")}</h2>
            <p className="text-sm text-muted-foreground">{tp("lead")}</p>
          </div>
          <Suspense fallback={<div className="h-11 w-44" aria-hidden />}>{body.then((b) => b.filter)}</Suspense>
        </header>
        {!embedded && !sp.ids && <Suspense fallback={<div className="h-44 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>{body.then((b) => b.weekCard)}</Suspense>}
        {!embedded && !sp.ids && (
          <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
            <PersonalGoals profileIds={mine} path={PATH} status={sp.objectif} />
          </Suspense>
        )}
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
      </section>

      <h2 className="pt-2 text-sm font-semibold text-muted-foreground">{tp("restTitle")}</h2>

      {!embedded && (
        <FoldSection id="saison" title={<>{tp("season")}</>}>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
            <Seasons id={ids[0]} />
          </Suspense>
        </FoldSection>
      )}

      <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">…</p>}>
        <BadgeShowcase profileIds={ids} own={!sp.ids} />
      </Suspense>

      <Suspense fallback={null}>{body.then((b) => b.rest)}</Suspense>


      <FoldSection id="ligues" title={<>{th("leaguesTitle")}</>}>
        <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
          <LeagueCards profileIds={ids} />
        </Suspense>
      </FoldSection>

      <FoldSection id="cote" title={<>{t("ratingCurvesTitle")}</>}>
        <Suspense fallback={<div className="aspect-[720/150] w-full animate-pulse rounded-xl bg-muted/40" aria-hidden />}>
          <RatingCurves id={ids[0]} />
        </Suspense>
      </FoldSection>

      <FoldSection id="habitudes" title={<>{th("habitsTitle")}</>}>
        <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">{t("readingYourLatestGames")}</p>}>
          <HabitCards profileIds={ids} />
        </Suspense>
      </FoldSection>

      <Suspense fallback={null}>{body.then((b) => b.badges)}</Suspense>

      <FoldSection title={<>{t("civilizationMasteries")}</>}>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("computingYourMasteries")}</p>}>
          <CivMasteries profileIds={ids} />
        </Suspense>
      </FoldSection>

      <FoldSection title={<>{t("yourPlayStyle")}</>}>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("readingYourLatestGames")}</p>}>
          <StyleBadges profileIds={ids} own={!sp.ids} />
        </Suspense>
      </FoldSection>

      <FoldSection title={<>{t("yourRhythm")}</>}>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("readingYourPlaySchedule")}</p>}>
          <RhythmBadges profileIds={ids} />
        </Suspense>
      </FoldSection>

      <Suspense fallback={null}>
        <MetaBadges profileIds={ids} />
      </Suspense>

      <GamificationHelp />
    </>
  );
}

