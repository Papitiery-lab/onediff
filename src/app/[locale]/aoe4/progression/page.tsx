import { pick } from "@/i18n/format";
import { pageTitle } from "@/i18n/page-title";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import { getTranslations, getLocale } from "next-intl/server";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { Flame, Medal, Target, Trophy } from "lucide-react";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { AccountsSummary } from "@/components/common/accounts-summary";
import { MyProfileHeader } from "@/games/aoe4/components/my-profile-header";
import { mergeGames, parseProfileIds, type AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { summaryOrNull, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { byModeOrder, civLabel, isListedMode, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { computeFacts, type GameFacts } from "@/games/aoe4/analysis/aoe4";
import {
  assess,
  civChallenge,
  coachLine,
  streaks,
  weekStart,
  weeklyGoals,
  type Axis,
  type FactsById,
  type Goal,
} from "@/games/aoe4/coach/coach";
import { FOCUS_TOPICS, proInsightsFor, type MatchedInsight } from "@/games/aoe4/analysis/pro-insights";
import { HabitCards } from "@/games/aoe4/components/habit-cards";
import { LeagueCards } from "@/games/aoe4/components/league-cards";
import { CivMasteries } from "@/games/aoe4/components/civ-masteries";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";

export const generateMetadata = pageTitle("progress");

type Search = { ids?: string; mode?: string; compte?: string };
const PATH = "/aoe4/progression";
const BASELINE = 10;
const SUMMARY_WAIT_MS = 1500;

/** Detailed facts for the games we may analyse (aoe4world summaries), at most `limit`. */
async function factsFor(games: AccountGame[], limit: number): Promise<FactsById> {
  const allowed = games.slice(0, limit);
  const out: FactsById = new Map();
  await Promise.all(
    allowed.map(async (g) => {
      // A summary not cached yet is waited for a moment only (Martin, 06/12: switching modes was slow);
      // its read goes on and fills the cache for the next visit.
      const summary = await Promise.race([summaryOrNull(g.account, g.game.game_id), new Promise<null>((r) => setTimeout(() => r(null), SUMMARY_WAIT_MS))]);
      const player = summary?.players.find((p) => Number(p.profileId) === g.account);
      if (player) out.set(g.game.game_id, computeFacts(player) as GameFacts);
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
  unit === "time" ? `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, "0")}` : unit === "s" ? `${Math.round(v)} s` : String(v).replace(".", ",");

/** The measure over the recent games, oldest on the left, with the line to beat. */
function GoalCurve({ curve }: { curve: NonNullable<Goal["curve"]> }) {
  const t = useTranslations("Aoe4Progress");
  const { values, limit, better, unit } = curve;
  if (values.length < 2) return null;
  const max = Math.max(limit * 1.3, ...values);
  const w = 100;
  const h = 32;
  const x = (i: number) => (i * w) / (values.length - 1);
  const y = (v: number) => h - (Math.min(v, max) / max) * h;
  const ok = (v: number) => (better === "lower" ? v <= limit : v >= limit);
  return (
    <figure className="space-y-1">
      <svg viewBox={`-2 -2 ${w + 4} ${h + 4}`} className="h-10 w-full" preserveAspectRatio="none" aria-hidden>
        <line x1={0} x2={w} y1={y(limit)} y2={y(limit)} className="stroke-muted-foreground/50" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" className="stroke-foreground/60" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={2.2} className={ok(v) ? "fill-success" : "fill-danger"} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <figcaption className="flex justify-between text-[11px] text-muted-foreground">
        <span>{values.length} {t("lastGames")}</span>
        <span>
          {t("line")}{" "}{fmt(limit, unit)} {t("latest")}{" "}{fmt(values[values.length - 1], unit)}
        </span>
      </figcaption>
    </figure>
  );
}

function GoalCard({ g, tip }: { g: Goal; tip?: MatchedInsight }) {
  const t = useTranslations("Aoe4Progress");
  const lang = useLocale();
  return (
    <Card size="sm" className={g.done ? "border-success/60" : ""}>
      <CardContent className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <p className="font-medium">{g.title}</p>
          <span className={`shrink-0 text-right text-xs tabular-nums ${g.done ? "text-success" : "text-muted-foreground"}`}>
            {g.done ? pick(lang, "Objectif atteint", "Goal reached") : pick(lang, `${g.progress} réussite${g.progress > 1 ? "s" : ""} sur ${g.target}`, `${g.progress} of ${g.target} done`)}
          </span>
        </div>
        <Bar value={g.progress} max={g.target} tone={g.done ? "bg-success" : "bg-brand"} />
        <p className="text-sm text-muted-foreground">{g.detail}</p>
        {g.results && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>{t("thisWeek")}</span>
            {g.results.length === 0 ? (
              <span>{t("noAnalyzedGameYet")}</span>
            ) : (
              g.results.map((r, i) => (
                <span key={i} title={r ? t("ok") : t("missed")} className={`grid size-4 place-items-center rounded-sm text-[10px] font-bold text-white ${r ? "bg-success" : "bg-danger/80"}`}>
                  {r ? "✓" : "✗"}
                </span>
              ))
            )}
          </div>
        )}
        {g.curve && <GoalCurve curve={g.curve} />}
        {tip && (
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs leading-relaxed">
            <span className="font-medium">{t("whatTheProsSay")}{" "}</span>
            {tip.fr}{" "}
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
  const player = await getPlayer(id).catch(() => null);
  return player ? <SeasonPanel player={player} /> : null;
}

async function Progress({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Progress");
  const sp = await searchParams;
  const th = await getTranslations("Aoe4Habits");
  // By default all the player's own accounts added up; ?compte= narrows to one of them.
  const mine = sp.ids ? [] : await myProfiles();
  const one = mine.find((id) => String(id) === sp.compte);
  const ids = sp.ids ? parseProfileIds([sp.ids]) : one ? [one] : mine;
  const keep = { ids: sp.ids, compte: one ? String(one) : undefined };
  if (ids.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-muted-foreground">{t("linkYourAccountsToFollow")}</p>
        <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          {t("linkMyAccounts")}</Link>
      </div>
    );
  }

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
  // The last 10 losses: what comes back the most in them sets the week's goals.
  const losses = history.filter((g) => g.me?.result === "loss").slice(0, BASELINE);
  const facts = await factsFor([...new Map([...week, ...baseline, ...losses].map((g) => [g.game.game_id, g])).values()], 35);

  setAnalysisLang(lang);
  const a = assess(baseline, facts);
  // Level and rating change only mean something on one ladder (Martin, 06/12): the chosen mode,
  // else the ranked ladder (solo or team) played most in these games.
  const ladderOf = (g: AccountGame) => (g.game.leaderboard === "rm_solo" || g.game.leaderboard === "rm_team" ? g.game.leaderboard : null);
  const counts = (k: string) => history.filter((g) => ladderOf(g) === k).length;
  const ladder = mode ?? (counts("rm_solo") >= counts("rm_team") ? (counts("rm_solo") ? "rm_solo" : null) : "rm_team");
  const ladderGames = (mode ? history : history.filter((g) => ladderOf(g) === ladder)).slice(0, BASELINE);
  const rated = assess(ladderGames, new Map());
  const ladderName = ladder ? modeLabel(ladder, lang) : null;
  const challenge = civChallenge(history);
  const labelled = challenge && { ...challenge, civilization: civLabel(challenge.civilization, lang) };
  const goals = weeklyGoals(a, week, facts, labelled, losses, history.slice(0, 15));
  const s = streaks(history);
  // One pro tip per skill goal, picked for the civilization played the most (knowledge base).
  const topCiv = a.topCivs[0]?.civilization;
  const goalTips = new Map(
    goals.flatMap((g) => {
      const tip = topCiv && FOCUS_TOPICS[g.key] ? proInsightsFor({ civ: topCiv, opponents: [], map: "", focus: [g.key] }, "fr", 1)[0] : undefined;
      return tip ? [[g.key, tip] as const] : [];
    }),
  );
  const weekProgress = {
    games: week.length,
    ratingGain: week.some((g) => typeof g.me?.rating_diff === "number") ? week.reduce((n, g) => n + (g.me?.rating_diff ?? 0), 0) : null,
    goalsDone: goals.filter((g) => g.done).length,
    goalsTotal: goals.length,
  };

  return (
    <>
      <Suspense fallback={null}>
        <AccountsSummary games={["aoe4"]} />
      </Suspense>

      <Suspense fallback={null}>
        <MyProfileHeader ids={ids} />
      </Suspense>

      <Suspense fallback={null}>
        <AccountSwitch
          accounts={mine}
          current={one ?? "all"}
          allHref={withParams(PATH, { mode }, {})}
          accountHref={(id) => withParams(PATH, { mode }, { compte: String(id) })}
        />
      </Suspense>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Seasons id={ids[0]} />
      </Suspense>

      <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">…</p>}>
        <BadgeShowcase profileIds={ids} own={!sp.ids} />
      </Suspense>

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

      <section className="grid gap-3 sm:grid-cols-4">
        {[
          {
            label: ladderName ? t("estLevelIn", { ladder: ladderName }) : t("estLevel"),
            value: rated.level ?? "—",
            hint: rated.rating ? t("leagueHint", { rating: rated.rating, games: rated.games }) : "",
          },
          { label: pick(lang, `Victoires sur ${a.games} parties`, `Wins over ${a.games} games`), value: a.winRate === null ? "—" : lang === "en" ? `${a.winRate}%` : `${String(a.winRate).replace(".", ",")} %`, hint: pick(lang, `${a.wins} gagnées`, `${a.wins} won`) },
          {
            label: ladderName ? `${pick(lang, "Évolution de la cote", "Rating change")} · ${ladderName}` : pick(lang, "Évolution de la cote", "Rating change"),
            value: `${rated.ratingChange > 0 ? "+" : ""}${rated.ratingChange}`,
            hint: pick(lang, `points gagnés ou perdus sur tes ${rated.games} dernières parties`, `points won or lost over your last ${rated.games} games`),
          },
          { label: t("topCiv"), value: a.topCivs[0] ? civLabel(a.topCivs[0].civilization, lang) : "—", hint: a.topCivs[0] ? t("gamesN", { n: a.topCivs[0].games }) : "" },
        ].map((c) => (
          <Card key={c.label} size="sm">
            <CardHeader>
              <p className="text-xs text-muted-foreground">{c.label}</p>
              <CardTitle className="text-xl font-bold tabular-nums">{c.value}</CardTitle>
              {c.hint && <p className="text-xs text-muted-foreground">{c.hint}</p>}
            </CardHeader>
          </Card>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="no-pixel flex items-center gap-2 text-lg font-semibold">
          <Target className="size-5 text-brand-text" /> {t("thisWeekSGoals")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("drawnFromWhatComesUp")}{" "}{losses.length} {t("lastLossesEveryGameThis")}</p>
        <div className="grid gap-3 md:grid-cols-3">
          {goals.map((g) => (
            <GoalCard key={g.key} g={g} tip={goalTips.get(g.key)} />
          ))}
        </div>
      </section>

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
                  <div className="flex justify-between gap-3 text-sm">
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

      <section id="ligues" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold">{th("leaguesTitle")}</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
          <LeagueCards profileIds={ids} />
        </Suspense>
      </section>

      <section id="habitudes" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold">{th("habitsTitle")}</h2>
        <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">{t("readingYourLatestGames")}</p>}>
          <HabitCards profileIds={ids} />
        </Suspense>
      </section>

      <section id="badges" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold">{t("badgesOfTheWeek")}</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("computingYourBadges")}</p>}>
          <MomentBadges profileIds={ids} week={weekProgress} />
        </Suspense>
      </section>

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

export default function ProgressPage({ searchParams }: PageProps<"/[locale]/aoe4/progression">) {
  const t = useTranslations("Aoe4Progress");
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("myProgress")}</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("computingYourReview")}</p>}>
        <Progress searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
