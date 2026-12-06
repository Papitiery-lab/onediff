import { Link } from "@/i18n/navigation";
import { gamePageMetadata } from "@/games/aoe4/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import {
  endStatuses,
  scoreboard,
  scoreCurves,
  CURVES,
} from "@/games/aoe4/analysis/scoreboard";
import { ScoreboardView } from "@/games/aoe4/components/scoreboard-view";
import { ScoreChart } from "@/games/aoe4/components/score-chart";
import { unitChoiceReadings } from "@/games/aoe4/analysis/choices";
import { defenseReadings, defenses } from "@/games/aoe4/analysis/defense";
import { DefenseTable } from "@/games/aoe4/components/defense-table";
import { ReadingList } from "@/games/aoe4/components/matchup-view";
import { ArrowLeft, CircleAlert, CircleCheck, Info } from "lucide-react";
import type { GamePlayer } from "@/games/aoe4/aoe4world/types";
import {
  getAgeupDistribution,
  getAgeupMatchups,
  getAgeupStats,
  getGame,
  getGameSummaryFromAnyPlayer,
  type Aoe4WorldError,
} from "@/games/aoe4/aoe4world/client";
import {
  ageupKind,
  compareAges,
  feudalLandmark,
  matchupReadings,
  rankGroup,
  referenceRow,
  timingReading,
  type TimingReading,
} from "@/games/aoe4/analysis/age-benchmark";
import { compareToPro, pickProGame } from "@/games/aoe4/analysis/pro-reference";
import { getTopLadder } from "@/games/aoe4/tools/top-games";
import {
  ProReference,
  RankBenchmark,
  type RankBenchmarkData,
} from "@/games/aoe4/components/rank-benchmark";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import {
  civLabel,
  formatTime,
  modeLabel,
  winReasonLabel,
} from "@/games/aoe4/aoe4world/labels";
import { analyzeGame, type Finding } from "@/games/aoe4/analysis/aoe4";
import { analyzeWholeGame, buildSteps } from "@/games/aoe4/analysis/game";
import {
  ageRace,
  detectOpening,
  missingVillagers,
  playerTitles,
  scoreLeaders,
  teamDuel,
} from "@/games/aoe4/analysis/insights";
import {
  AgeRaceView,
  AnalysisTabs,
  ANALYSIS_VIEWS,
  LeadersAndDuel,
  PlayersOverview,
  type PlayerInsight,
} from "@/games/aoe4/components/game-insights";
import { gameVerdict } from "@/games/aoe4/analysis/verdict";
import { villagerTimeline } from "@/games/aoe4/analysis/villagers";
import {
  AgeDetails,
  VerdictView,
  VillagerStrips,
} from "@/games/aoe4/components/game-verdict";
import { oneDiffRatings } from "@/games/aoe4/analysis/rating";
import { matchupReport } from "@/games/aoe4/analysis/matchup";
import { MatchupView } from "@/games/aoe4/components/matchup-view";
import { economyReport, unitCosts } from "@/games/aoe4/analysis/economy";
import {
  itemIconMap,
  pbgidIndex,
  stepPicture,
} from "@/games/aoe4/data/item-icons";
import { EconomyView } from "@/games/aoe4/components/economy-view";
import { RatingBadge, RatingPanel } from "@/games/aoe4/components/rating-badge";
import { ArmyChart } from "@/games/aoe4/components/army-chart";
import { BuildsFaceToFace } from "@/games/aoe4/components/builds-face-to-face";
import { compositionsByPhase } from "@/games/aoe4/analysis/compositions";
import { getUnits } from "@/games/aoe4/data/counters";
import { listBuilds } from "@/games/aoe4/aoe4guides/client";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import {
  compareToBuild,
  referenceCheckpoints,
} from "@/games/aoe4/analysis/build-compare";
import { BuildComparisonSection } from "@/games/aoe4/components/build-comparison";
import {
  Compositions,
  EveryPlayer,
  Opportunities,
  TeamView,
} from "@/games/aoe4/components/game-report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { MapInGame } from "@/games/aoe4/maps/map-in-game";
import { ProInsights } from "@/games/aoe4/components/pro-insights";
import { AdvancedStats } from "@/games/aoe4/components/advanced-stats";
import {
  AgeTracks,
  KeyFigures,
  Takeaways,
} from "@/games/aoe4/components/game-synthesis";
import { ageTracks, keyFigures } from "@/games/aoe4/analysis/synthesis";
import { mvp } from "@/games/aoe4/analysis/mvp";
import { proInsightsFor } from "@/games/aoe4/analysis/pro-insights";

