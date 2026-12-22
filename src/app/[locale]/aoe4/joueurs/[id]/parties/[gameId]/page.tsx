import { mapName } from "@/games/aoe4/maps/maps";
import { pick } from "@/i18n/format";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { Link } from "@/i18n/navigation";
import { gamePageMetadata } from "@/games/aoe4/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { endStatuses, scoreboard, scoreCurves, CURVES } from "@/games/aoe4/analysis/scoreboard";
import { ScoreboardView } from "@/games/aoe4/components/scoreboard-view";
import { ScoreChart } from "@/games/aoe4/components/score-chart";
import { unitChoiceReadings } from "@/games/aoe4/analysis/choices";
import { defenseReadings, defenses } from "@/games/aoe4/analysis/defense";
import { DefenseTable } from "@/games/aoe4/components/defense-table";
import { ReadingList } from "@/games/aoe4/components/matchup-view";
import { ArrowLeft, CircleAlert, CircleCheck, Info } from "lucide-react";
import type { GamePlayer } from "@/games/aoe4/aoe4world/types";
import { getAgeupDistribution, getAgeupMatchups, getAgeupStats, getGame, getGameSummaryFromAnyPlayer, type Aoe4WorldError } from "@/games/aoe4/aoe4world/client";
import {
  ageupKind,
  compareAges,
  feudalLandmark,
  matchupReadings,
  rankGroup,
  referenceRow,
  timingReading,
  type AgeupKind,
  type RankGroup,
  type TimingReading,
} from "@/games/aoe4/analysis/age-benchmark";
import { compareToPro, pickProGame } from "@/games/aoe4/analysis/pro-reference";
import { getTopLadder } from "@/games/aoe4/tools/top-games";
import { ProReference, RankBenchmark, type RankBenchmarkData } from "@/games/aoe4/components/rank-benchmark";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { CivSlugFlag } from "@/games/aoe4/components/civ-flag";
import { LadderLine } from "@/games/aoe4/components/ladder-line";
import { playerLadders } from "@/games/aoe4/ladder";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import { analyzeGame, type Finding } from "@/games/aoe4/analysis/aoe4";
import { analyzeWholeGame, buildSteps, playedBuild } from "@/games/aoe4/analysis/game";
import { ageRace, detectOpening, missingVillagers, playerTitles, scoreLeaders, teamDuel } from "@/games/aoe4/analysis/insights";
import { AgeRaceView, AnalysisTabs, ANALYSIS_VIEWS, LeadersAndDuel, PlayersOverview, type PlayerInsight } from "@/games/aoe4/components/game-insights";
import { gameVerdict } from "@/games/aoe4/analysis/verdict";
import { villagerTimeline } from "@/games/aoe4/analysis/villagers";
import { AgeDetails, VillagerStrips } from "@/games/aoe4/components/game-verdict";
import { oneDiffRatings } from "@/games/aoe4/analysis/rating";
import { matchupReport } from "@/games/aoe4/analysis/matchup";
import { MatchupView } from "@/games/aoe4/components/matchup-view";
import { economyReport, unitCosts } from "@/games/aoe4/analysis/economy";
import { itemIconMap, pbgidIndex, stepPicture } from "@/games/aoe4/data/item-icons";
import { EconomyView } from "@/games/aoe4/components/economy-view";
import { RatingBadge, RatingPanel } from "@/games/aoe4/components/rating-badge";
import { RatingWhy } from "@/games/aoe4/components/rating-why";
import { ArmyChart } from "@/games/aoe4/components/army-chart";
import { BuildsFaceToFace } from "@/games/aoe4/components/builds-face-to-face";
import { compositionsByPhase } from "@/games/aoe4/analysis/compositions";
import { getUnitCosts, getUnits } from "@/games/aoe4/data/counters";
import { listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { proBuildRank } from "@/games/aoe4/aoe4guides/pro-builds";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import { compareToBuild, referenceCheckpoints, referenceSteps, villagerTimes } from "@/games/aoe4/analysis/build-compare";
import { BuildComparisonSection } from "@/games/aoe4/components/build-comparison";
import { PlayerSplitView } from "@/games/aoe4/components/player-split-view";
import { playerSplits } from "@/games/aoe4/analysis/player-split";
import { Compositions, EveryPlayer, Opportunities, TeamView } from "@/games/aoe4/components/game-report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Reveal } from "@/components/motion/reveal";
import { MapInGame } from "@/games/aoe4/maps/map-in-game";
import { ProInsights } from "@/games/aoe4/components/pro-insights";
import { KeyFigures } from "@/games/aoe4/components/game-synthesis";
import { keyFigures } from "@/games/aoe4/analysis/synthesis";
import { mvp } from "@/games/aoe4/analysis/mvp";
import { opportunitiesFrom, playerVerdicts } from "@/games/aoe4/analysis/verdicts";
import { guardedDefenseReadings, reflexReadings } from "@/games/aoe4/analysis/reflexes";
import { ROLE_LABEL } from "@/games/aoe4/analysis/team";
import { myMarks, rankRows } from "@/games/aoe4/analysis/rank-marks";
import { RankMarksView } from "@/games/aoe4/components/rank-marks-view";
import { TopPriorities } from "@/games/aoe4/components/top-priorities";
import { endStrip } from "@/games/aoe4/analysis/end-strip";
import { EndStripView, ReplayGuide } from "@/games/aoe4/components/end-strip";
import { FightTimeline } from "@/games/aoe4/components/fight-timeline";
import { proInsightsFor } from "@/games/aoe4/analysis/pro-insights";
import type { Priority } from "@/games/aoe4/analysis/priorities";
import type { TopItem } from "@/games/aoe4/components/top-priorities";

/** The knowledge-base subject of each Top 3 point (pro-insights FOCUS_TOPICS). */
const PRIORITY_FOCUS: Record<Priority["id"], string> = {
  bank: "bank",
  idle: "villagers",
  raids: "vLost20",
  fights: "trade",
  feudal: "feudal",
  choices: "trade",
  pros: "villagers",
  cover: "trade",
  reflex: "vLost20",
};

/** The knowledge-base subject of a "Resources one by one" warning, from its title. */
function readingFocus(title: string): string | null {
  if (/sacr|relic|reliq/i.test(title)) return null;
  if (/réserve|banked|dormaient|sitting idle/i.test(title)) return "bank";
  if (/Centre-ville|Town center|villageois|villager|Revenu|Income/i.test(title)) return "villagers";
  if (/Féodal|Feudal/i.test(title)) return "feudal";
  if (/Château|Castle/i.test(title)) return "castle";
  return "trade";
}
import { planCheck } from "@/games/aoe4/analysis/plan-check";
import { ProBenchmarksView } from "@/games/aoe4/components/pro-benchmarks-view";
import { playerMarks } from "@/games/aoe4/analysis/pro-benchmarks";
import { PlanCheckView } from "@/games/aoe4/components/plan-check-view";
import { modelFor } from "@/games/aoe4/tools/plan-view";
import { TEAM_CIVS, teamPlan, type TeamMode } from "@/games/aoe4/tools/teams";
import { mapSheet } from "@/games/aoe4/maps/maps";
import type { Phase } from "@/games/aoe4/analysis/compositions";
import { useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";

const KIND = {
  strength: { icon: CircleCheck, color: "text-success", ring: "border-success/60" },
  weakness: { icon: CircleAlert, color: "text-danger", ring: "border-danger/60" },
  info: { icon: Info, color: "text-muted-foreground", ring: "" },
} as const;

function FindingList({ title, items }: { title: string; items: Finding[] }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        {title}
      </h2>
      {items.map((f) => {
        const { icon: Icon, color, ring } = KIND[f.kind];
        return (
          <Card key={f.title} data-reveal size="sm" className={ring}>
            <CardContent className="flex gap-3">
              <Icon className={`mt-0.5 size-5 shrink-0 ${color}`} />
              <div>
                <p className="font-medium">{f.title}</p>
                <p className="text-muted-foreground">{f.detail}</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} data-reveal className="scroll-mt-32 text-lg font-semibold">
      {children}
    </h2>
  );
}

/** Builds of the civilization that can be compared: an age-up time or several villager steps. */
async function comparableBuilds(civ: string): Promise<BuildOrder[]> {
  const code = civCodeFromSlug(civ);
  if (!code) return [];
  const builds = await listBuildsWide(code).catch(() => []);
  return builds.filter((b) => b.ageTimings?.feudal || referenceCheckpoints(b).length >= 4);
}

async function Analysis({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; gameId: string }>;
  searchParams: Promise<{ build?: string; joueur?: string; vue?: string; focus?: string; pov?: string }>;
}) {
  const tx = await getTranslations("Aoe4GamePage");
  const { id: rawId, gameId: rawGame } = await params;
  const { build: buildId, joueur, vue, focus, pov: povParam } = await searchParams;
  const view = ANALYSIS_VIEWS.find((v) => v === vue) ?? "joueurs";
  const t = await getTranslations("GameAnalysis");
  const analysisLocale = await getLocale();
  const routeId = Number(rawId);
  const gameId = Number(rawGame);
  if (!Number.isInteger(routeId) || !Number.isInteger(gameId)) notFound();

  // Started together with the summary rather than after it: each is one cached read.
  const unitsP = getUnits().catch(() => null);
  const splitCostsP = getUnitCosts().catch(() => null);
  const gameP = getGame(routeId, gameId).catch(() => null);
  const iconsP = itemIconMap();
  iconsP.catch(() => {});
  const pbgidsP = pbgidIndex().catch(() => ({}));
  let summary;
  try {
    summary = await getGameSummaryFromAnyPlayer(routeId, gameId);
  } catch (e) {
    // The error crosses the cache boundary, so check its status rather than its class.
    // No player with a public match history, or an old or custom game: show the basic page instead.
    if ((e as Partial<Aoe4WorldError>).status === 404) return <BasicGame id={routeId} gameId={gameId} />;
    throw e;
  }
  // Another player of the game can be the point of view (?pov=): the whole page then reads as theirs.
  const povId = Number(povParam);
  const id = summary.players.some((p) => Number(p.profileId) === povId) ? povId : routeId;
  const result = analyzeGame(summary, id);
  if (!result) notFound();
  const { player, facts, findings } = result; // findings: neutral landmarks only (09/12)
  const report = analyzeWholeGame(summary, id);
  // The comparison is a bonus: the analysis still shows if data.aoe4world is unreachable.
  const [units, icons, splitCosts] = await Promise.all([unitsP, iconsP, splitCostsP]);
  setAnalysisLang(analysisLocale);
  const phases = units ? compositionsByPhase(summary, units, id) : [];
  // One cached aoe4guides request per civilization: the list already holds every step.
  // Compare the viewer by default, or the player picked in the section.
  const subject = summary.players.find((p) => String(p.profileId) === joueur) ?? player;
  const subjectFeudal = analyzeGame(summary, Number(subject.profileId))?.facts.feudalAt ?? null;
  const gap = (b: BuildOrder) => (subjectFeudal === null || !b.ageTimings?.feudal ? 9999 : Math.abs(b.ageTimings.feudal.t - subjectFeudal));
  // The build whose Feudal time is closest to the game comes first.
  // The builds and the rank benchmark don't depend on each other: both are read at once.
  const benchP = rankBenchmark(routeId, gameId, summary, player, result.facts);
  // Builds by the pros come first, then the closest to the game.
  const builds = (await comparableBuilds(subject.civilization)).sort((a, b) => proBuildRank(a) - proBuildRank(b) || gap(a) - gap(b)).slice(0, 6);
  setAnalysisLang(analysisLocale);
  const build = builds.find((b) => b.id === buildId) ?? builds[0] ?? null;
  const closestId = builds.reduce<BuildOrder | null>((best, b) => (gap(b) < 9999 && (!best || gap(b) < gap(best)) ? b : best), null)?.id ?? null;
  const comparison = build ? compareToBuild(subject, build, summary.duration) : null;
  // The build order really played next to the reference, step by step, over the same span.
  const refSteps = build ? referenceSteps(build) : [];
  const sideEnd = Math.min(summary.duration, Math.max(0, ...refSteps.map((s) => s.t)) + 60);

  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const mineIds = await myProfiles().catch(() => [] as number[]);
  const ownGames = mineIds.length > 1 && mineIds.includes(routeId);
  const comparePlayers = report.teams.flat().map((r) => ({
    profileId: r.profileId,
    name: r.player.name,
    civ: civLabel(r.player.civilization, lang),
    viewer: r.profileId === id,
  }));

  const costOf = splitCosts ? unitCosts(splitCosts) : undefined;
  const titles = playerTitles(summary, costOf);
  const insights = new Map<number, PlayerInsight>(
    report.teams.flat().map((r) => [
      r.profileId,
      { opening: detectOpening(r.player, r.facts), titles: titles.get(r.profileId) ?? [], missing: missingVillagers(r.player) },
    ]),
  );
  const teamOrder = report.teams.map((t) => t[0]?.team ?? 0);
  const teamNames = report.teams.map((_, i) => (i === 0 && report.me ? pick(lang, "Ton équipe", "Your team") : `${pick(lang, "Équipe", "Team")} ${i + 1}`));
  const race = ageRace(summary);
  const myTeam = Number(player.team);
  const opponentCivs = summary.players.filter((p) => Number(p.team) !== myTeam).map((p) => p.civilization);
  const bench = await benchP;
  // The viewer's mode and rank, for the winners' marks: from the rank benchmark, else from the game itself.
  const level = bench?.rank ? { kind: bench.kind, rank: bench.rank } : await gameLevel(routeId, gameId, summary, player);
  const pbgids = await pbgidsP;
  setAnalysisLang(analysisLocale);
  const face = report.teams.flat().map((r) => ({
    name: r.player.name,
    civ: civLabel(r.player.civilization, lang),
    team: teamOrder.indexOf(r.team),
    steps: buildSteps(r.player, 80).map((st) => ({
      at: st.at,
      type: st.type,
      ...stepPicture(pbgids, icons, st, r.player.civilization),
    })),
    ages: { feudal: r.facts.feudalAt, castle: r.facts.castleAt },
  }));
  const sideBySide = build
    ? {
        played: playedBuild(subject, sideEnd).map((st) => ({
          at: st.at,
          type: st.type,
          count: st.count,
          ...stepPicture(pbgids, icons, st, subject.civilization),
        })),
        reference: refSteps,
        villagers: villagerTimes(subject),
        end: sideEnd,
      }
    : null;
  const villagerRows = report.teams.flat().map((r) => ({
    profileId: r.profileId,
    name: r.player.name,
    civ: civLabel(r.player.civilization, lang),
    timeline: villagerTimeline(r.player, summary.duration),
  }));
  const ratings = oneDiffRatings(summary, phases);
  const ladders = await playerLadders(summary.players.map((x) => Number(x.profileId)));
  setAnalysisLang(analysisLocale);
  const matchup = matchupReport(summary, id);
  const economy = economyReport(summary, id, matchup?.fights ?? [], splitCosts ? unitCosts(splitCosts) : undefined);
  // Every strength and weakness of the page, for each player, from the one calibrated rule set (verdicts.ts).
  const verdicts = playerVerdicts(summary, { units, cost: splitCosts ? unitCosts(splitCosts) : undefined, viewer: { profileId: id, economy, phases, ages: bench?.ages ?? [], timings: bench?.timings ?? [] } });
  const mine = verdicts.get(id)!;
  const opportunities = opportunitiesFrom(verdicts, Number(player.team));
  const verdict = gameVerdict(summary, id, opportunities);
  const verdictsByPlayer = Object.fromEntries([...verdicts].map(([pid, v]) => [pid, { top: v.top.map((p) => ({ title: p.title, why: p.why })), strengths: v.strengths }]));
  const myAges = [
    facts.feudalAt !== null && { at: facts.feudalAt, label: pick(analysisLocale, "Féodal", "Feudal") },
    facts.castleAt !== null && { at: facts.castleAt, label: pick(analysisLocale, "Château", "Castle") },
    facts.imperialAt !== null && { at: facts.imperialAt, label: pick(analysisLocale, "Impérial", "Imperial") },
  ].filter((a): a is { at: number; label: string } => Boolean(a));
  const solo = summary.players.filter((p) => Number(p.team) === Number(player.team)).length === 1;
  const tc = await getTranslations("GameAnalysis.chart");
  setAnalysisLang(analysisLocale);
  const curves = scoreCurves(summary, splitCosts ? unitCosts(splitCosts) : undefined);
  const keyChoices = [...unitChoiceReadings(phases, player.name), ...guardedDefenseReadings(defenseReadings(summary, id, matchup?.fights ?? [], matchup?.villagerDeaths.mine ?? []), reflexReadings(summary, id))];
  const romanAges = myAges.map((a, i) => ({ at: a.at, label: ["II", "III", "IV"][i] }));
  const game = await gameP;
  setAnalysisLang(analysisLocale);
  const meInGame = game?.teams.flat().map((x) => ("player" in x ? x.player : (x as unknown as GamePlayer))).find((p) => p.profile_id === id);
  const eloDiff = meInGame?.rating_diff ?? meInGame?.mmr_diff ?? null;
  const startedAt = game?.started_at
    ? new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(game.started_at))
    : null;
  const myRating = ratings.find((r) => r.profileId === id);
  const mvpId = mvp(summary, costOf)?.profileId ?? null;
  const figures = keyFigures(myTeam, economy, curves, matchup);
  // The weak points the analysis found, to bring the pro advice that speaks to them first.
  const weakIds = new Set(mine.top.map((p) => p.id));
  const weakFocus = [
    (weakIds.has("idle") || weakIds.has("pros")) && "villagers",
    weakIds.has("bank") && "bank",
    (weakIds.has("fights") || weakIds.has("choices")) && "trade",
    weakIds.has("feudal") && "feudal",
  ].filter((x): x is string => Boolean(x));
  const check = await teamPlanCheck(summary, id, phases);
  setAnalysisLang(analysisLocale);
  const povQ = id !== routeId ? `&pov=${id}` : "";
  const href = (v: string, extra = "") => `/aoe4/joueurs/${routeId}/parties/${gameId}?vue=${v}${povQ}${extra}`;
  const routeName = summary.players.find((p) => Number(p.profileId) === routeId)?.name ?? player.name;
  const focusId = Number(focus) || id;

  return (
    <Reveal className="space-y-8">
      <header data-reveal className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {/* Back to where the player came from: the list of games, not the profile (audit 22/12). */}
          <Link href={ownGames ? "/aoe4/moi/parties" : `/aoe4/joueurs/${routeId}/parties`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5" /> {ownGames ? pick(lang, "Mes parties", "My games") : pick(lang, `Parties de ${routeName}`, `${routeName}'s games`)}
          </Link>
          {id !== routeId && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-md bg-info/15 px-2 py-0.5 font-medium text-info-text">{t("pov.of", { name: player.name })}</span>
              <Link href={`/aoe4/joueurs/${routeId}/parties/${gameId}`} className="text-brand-text underline-offset-4 hover:underline">
                {t("pov.back", { name: routeName })}
              </Link>
            </p>
          )}
          <h1 className="h1-sm mt-3">
            <span className={player.result === "win" ? "text-success" : "text-danger"}>{player.result === "win" ? t("board.win") : t("board.loss")}</span>{" "}
            {lang === "en" ? "as" : "en"}{" "}
            <Link href={`/aoe4/encyclopedie/civilisations/${player.civilization}`} className="hover:underline">
              {civLabel(player.civilization, lang)}
            </Link>
          </h1>
          {/* No win reason: nearly every game ends on a surrender (Martin, 06/12). */}
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            {[
              { label: modeLabel(summary.leaderboard, lang), href: null },
              // The map opens its page in the tools (audit 22/12).
              { label: mapName(summary.mapName, lang), href: "/aoe4/outils/cartes" },
              { label: startedAt, href: null },
              { label: formatTime(summary.duration), href: null },
            ]
              .filter((c): c is { label: string; href: string | null } => Boolean(c.label))
              .map((c) => (
                <li key={c.label} className="rounded-md border border-border px-2 py-0.5">
                  {c.href ? (
                    <Link href={c.href} className="hover:text-foreground hover:underline">
                      {c.label}
                    </Link>
                  ) : (
                    c.label
                  )}
                </li>
              ))}
          </ul>
        </div>
        <div className="flex items-center gap-3 sm:mt-6">
          {eloDiff != null && eloDiff !== 0 && (
            <span className={`rounded-md border px-2 py-1 text-sm font-semibold tabular-nums ${eloDiff > 0 ? "border-teal/60 text-teal-text" : "border-danger/60 text-danger"}`}>
              {eloDiff > 0 ? "▲" : "▼"} {t("synthesis.elo", { diff: `${eloDiff > 0 ? "+" : "−"}${Math.abs(eloDiff)}` })}
            </span>
          )}
          {myRating && (
            <RatingWhy axes={myRating.axes}>
              <Link href={`${href("joueurs", `&focus=${id}`)}#score`} className="shadow-stack mr-2 mb-2 grid size-16 place-items-center rounded-xl border border-border bg-card sm:size-24">
                <span className="grid justify-items-center">
                  <RatingBadge score={myRating.score} size="lg" short={myRating.short} className="text-[34px] sm:text-[52px]" />
                  <span className="text-xs text-muted-foreground">1DIFF</span>
                </span>
              </Link>
            </RatingWhy>
          )}
        </div>
      </header>

      {/* The game on one line, and how to watch it again in AoE IV (Martin, 18/12): on every tab. */}
      <div className="space-y-2">
        <EndStripView
          strip={endStrip({ ages: facts, averageBank: facts.averageBank, fights: matchup?.fights ?? null, villagerDeaths: matchup?.villagerDeaths ?? null })}
          locale={intlLocale(lang)}
          labels={{
            aria: t("strip.aria"), ages: t("strip.ages"), bank: t("strip.bank"), bankHint: t("strip.bankHint"),
            fights: t("strip.fights"), fightsValue: (won, lost) => t("strip.fightsValue", { won, lost }), fightsHint: t("strip.fightsHint"),
            villagers: t("strip.villagers"), villagersValue: (mine, theirs) => t("strip.villagersValue", { mine, theirs }), villagersHint: t("strip.villagersHint"),
          }}
        />
        <ReplayGuide
          gameId={gameId}
          labels={{
            summary: t("replay.summary"), intro: t("replay.intro"), steps: t.raw("replay.steps") as [string, string, string],
            copy: t("replay.copy"), copied: t("replay.copied"), stats: t("replay.stats"), help: t("replay.help"), note: t("replay.note"),
          }}
        />
      </div>

      <AnalysisTabs current={view} hrefFor={(v) => href(v)} />

      {view === "joueurs" && (
        <div className="space-y-8">
        <section data-reveal className="space-y-2">
          <h2 className="text-base font-semibold">{t("synthesis.players")}</h2>
          <nav aria-label={t("ratingsLabel")} className="space-y-2">
            {/* Your team on the first row (orange edge), the other side on the second (blue edge). */}
            {[true, false].map((mineSide) => {
              const side = ratings
                .filter((r) => (Number(summary.players.find((x) => Number(x.profileId) === r.profileId)?.team) === myTeam) === mineSide)
                .sort((a, b) => Number(b.profileId === id) - Number(a.profileId === id) || b.score - a.score);
              return (
                <div key={String(mineSide)} className={`grid grid-cols-2 gap-2 ${side.length >= 3 ? "lg:grid-cols-3" : ""} ${side.length >= 4 ? "xl:grid-cols-4" : ""}`}>
                  {side.map((r) => {
                    const p = summary.players.find((x) => Number(x.profileId) === r.profileId)!;
                    const mine = r.profileId === id;
                    return (
                      <Link
                        key={r.profileId}
                        href={`/aoe4/joueurs/${routeId}/parties/${gameId}${r.profileId === routeId ? "" : `?pov=${r.profileId}`}`}
                        className={`flex min-w-0 items-center gap-3 rounded-xl border border-l-4 bg-card px-3 py-2.5 transition-colors hover:border-foreground ${mine ? "border-brand" : "border-border"} ${mineSide ? "border-l-brand" : "border-l-info"}`}
                      >
                        <RatingWhy axes={r.axes} align="left">
                          <RatingBadge score={r.score} short={r.short} />
                        </RatingWhy>
                        <span className="min-w-0">
                          <span className={`flex items-center gap-1.5 text-sm font-medium ${mine ? "text-brand-text" : ""}`}>
                            <span className="truncate">{r.name}</span>
                            {r.profileId === mvpId && <span className="shrink-0 rounded bg-[#f6b52a] px-1 text-xs font-bold text-black">MVP</span>}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            <CivSlugFlag civ={p.civilization} lang={lang} className="mr-1.5 align-middle" />
                            <span className={p.result === "win" ? "text-success" : "text-danger"}>{p.result === "win" ? t("board.win") : t("board.loss")}</span>
                          </span>
                          <LadderLine ladder={ladders.get(r.profileId)} solo={t("ladderSolo")} team={t("ladderTeam")} className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs" />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </section>


        <section className="space-y-3">
          <H2 id="tableau">{t("board.title")}</H2>
          <ScoreboardView rows={scoreboard(summary, costOf)} statuses={endStatuses(summary, costOf)} viewer={id} ladders={ladders} />
        </section>


        {(() => {
          setAnalysisLang(analysisLocale);
          const { strengths, teamContext: team } = mine;
          // Martin (14/12): "Ressources une par une" is what he expects in the Top 3. When the calibrated rules
          // find fewer than 3 points, the bad then risky readings of that section fill the list (Jin town-center
          // idle stays out, as in the rules: their villagers are trained elsewhere).
          const extras: TopItem[] = (economy?.readings ?? [])
            .filter((r) => r.tone === "bad" || r.tone === "risky")
            .filter((r) => !(player.civilization === "jin_dynasty" && /^(Centre-ville|Town center)/.test(r.title)))
            .sort((a, b) => Number(b.tone === "bad") - Number(a.tone === "bad"))
            .map((r, i) => ({ id: `economy-${i}`, title: r.title, why: r.detail, impact: 0, view: "economie" as const, extra: true, focus: readingFocus(r.title) }));
          const top: (TopItem & { focus?: string | null })[] = [...mine.top, ...extras].slice(0, 3);
          // Worded here, in the same synchronous stretch as setAnalysisLang.
          const teamChips = team?.members.slice().sort((a, b) => Number(b.me) - Number(a.me)).map((m) => ({ name: m.name, role: ROLE_LABEL(m.role), me: m.me, href: `/aoe4/joueurs/${routeId}/parties/${gameId}${m.profileId === routeId ? "" : `?pov=${m.profileId}`}` }));
          return (
            <TopPriorities
              top={top}
              tips={(() => {
                // One pro tip per point, on its subject, never the same tip twice (Martin, 14/12: the video knowledge in the Top 3).
                const used = new Set<string>();
                const out: Record<string, { text: string; link: string; who: string }> = {};
                for (const p of top) {
                  const focus = p.focus === undefined ? PRIORITY_FOCUS[p.id as Priority["id"]] : p.focus;
                  if (!focus) continue;
                  const tip = proInsightsFor({ civ: player.civilization, opponents: opponentCivs, map: summary.mapName, focus: [focus] }, lang, 4).find((x) => !used.has(x.fr));
                  if (!tip) continue;
                  used.add(tip.fr);
                  out[p.id] = { text: (lang === "en" && tip.en) || tip.fr, link: tip.link, who: tip.who };
                }
                return out;
              })()}
              team={teamChips}
              strengths={strengths}
              goal={{
                profileId: id,
                gameId,
                labels: { keep: t("nextGoal.keep"), kept: t("nextGoal.kept"), keptHelp: t("nextGoal.keptHelp"), previous: t("nextGoal.previous"), done: t("nextGoal.done"), again: t("nextGoal.again"), clear: t("nextGoal.clear") },
              }}
              href={href}
              lang={lang}
              title={pick(lang, "Ton Top 3 pour progresser", "Your Top 3 to improve")}
              sub={pick(lang, "Les choses qui t'ont le plus coûté dans cette partie, par ordre d'impact estimé. Tu veux progresser ? On te dit comment.", "What cost you the most in this game, by estimated impact. Want to improve? Here's how.")}
              more={pick(lang, "Voir le détail →", "See the detail →")}
              none={pick(lang, "Rien de gros à corriger sur cette partie : beau travail.", "Nothing major to fix in this game: nice work.")}
              watch={{
                intro: t("synthesis.watch.intro", { solo: String(solo) }),
                // Only clear gaps (15 % and more): an even game stays "nice work".
                items: figures.filter((f) => f.tone === "bad" && (f.id === "destroyed" || f.gap >= 15)).map((f) => t(`synthesis.watch.${f.id}`, { gap: f.gap })),
              }}
            />
          );
        })()}

            <section className="space-y-3">
              <H2 id="score">{lang === "en" ? "1DIFF score" : "Note 1DIFF"}</H2>
              <RatingPanel ratings={ratings} viewer={id} />
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer hover:text-foreground">{t("scoreHow")}</summary>
                <p className="mt-2">
                  {tx("scoreOutOf10050")}</p>
              </details>
            </section>
            <div id="detail" className="scroll-mt-32" />
            <EveryPlayer report={report} openId={focusId} verdicts={verdictsByPlayer} />
            <div id="erreurs" className="scroll-mt-32" />
            <Opportunities report={report} opportunities={opportunities} />
            <section className="space-y-3">
              <H2 id="joueurs-apercu">{lang === "en" ? "Openings, titles, villagers" : "Ouvertures, titres, villageois"}</H2>
              <PlayersOverview report={report} insights={insights} viewer={id} />
            </section>
            <TeamView report={report} viewer={id} />
            {race.length > 0 && (
              <section className="space-y-3">
                <H2 id="ages">{lang === "en" ? "Age-ups" : "Passages d'âge"}</H2>
                <AgeRaceView race={race} teamIndex={(t) => teamOrder.indexOf(t)} />
              </section>
            )}
        </div>
      )}

      {view === "economie" && (
        <div className="space-y-8">
        {/* The game in curves and in one table, on the page (Martin, 06/12): army value is a figure the game never shows. */}
        <section className="space-y-3">
          <H2 id="scores">{tc("title")}</H2>
          <div className="rounded-xl border border-border bg-card p-4">
            <ScoreChart
              curves={curves}
              viewer={id}
              ages={romanAges}
              lang={lang}
              initial="army"
              labels={{
                metrics: Object.fromEntries(CURVES.map((c) => [c, tc(`metrics.${c}`)])) as Record<(typeof CURVES)[number], string>,
                note: tc("note"),
                aria: tc("aria"),
              }}
            />
          </div>
        </section>

        <KeyFigures figures={figures} lang={lang} solo={solo} />

        <section className="space-y-3">
          <H2 id="ressources">{t("split.title")}</H2>
          <PlayerSplitView
            rows={playerSplits(summary, splitCosts ? unitCosts(splitCosts) : () => null)}
            viewer={id}
            labels={{
              army: t("split.army"), eco: t("split.eco"), other: t("split.other"), unspent: t("split.unspent"),
              kills: t("split.kills"), deaths: t("split.deaths"), killed: t("split.killed"), lost: t("split.lost"),
              efficiency: t("split.efficiency"), note: t("split.note"), you: t("split.you"),
            }}
          />
        </section>

            {economy && (
              <section className="space-y-3">
                <H2 id="economie">{lang === "en" ? "Resources one by one" : "Ressources une par une"}</H2>
                <EconomyView report={economy} viewer={id} myTeam={Number(player.team)} ages={myAges} solo={solo} />
              </section>
            )}
            <section className="space-y-3">
              <H2 id="villageois">{lang === "en" ? "Villagers" : "Villageois"}</H2>
              <VillagerStrips rows={villagerRows} viewer={id} />
            </section>
        </div>
      )}

      {view === "combats" && (
        <div className="space-y-8">
            {matchup && (
              <section className="space-y-3">
                <H2 id="strategie">{solo ? pick(lang, "Ta stratégie face à la sienne", "Your strategy against theirs") : pick(lang, "Votre stratégie face à la leur", "Your strategy against theirs")}</H2>
                <MatchupView report={matchup} solo={solo} />
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="mb-2 text-sm font-medium">{t("armies")}</p>
                  <ArmyChart points={matchup.armies} ages={myAges} villagerDeaths={matchup.villagerDeaths} names={{ mine: solo ? t("you") : t("yourTeam"), theirs: t("them") }} />
                </div>
              </section>
            )}
            {matchup && (
              <FightTimeline
                fights={matchup.fights}
                duration={summary.duration}
                ages={romanAges}
                labels={{
                  title: t("fightLine.title"), intro: t("fightLine.intro"), note: t("fightLine.note"), you: t("fightLine.you"), them: t("fightLine.them"),
                  kind: { raided: t("fightLine.kind.raided"), raiding: t("fightLine.kind.raiding"), battle: t("fightLine.kind.battle") },
                  outcome: { won: t("fightLine.outcome.won"), lost: t("fightLine.outcome.lost"), even: t("fightLine.outcome.even") },
                  losses: (v, u, b) => t("fightLine.losses", { v, u, b }),
                }}
              />
            )}
            <div id="compositions" className="scroll-mt-32" />
            <Compositions phases={phases} viewer={player.name} />
            <section className="space-y-3">
              <H2 id="choix">{t("choices.title")}</H2>
              {keyChoices.length ? <ReadingList readings={keyChoices} /> : <p className="text-sm text-muted-foreground">{t("choices.none")}</p>}
            </section>
            <section className="space-y-3">
              <H2 id="defenses">{t("defense.title")}</H2>
              <DefenseTable rows={defenses(summary)} viewer={id} myTeam={Number(player.team)} />
            </section>
            {verdict && verdict.ages.length > 0 && <AgeDetails verdict={verdict} title={t("ageByAge")} />}
            <section className="space-y-3">
              <H2 id="duel">{lang === "en" ? "Leaders and team duel" : "Meneurs et duel d'équipes"}</H2>
              <LeadersAndDuel leaders={scoreLeaders(summary)} duel={teamDuel(summary, teamOrder)} teamNames={teamNames} />
            </section>
        </div>
      )}

      {view === "builds" && (
        <div className="space-y-8">
        {check && <PlanCheckView check={check} solo={solo} lang={lang} />}

            <ProInsights tips={proInsightsFor({ civ: player.civilization, opponents: opponentCivs, map: summary.mapName, focus: weakFocus }, lang, 4)} lang={lang} focused={weakFocus.length > 0} />
            {bench && <RankBenchmark data={bench} lang={lang} />}
            {(() => {
              // Against the winners of the viewer's rank and the rank above (08/12 audit).
              const marks = level ? rankRows(level.kind, level.rank, myMarks(player, summary, economy?.players.find((p) => p.profileId === id)?.income10 ?? null, facts.averageBank)) : null;
              return level && marks ? <RankMarksView kind={level.kind} bracket={marks.bracket} next={marks.next} rows={marks.rows} lang={lang} /> : null;
            })()}
            <p className="text-sm text-muted-foreground">
              {lang === "en" ? "Compare your game to a build, then to how the best players of your civilization open: " : "Compare ta partie à un build, puis à la façon dont les meilleurs joueurs de ta civilisation ouvrent : "}
              <a href="#meilleurs" className="font-medium text-brand-text hover:underline">
                {lang === "en" ? "see the best players" : "voir les meilleurs joueurs"}
              </a>
            </p>
            <div id="build-ref" className="scroll-mt-32">
              <BuildComparisonSection
                comparison={comparison}
                build={build}
                choices={builds}
                sideBySide={sideBySide}
                closestId={closestId}
                players={comparePlayers}
                subject={comparePlayers.find((p) => p.profileId === Number(subject.profileId))!}
                hrefFor={(pid, b) => `${href("builds", `&joueur=${pid}${b ? `&build=${encodeURIComponent(b)}` : ""}`)}#build-ref`}
              />
            </div>
            <div id="meilleurs" className="scroll-mt-32 space-y-6">
            <ProBenchmarksView
              mine={playerMarks(player, summary.duration)}
              civ={player.civilization}
              opponent={summary.players.length === 2 ? (summary.players.find((p) => Number(p.team) !== myTeam)?.civilization ?? null) : null}
              won={player.result === "win"}
              lang={lang}
            />
            <Suspense fallback={null}>
              <ProReferenceSection viewerId={id} player={player} duration={summary.duration} opponentCivs={opponentCivs} lang={lang} />
            </Suspense>
            </div>
            <section className="space-y-3">
              <H2 id="builds">{lang === "en" ? "Build orders side by side" : "Build orders face à face"}</H2>
              <BuildsFaceToFace players={face} />
            </section>
            <MapInGame
              map={summary.mapName}
              civs={summary.players.filter((p) => Number(p.team) === Number(player.team)).map((p) => p.civilization)}
              teamSize={summary.players.filter((p) => Number(p.team) === Number(player.team)).length}
              lang={lang}
            />
            <FindingList title={lang === "en" ? "Landmarks" : "Repères"} items={findings.filter((f) => f.kind === "info")} />
        </div>
      )}
    </Reveal>
  );
}

/**
 * The plan 1DIFF would have given before the game (same as the live game page), against what the
 * viewer's team played. Ranked and quick matches from 1v1 to 4v4 with known civilizations only.
 */
async function teamPlanCheck(summary: GameSummary, viewer: number, phases: Phase[]) {
  const me = summary.players.find((p) => Number(p.profileId) === viewer);
  if (!me) return null;
  const ours = summary.players.filter((p) => Number(p.team) === Number(me.team)).map((p) => p.civilization);
  const theirs = summary.players.filter((p) => Number(p.team) !== Number(me.team)).map((p) => p.civilization);
  if (ours.length !== theirs.length || ours.length > 4 || ![...ours, ...theirs].every((c) => TEAM_CIVS.includes(c))) return null;
  const mode = `rm_${ours.length}v${ours.length}` as TeamMode;
  const model = await modelFor(mode).catch(() => null);
  if (!model) return null;
  const sheet = mapSheet(summary.mapName);
  const plan = teamPlan(model, ours, theirs, undefined, sheet ? { favours: sheet.favours, hinders: sheet.hinders } : undefined);
  return planCheck(summary, viewer, plan.players.map((p) => p.role), phases);
}

/** The mode and rank group of the viewer for this game (rating shown for the game, else MMR). */
async function gameLevel(id: number, gameId: number, summary: GameSummary, player: SummaryPlayer): Promise<{ kind: AgeupKind; rank: RankGroup } | null> {
  const kind = ageupKind(summary.leaderboard, summary.players.filter((p) => Number(p.team) === Number(player.team)).length);
  const game = await getGame(id, gameId).catch(() => null);
  const me = game?.teams.flat().map((t) => ("player" in t ? t.player : (t as unknown as GamePlayer))).find((p) => p.profile_id === Number(player.profileId));
  const rank = rankGroup(me?.rating ?? me?.mmr);
  return rank ? { kind, rank } : null;
}

/**
 * The viewer's game against the players of their civilization at their rank, in the same mode
 * (aoe4world age-up statistics: three cached requests per civilization, mode and rank group).
 * The rank comes from the rating shown for this game; without one, every rank counts.
 * A bonus: null when aoe4world can't answer.
 */
async function rankBenchmark(
  id: number,
  gameId: number,
  summary: GameSummary,
  player: SummaryPlayer,
  facts: { feudalAt: number | null; castleAt: number | null; imperialAt: number | null },
): Promise<RankBenchmarkData | null> {
  if (facts.feudalAt === null) return null;
  const civ = player.civilization;
  const myTeam = Number(player.team);
  const kind = ageupKind(summary.leaderboard, summary.players.filter((p) => Number(p.team) === myTeam).length);
  const game = await getGame(id, gameId).catch(() => null);
  const me = game?.teams.flat().map((t) => ("player" in t ? t.player : (t as unknown as GamePlayer))).find((p) => p.profile_id === Number(player.profileId));
  const rank = rankGroup(me?.rating ?? me?.mmr);
  const [stats, dist, matchups] = await Promise.all([
    getAgeupStats(rank, kind).catch(() => null),
    getAgeupDistribution(civ, rank, kind).catch(() => []),
    getAgeupMatchups(civ, rank, kind).catch(() => []),
  ]);
  const landmark = stats ? feudalLandmark(player, stats.landmarks) : null;
  const ref = stats ? referenceRow(stats, civ, landmark) : undefined;
  const ages = compareAges(facts, ref);
  // Feudal only: later ages are biased (a player who is winning reaches Castle sooner, and short games never do).
  const timings = [timingReading(dist, "feudal", facts.feudalAt)].filter((r): r is TimingReading => r !== null);
  const opponents = summary.players.filter((p) => Number(p.team) !== myTeam).map((p) => p.civilization);
  const mu = matchupReadings(matchups, opponents);
  if (!ages.length && !timings.length && !mu.length) return null;
  return {
    civ,
    kind,
    rank,
    landmark: ref?.landmark && landmark && ref.landmark === landmark.pbgid ? landmark : null,
    games: ref?.games ?? 0,
    ages,
    timings,
    matchups: mu,
  };
}

/**
 * A top player's game on the same civilization, set against the viewer's. Streams in after the
 * rest of the page: the top of the ladder is already cached for the tools, and the chosen game's
 * summary is one more cached request. Nothing shows when no top player played the civ this week.
 */
async function ProReferenceSection({
  viewerId,
  player,
  duration,
  opponentCivs,
  lang,
}: {
  viewerId: number;
  player: SummaryPlayer;
  duration: number;
  opponentCivs: string[];
  lang: "fr" | "en";
}) {
  const ladder = await getTopLadder().catch(() => null);
  if (!ladder) return null;
  const pick = pickProGame(ladder.games, new Set(ladder.players.map((p) => p.profile_id)), player.civilization, opponentCivs, [viewerId]);
  if (!pick) return null;
  const proSummary = await getGameSummaryFromAnyPlayer(pick.pro.profile_id, pick.gameId).catch(() => null);
  const proPlayer = proSummary?.players.find((p) => Number(p.profileId) === pick.pro.profile_id);
  if (!proSummary || !proPlayer) return null;
  const marks = compareToPro(player, proPlayer, duration, proSummary.duration);
  if (marks.length < 3) return null;
  return <ProReference data={{ ...pick, marks }} lang={lang} viewerName={player.name} />;
}

/** Game details from the documented API, for players without the detailed analysis yet. */
async function BasicGame({ id, gameId }: { id: number; gameId: number }) {
  const lang = (await getLocale()) as Lang;
  const tx = await getTranslations("Aoe4GamePage");
  let game;
  try {
    game = await getGame(id, gameId);
  } catch (e) {
    if ((e as Partial<Aoe4WorldError>).status === 404) notFound();
    throw e;
  }
  // This endpoint lists players directly in each team (the games list wraps them in { player }).
  const teams = game.teams.map((team) => team.map((t) => ("player" in t ? t.player : (t as unknown as GamePlayer))));
  const me = teams.flat().find((p) => p.profile_id === id);
  return (
    <Reveal className="space-y-8">
      <header data-reveal>
        <Link href={`/aoe4/joueurs/${id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> {me?.name ?? pick(lang, "Joueur", "Player")}
        </Link>
        <h1 className="h1-sm mt-3">
          {me?.result && (
            <span className={me.result === "win" ? "text-success" : "text-danger"}>
              {me.result === "win" ? pick(lang, "Victoire", "Victory") : pick(lang, "Défaite", "Defeat")}{" "}
            </span>
          )}
          {me ? `${pick(lang, "en", "as")} ${civLabel(me.civilization, lang)}` : pick(lang, "Partie", "Game")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {modeLabel(game.kind, lang)} · {mapName(game.map, lang)} · {formatTime(game.duration)} ·{" "}
          {new Date(game.started_at).toLocaleDateString(intlLocale(lang), { dateStyle: "long" })}
        </p>
      </header>
      <section className="grid gap-3 sm:grid-cols-2">
        {teams.map((team, i) => (
          <Card key={i} data-reveal size="sm">
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">
                {tx("team")}{" "}{i + 1}
                {team[0]?.result === "win" ? ` · ${pick(lang, "victoire", "victory")}` : team[0]?.result === "loss" ? ` · ${pick(lang, "défaite", "defeat")}` : ""}
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {team.map((p) => (
                <Link key={p.profile_id} href={`/aoe4/joueurs/${p.profile_id}`} className="flex justify-between gap-4 py-2 text-sm hover:text-brand-text">
                  <span className={p.profile_id === id ? "font-semibold" : ""}>{p.name}</span>
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <CivSlugFlag civ={p.civilization} />
                    {p.rating ? ` · ${p.rating}` : p.mmr ? ` · ${p.mmr}` : ""}
                    {p.rating_diff ? ` (${p.rating_diff > 0 ? "+" : ""}${p.rating_diff})` : ""}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        ))}
      </section>
      <p data-reveal className="text-sm text-muted-foreground">
        {tx("noDetailedAnalysisForThis")}</p>
    </Reveal>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/parties/[gameId]">) {
  const { id, gameId } = await params;
  return gamePageMetadata(id, gameId);
}

export default function GamePage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/parties/[gameId]">) {
  const t = useTranslations("Aoe4GamePage");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("analyzingTheGame")}</p>}>
      <Analysis params={params} searchParams={searchParams as Promise<{ build?: string; joueur?: string }>} />
    </Suspense>
  );
}