const KIND = {
  strength: {
    icon: CircleCheck,
    color: "text-success",
    ring: "border-success/60",
  },
  weakness: {
    icon: CircleAlert,
    color: "text-danger",
    ring: "border-danger/60",
  },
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
  const builds = await listBuilds(code).catch(() => []);
  return builds
    .filter((b) => b.ageTimings?.feudal || referenceCheckpoints(b).length >= 4)
    .slice(0, 6);
}

async function Analysis({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; gameId: string }>;
  searchParams: Promise<{ build?: string; joueur?: string; vue?: string }>;
}) {
  const { id: rawId, gameId: rawGame } = await params;
  const { build: buildId, joueur, vue } = await searchParams;
  const view = ANALYSIS_VIEWS.find((v) => v === vue) ?? "resume";
  // A link to a precise tab opens the advanced stats; the plain page is the synthesis.
  const explicitView = ANALYSIS_VIEWS.some((v) => v === vue);
  const t = await getTranslations("GameAnalysis");
  const id = Number(rawId);
  const gameId = Number(rawGame);
  if (!Number.isInteger(id) || !Number.isInteger(gameId)) notFound();

  // Started together with the summary rather than after it: each is one cached read.
  const unitsP = getUnits().catch(() => null);
  const gameP = getGame(id, gameId).catch(() => null);
  const iconsP = itemIconMap();
  iconsP.catch(() => {});
  const pbgidsP = pbgidIndex().catch(() => ({}));
  let summary;
  try {
    summary = await getGameSummaryFromAnyPlayer(id, gameId);
  } catch (e) {
    // The error crosses the cache boundary, so check its status rather than its class.
    // No player with a public match history, or an old or custom game: show the basic page instead.
    if ((e as Partial<Aoe4WorldError>).status === 404)
      return <BasicGame id={id} gameId={gameId} />;
    throw e;
  }
  const result = analyzeGame(summary, id);
  if (!result) notFound();
  const { player, facts, findings } = result;
  const report = analyzeWholeGame(summary, id);
  // The comparison is a bonus: the analysis still shows if data.aoe4world is unreachable.
  const [units, icons] = await Promise.all([unitsP, iconsP]);
  const phases = units ? compositionsByPhase(summary, units, id) : [];
  // One cached aoe4guides request per civilization: the list already holds every step.
  // Compare the viewer by default, or the player picked in the section.
  const subject =
    summary.players.find((p) => String(p.profileId) === joueur) ?? player;
  const subjectFeudal =
    analyzeGame(summary, Number(subject.profileId))?.facts.feudalAt ?? null;
  const gap = (b: BuildOrder) =>
    subjectFeudal === null || !b.ageTimings?.feudal
      ? 9999
      : Math.abs(b.ageTimings.feudal.t - subjectFeudal);
  // The build whose Feudal time is closest to the game comes first.
  // The builds and the rank benchmark don't depend on each other: both are read at once.
  const benchP = rankBenchmark(id, gameId, summary, player, result.facts);
  const builds = (await comparableBuilds(subject.civilization)).sort(
    (a, b) => gap(a) - gap(b),
  );
  const build = builds.find((b) => b.id === buildId) ?? builds[0] ?? null;
  const comparison = build
    ? compareToBuild(subject, build, summary.duration)
    : null;

  const comparePlayers = report.teams.flat().map((r) => ({
    profileId: r.profileId,
    name: r.player.name,
    civ: civLabel(r.player.civilization),
    viewer: r.profileId === id,
  }));

  const titles = playerTitles(summary);
  const insights = new Map<number, PlayerInsight>(
    report.teams
      .flat()
      .map((r) => [
        r.profileId,
        {
          opening: detectOpening(r.player, r.facts),
          titles: titles.get(r.profileId) ?? [],
          missing: missingVillagers(r.player),
        },
      ]),
  );
  const teamOrder = report.teams.map((t) => t[0]?.team ?? 0);
  const teamNames = report.teams.map((_, i) =>
    i === 0 && report.me ? "Ton équipe" : `Équipe ${i + 1}`,
  );
  const race = ageRace(summary);
  const myTeam = Number(player.team);
  const opponentCivs = summary.players
    .filter((p) => Number(p.team) !== myTeam)
    .map((p) => p.civilization);
  const bench = await benchP;
  const pbgids = await pbgidsP;
  const face = report.teams.flat().map((r) => ({
    name: r.player.name,
    civ: civLabel(r.player.civilization),
    team: teamOrder.indexOf(r.team),
    steps: buildSteps(r.player, 80).map((st) => ({
      at: st.at,
      type: st.type,
      ...stepPicture(pbgids, icons, st, r.player.civilization),
    })),
    ages: { feudal: r.facts.feudalAt, castle: r.facts.castleAt },
  }));
  const verdict = gameVerdict(summary, id, report.opportunities);
  const villagerRows = report.teams.flat().map((r) => ({
    profileId: r.profileId,
    name: r.player.name,
    civ: civLabel(r.player.civilization),
    timeline: villagerTimeline(r.player, summary.duration),
  }));
  const ratings = oneDiffRatings(summary, phases);
  const matchup = matchupReport(summary, id);
  const economy = economyReport(
    summary,
    id,
    matchup?.fights ?? [],
    units ? unitCosts(units) : undefined,
  );
  const myAges = [
    facts.feudalAt !== null && { at: facts.feudalAt, label: "Féodal" },
    facts.castleAt !== null && { at: facts.castleAt, label: "Château" },
    facts.imperialAt !== null && { at: facts.imperialAt, label: "Impérial" },
  ].filter((a): a is { at: number; label: string } => Boolean(a));
  const solo =
    summary.players.filter((p) => Number(p.team) === Number(player.team))
      .length === 1;
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const tc = await getTranslations("GameAnalysis.chart");
  const curves = scoreCurves(summary, units ? unitCosts(units) : undefined);
  const keyChoices = [
    ...unitChoiceReadings(phases, player.name),
    ...defenseReadings(
      summary,
      id,
      matchup?.fights ?? [],
      matchup?.villagerDeaths.mine ?? [],
    ),
  ];
  const romanAges = myAges.map((a, i) => ({
    at: a.at,
    label: ["II", "III", "IV"][i],
  }));
  const stats: { label: string; value: number | null; as: "time" | "int" }[] = [
    { label: "Féodal", value: facts.feudalAt, as: "time" },
    { label: "Château", value: facts.castleAt, as: "time" },
    { label: "Impérial", value: facts.imperialAt, as: "time" },
    { label: "Villageois produits", value: facts.villagersBuilt, as: "int" },
  ];
  const game = await gameP;
  const meInGame = game?.teams
    .flat()
    .map((x) => ("player" in x ? x.player : (x as unknown as GamePlayer)))
    .find((p) => p.profile_id === id);
  const eloDiff = meInGame?.rating_diff ?? meInGame?.mmr_diff ?? null;
  const startedAt = game?.started_at
    ? new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Paris",
      }).format(new Date(game.started_at))
    : null;
  const myRating = ratings.find((r) => r.profileId === id);
  const mvpId = mvp(summary)?.profileId ?? null;
  const tracks = ageTracks(race, myTeam);
  const figures = keyFigures(myTeam, economy, curves, matchup);

  return (
    <Reveal className="space-y-8">
      <header
        data-reveal
        className="flex flex-wrap items-start justify-between gap-4"
      >
        <div className="min-w-0">
          <Link
            href={`/aoe4/joueurs/${id}`}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> {player.name}
          </Link>
          <h1 className="h1-sm mt-3">
            <span
              className={
                player.result === "win" ? "text-success" : "text-danger"
              }
            >
              {player.result === "win" ? t("board.win") : t("board.loss")}
            </span>{" "}
            {lang === "en" ? "as" : "en"} {civLabel(player.civilization, lang)}
          </h1>
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            {[
              modeLabel(summary.leaderboard),
              summary.mapName,
              startedAt,
              formatTime(summary.duration),
              winReasonLabel(summary.winReason),
            ]
              .filter((c): c is string => Boolean(c))
              .map((c) => (
                <li
                  key={c}
                  className="rounded-md border border-border px-2 py-0.5"
                >
                  {c}
                </li>
              ))}
          </ul>
        </div>
        <div className="flex items-center gap-3">
          {eloDiff != null && eloDiff !== 0 && (
            <span
              className={`rounded-md border px-2 py-1 text-sm font-semibold tabular-nums ${eloDiff > 0 ? "border-teal/60 text-teal" : "border-danger/60 text-danger"}`}
            >
              {eloDiff > 0 ? "▲" : "▼"}{" "}
              {t("synthesis.elo", {
                diff: `${eloDiff > 0 ? "+" : "−"}${Math.abs(eloDiff)}`,
              })}
            </span>
          )}
          {myRating && (
            <Link
              href={`/aoe4/joueurs/${id}/parties/${gameId}?vue=joueurs#score`}
              className="shadow-stack mr-2 mb-2 grid size-24 place-items-center rounded-xl border border-border bg-card"
            >
              <span className="grid justify-items-center">
                <RatingBadge score={myRating.score} size="lg" />
                <span className="text-[10px] text-muted-foreground">1DIFF</span>
              </span>
            </Link>
          )}
        </div>
      </header>

      {verdict && verdict.ages.length > 0 && (
        <section data-reveal className="space-y-3">
          <h2
            id="conclusion"
            className="scroll-mt-32 text-2xl font-bold tracking-tight"
          >
            {verdict.headline}
          </h2>
          <AgeTracks tracks={tracks} duration={summary.duration} solo={solo} />
        </section>
      )}

      <KeyFigures figures={figures} lang={lang} solo={solo} />

      <section data-reveal className="space-y-2">
        <h2 className="text-base font-semibold">{t("synthesis.players")}</h2>
        <nav
          aria-label={t("ratingsLabel")}
          className="grid grid-cols-2 gap-2 lg:grid-cols-3"
        >
          {[...ratings]
            .sort(
              (a, b) =>
                Number(b.profileId === id) - Number(a.profileId === id) ||
                b.score - a.score,
            )
            .map((r) => {
              const p = summary.players.find(
                (x) => Number(x.profileId) === r.profileId,
              )!;
              const mine = r.profileId === id;
              return (
                <Link
                  key={r.profileId}
                  href={`/aoe4/joueurs/${id}/parties/${gameId}?vue=joueurs#score`}
                  className={`flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 transition-colors hover:border-foreground ${mine ? "border-brand" : "border-border"}`}
                >
                  <RatingBadge score={r.score} />
                  <span className="min-w-0">
                    <span
                      className={`flex items-center gap-1.5 text-sm font-medium ${mine ? "text-brand-text" : ""}`}
                    >
                      <span className="truncate">{r.name}</span>
                      {r.profileId === mvpId && (
                        <span className="shrink-0 rounded bg-[#f6b52a] px-1 text-[10px] font-bold text-black">
                          MVP
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {civLabel(p.civilization, lang)} ·{" "}
                      <span
                        className={
                          p.result === "win" ? "text-success" : "text-danger"
                        }
                      >
                        {p.result === "win" ? t("board.win") : t("board.loss")}
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })}
        </nav>
        <p className="text-xs text-muted-foreground">
          {t("synthesis.playersHint")}
        </p>
      </section>

      <Takeaways
        worked={findings.find((f) => f.kind === "strength")}
        improve={findings.find((f) => f.kind === "weakness")}
        practiseHref={`/aoe4/joueurs/${id}/parties/${gameId}?vue=economie#build-ref`}
      />

      <AdvancedStats
        forceOpen={explicitView}
        title={t("synthesis.advanced")}
        hint={t("synthesis.advancedHint")}
        show={t("synthesis.show")}
        hide={t("synthesis.hide")}
      >
        <AnalysisTabs
          current={view}
          hrefFor={(v) => `/aoe4/joueurs/${id}/parties/${gameId}?vue=${v}`}
        />

        {view === "resume" && (
          <>
            {verdict && verdict.ages.length > 0 && (
              <VerdictView verdict={verdict} />
            )}
            <section className="space-y-3">
              <H2 id="tableau">{t("board.title")}</H2>
              <ScoreboardView
                rows={scoreboard(summary)}
                statuses={endStatuses(summary)}
                viewer={id}
              />
            </section>

            <section className="space-y-3">
              <H2 id="scores">{tc("title")}</H2>
              <div className="rounded-xl border border-border bg-card p-4">
                <ScoreChart
                  curves={curves}
                  viewer={id}
                  ages={romanAges}
                  lang={lang}
                  labels={{
                    metrics: Object.fromEntries(
                      CURVES.map((c) => [c, tc(`metrics.${c}`)]),
                    ) as Record<(typeof CURVES)[number], string>,
                    note: tc("note"),
                    aria: tc("aria"),
                  }}
                />
              </div>
            </section>

            <section className="space-y-3">
              <H2 id="choix">{t("choices.title")}</H2>
              {keyChoices.length ? (
                <ReadingList readings={keyChoices} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("choices.none")}
                </p>
              )}
            </section>

            <MapInGame
              map={summary.mapName}
              civs={summary.players
                .filter((p) => Number(p.team) === Number(player.team))
                .map((p) => p.civilization)}
              teamSize={
                summary.players.filter(
                  (p) => Number(p.team) === Number(player.team),
                ).length
              }
              lang={lang}
            />

            <div className="grid gap-8 lg:grid-cols-2">
              <div className="space-y-6">
                <FindingList
                  title={t("worked")}
                  items={findings
                    .filter((f) => f.kind === "strength")
                    .slice(0, 3)}
                />
                <FindingList
                  title={t("improve")}
                  items={findings
                    .filter((f) => f.kind === "weakness")
                    .slice(0, 2)}
                />
              </div>
              <div className="space-y-6">
                {matchup && (
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="mb-2 text-sm font-medium">{t("armies")}</p>
                    <ArmyChart
                      points={matchup.armies}
                      ages={myAges}
                      villagerDeaths={matchup.villagerDeaths}
                      names={{
                        mine: solo ? t("you") : t("yourTeam"),
                        theirs: t("them"),
                      }}
                    />
                  </div>
                )}
                <section className="grid grid-cols-2 gap-3">
                  {stats.map((s) => (
                    <Card key={s.label} data-reveal size="sm">
                      <CardHeader>
                        <p className="text-xs text-muted-foreground">
                          {s.label}
                        </p>
                        <CardTitle className="score text-2xl tabular-nums">
                          {s.value === null ? (
                            "—"
                          ) : (
                            <CountUp value={s.value} as={s.as} />
                          )}
                        </CardTitle>
                      </CardHeader>
                    </Card>
                  ))}
                </section>
              </div>
            </div>
          </>
        )}

        {view === "economie" && (
          <>
            {economy && (
              <section className="space-y-3">
                <H2 id="economie">Ressources une par une</H2>
                <EconomyView
                  report={economy}
                  viewer={id}
                  myTeam={Number(player.team)}
                  ages={myAges}
                  solo={solo}
                />
              </section>
            )}
            <section className="space-y-3">
              <H2 id="villageois">Villageois</H2>
              <VillagerStrips rows={villagerRows} viewer={id} />
            </section>
            <div id="build-ref" className="scroll-mt-32">
              <BuildComparisonSection
                comparison={comparison}
                build={build}
                choices={builds}
                players={comparePlayers}
                subject={
                  comparePlayers.find(
                    (p) => p.profileId === Number(subject.profileId),
                  )!
                }
                hrefFor={(pid, b) =>
                  `/aoe4/joueurs/${id}/parties/${gameId}?vue=economie&joueur=${pid}${b ? `&build=${encodeURIComponent(b)}` : ""}#build-ref`
                }
              />
            </div>
          </>
        )}

        {view === "combats" && (
          <>
            {matchup && (
              <section className="space-y-3">
                <H2 id="strategie">Ta stratégie face à la sienne</H2>
                <MatchupView report={matchup} solo={solo} />
                {verdict && verdict.ages.length > 0 && (
                  <AgeDetails verdict={verdict} title={t("ageByAge")} />
                )}
              </section>
            )}
            <div id="compositions" className="scroll-mt-32" />
            <Compositions phases={phases} viewer={player.name} />
            <section className="space-y-3">
              <H2 id="defenses">{t("defense.title")}</H2>
              <DefenseTable
                rows={defenses(summary)}
                viewer={id}
                myTeam={Number(player.team)}
              />
            </section>
            <section className="space-y-3">
              <H2 id="duel">Meneurs et duel d&apos;équipes</H2>
              <LeadersAndDuel
                leaders={scoreLeaders(summary)}
                duel={teamDuel(summary, teamOrder)}
                teamNames={teamNames}
              />
            </section>
          </>
        )}

        {view === "joueurs" && (
          <>
            <section className="space-y-3">
              <H2 id="score">Note 1DIFF</H2>
              <RatingPanel ratings={ratings} viewer={id} />
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer hover:text-foreground">
                  {t("scoreHow")}
                </summary>
                <p className="mt-2">
                  Note sur 100 : 50 correspond à la moyenne de la partie.
                  Économie : ressources récoltées par minute face aux autres
                  joueurs. Production : villageois manquants. Armée : unités
                  tuées contre perdues. Raids : villageois adverses tués contre
                  les tiens perdus. Contres : efficacité de tes unités contre
                  l&apos;armée d&apos;en face. Objectifs : Féodal avant 5:00,
                  Château avant 12:00. Repères provisoires, en attendant les
                  moyennes par Elo et par civilisation.
                </p>
              </details>
            </section>
            <section className="space-y-3">
              <H2 id="joueurs">Joueurs : ouverture, titres, villageois</H2>
              <PlayersOverview
                report={report}
                insights={insights}
                viewer={id}
              />
            </section>
            {race.length > 0 && (
              <section className="space-y-3">
                <H2 id="ages">Course aux âges</H2>
                <AgeRaceView
                  race={race}
                  teamIndex={(t) => teamOrder.indexOf(t)}
                />
              </section>
            )}
            <div id="erreurs" className="scroll-mt-32" />
            <Opportunities report={report} />
            <TeamView report={report} viewer={id} />
            <div id="detail" className="scroll-mt-32" />
            <EveryPlayer report={report} />
            <FindingList
              title="Repères"
              items={findings.filter((f) => f.kind === "info")}
            />
          </>
        )}

        {view === "builds" && (
          <>
            {bench && <RankBenchmark data={bench} lang={lang} />}
            <ProInsights
              tips={proInsightsFor(
                {
                  civ: player.civilization,
                  opponents: opponentCivs,
                  map: summary.mapName,
                },
                lang,
              )}
              lang={lang}
            />
            <Suspense fallback={null}>
              <ProReferenceSection
                viewerId={id}
                player={player}
                duration={summary.duration}
                opponentCivs={opponentCivs}
                lang={lang}
              />
            </Suspense>
            <section className="space-y-3">
              <H2 id="builds">Build orders face à face</H2>
              <BuildsFaceToFace players={face} />
            </section>
          </>
        )}
      </AdvancedStats>
    </Reveal>
  );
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
  facts: {
    feudalAt: number | null;
    castleAt: number | null;
    imperialAt: number | null;
  },
): Promise<RankBenchmarkData | null> {
  if (facts.feudalAt === null) return null;
  const civ = player.civilization;
  const myTeam = Number(player.team);
  const kind = ageupKind(
    summary.leaderboard,
    summary.players.filter((p) => Number(p.team) === myTeam).length,
  );
  const game = await getGame(id, gameId).catch(() => null);
  const me = game?.teams
    .flat()
    .map((t) => ("player" in t ? t.player : (t as unknown as GamePlayer)))
    .find((p) => p.profile_id === id);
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
  const timings = [timingReading(dist, "feudal", facts.feudalAt)].filter(
    (r): r is TimingReading => r !== null,
  );
  const opponents = summary.players
    .filter((p) => Number(p.team) !== myTeam)
    .map((p) => p.civilization);
  const mu = matchupReadings(matchups, opponents);
  if (!ages.length && !timings.length && !mu.length) return null;
  return {
    civ,
    kind,
    rank,
    landmark:
      ref?.landmark && landmark && ref.landmark === landmark.pbgid
        ? landmark
        : null,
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
  const pick = pickProGame(
    ladder.games,
    new Set(ladder.players.map((p) => p.profile_id)),
    player.civilization,
    opponentCivs,
    [viewerId],
  );
  if (!pick) return null;
  const proSummary = await getGameSummaryFromAnyPlayer(
    pick.pro.profile_id,
    pick.gameId,
  ).catch(() => null);
  const proPlayer = proSummary?.players.find(
    (p) => Number(p.profileId) === pick.pro.profile_id,
  );
  if (!proSummary || !proPlayer) return null;
  const marks = compareToPro(player, proPlayer, duration, proSummary.duration);
  if (marks.length < 3) return null;
  return (
    <ProReference
      data={{ ...pick, marks }}
      lang={lang}
      viewerName={player.name}
    />
  );
}

/** Game details from the documented API, for players without the detailed analysis yet. */
async function BasicGame({ id, gameId }: { id: number; gameId: number }) {
  let game;
  try {
    game = await getGame(id, gameId);
  } catch (e) {
    if ((e as Partial<Aoe4WorldError>).status === 404) notFound();
    throw e;
  }
  // This endpoint lists players directly in each team (the games list wraps them in { player }).
  const teams = game.teams.map((team) =>
    team.map((t) => ("player" in t ? t.player : (t as unknown as GamePlayer))),
  );
  const me = teams.flat().find((p) => p.profile_id === id);
  return (
    <Reveal className="space-y-8">
      <header data-reveal>
        <Link
          href={`/aoe4/joueurs/${id}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> {me?.name ?? "Joueur"}
        </Link>
        <h1 className="h1-sm mt-3">
          {me?.result && (
            <span
              className={me.result === "win" ? "text-success" : "text-danger"}
            >
              {me.result === "win" ? "Victoire" : "Défaite"}{" "}
            </span>
          )}
          {me ? `en ${civLabel(me.civilization)}` : "Partie"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {modeLabel(game.kind)} · {game.map} · {formatTime(game.duration)} ·{" "}
          {new Date(game.started_at).toLocaleDateString("fr-FR", {
            dateStyle: "long",
          })}
        </p>
      </header>
      <section className="grid gap-3 sm:grid-cols-2">
        {teams.map((team, i) => (
          <Card key={i} data-reveal size="sm">
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">
                Équipe {i + 1}
                {team[0]?.result === "win"
                  ? " · victoire"
                  : team[0]?.result === "loss"
                    ? " · défaite"
                    : ""}
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {team.map((p) => (
                <Link
                  key={p.profile_id}
                  href={`/aoe4/joueurs/${p.profile_id}`}
                  className="flex justify-between gap-4 py-2 text-sm hover:text-brand-text"
                >
                  <span className={p.profile_id === id ? "font-semibold" : ""}>
                    {p.name}
                  </span>
                  <span className="text-muted-foreground">
                    {civLabel(p.civilization)}
                    {p.rating ? ` · ${p.rating}` : p.mmr ? ` · ${p.mmr}` : ""}
                    {p.rating_diff
                      ? ` (${p.rating_diff > 0 ? "+" : ""}${p.rating_diff})`
                      : ""}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        ))}
      </section>
      <p data-reveal className="text-sm text-muted-foreground">
        Pas d&apos;analyse détaillée pour cette partie (passages d&apos;âge,
        build, économie) : aoe4world ne la donne que si au moins un joueur a
        rendu son historique de parties public, et seulement pour les parties
        récentes. Les résultats restent disponibles ci-dessus.
      </p>
    </Reveal>
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/aoe4/joueurs/[id]/parties/[gameId]">) {
  const { id, gameId } = await params;
  return gamePageMetadata(id, gameId);
}

export default function GamePage({
  params,
  searchParams,
}: PageProps<"/[locale]/aoe4/joueurs/[id]/parties/[gameId]">) {
  return (
    <Suspense
      fallback={
        <p className="animate-pulse text-muted-foreground">
          Analyse de la partie…
        </p>
      }
    >
      <Analysis
        params={params}
        searchParams={
          searchParams as Promise<{ build?: string; joueur?: string }>
        }
      />
    </Suspense>
  );
}
