import { CivSlugFlag } from "./civ-flag";
import { ScrollRow } from "@/components/common/scroll-row";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";
import type { GameReport } from "@/games/aoe4/analysis/game";
import type { AgeRace, DuelRow, Leader, Opening, Title } from "@/games/aoe4/analysis/insights";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const nfIn = (lang: string) => new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR");
// Your team in orange, the other in blue: teal means "good" elsewhere (mockup 05/12).
const TEAM_TONE = ["bg-brand", "bg-info"];

export const ANALYSIS_VIEWS = ["joueurs", "economie", "combats", "builds"] as const;
export type AnalysisView = (typeof ANALYSIS_VIEWS)[number];

/**
 * The analysis in four views instead of one long page (Martin, 16/12): players and the end-of-game table first
 * (no summary), then economy, fights and builds. One block at a time, sticky under the header.
 */
export function AnalysisTabs({ current, hrefFor }: { current: AnalysisView; hrefFor: (v: AnalysisView) => string }) {
  const t = useTranslations("GameAnalysis.tabs");
  return (
    <ScrollRow
      aria-label={t("label")}
      className="sticky top-[var(--page-bar-top)] z-20 -mx-4 overflow-x-auto border-b border-border bg-background/90 px-4 backdrop-blur [scrollbar-width:none]"
    >
      <ul className="flex gap-1 whitespace-nowrap text-sm">
        {ANALYSIS_VIEWS.map((v) => (
          <li key={v}>
            <Link
              href={hrefFor(v)}
              scroll={false}
              aria-current={v === current ? "page" : undefined}
              className={
                v === current
                  ? "-mb-px block border-b-2 border-info px-3 py-3 font-medium text-foreground"
                  : "-mb-px block border-b-2 border-transparent px-3 py-3 text-muted-foreground hover:text-foreground"
              }
            >
              {t(v)}
            </Link>
          </li>
        ))}
      </ul>
    </ScrollRow>
  );
}

export type PlayerInsight = { opening: Opening; titles: Title[]; missing: { count: number; at: number | null; stops: number } };

/** One card per player: detected opening with its confidence, titles, missing villagers. */
export function PlayersOverview({ report, insights, viewer }: { report: GameReport; insights: Map<number, PlayerInsight>; viewer: number }) {
  const tx = useTranslations("Aoe4GameInsights");
  const lang = useLocale();
  return (
    <div className="space-y-4">
      {report.teams.map((team, i) => (
        <div key={i} className="space-y-2">
          <p className="font-pixel text-xs uppercase text-muted-foreground">
            {i === 0 && report.me ? pick(lang, "Ton équipe", "Your team") : `${pick(lang, "Équipe", "Team")} ${i + 1}`} · {team[0]?.player.result === "win" ? pick(lang, "victoire", "victory") : pick(lang, "défaite", "defeat")}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {team.map((p) => {
              const ins = insights.get(p.profileId);
              return (
                <div key={p.profileId} className={`rounded-xl border bg-card p-4 ${p.profileId === viewer ? "border-brand/60" : "border-border"}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <Link href={`/aoe4/joueurs/${p.profileId}`} className="font-medium hover:text-brand-text">
                      {p.player.name}
                    </Link>
                    <CivSlugFlag civ={p.player.civilization} className="h-5" />
                  </div>
                  {ins && (
                    <>
                      <p className="mt-2 text-sm">
                        <span className="font-pixel text-xs uppercase text-muted-foreground">{tx("opening")}{" "}</span>
                        <span className="font-medium">{ins.opening.label}</span>{" "}
                        <span className="tabular-nums text-muted-foreground" title={tx("howSureWeAreThat")}>
                          {tx("sureAt")}{" "}{ins.opening.confidence} %)
                        </span>
                      </p>
                      {ins.opening.reason && <p className="text-xs text-muted-foreground">{ins.opening.reason}</p>}
                      {ins.titles.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {ins.titles.map((t) => (
                            <li
                              key={t.id}
                              title={t.detail}
                              className={`rounded-lg border px-2 py-0.5 font-pixel text-xs uppercase ${t.good ? "border-success/60 text-success" : "border-danger/60 text-danger"}`}
                            >
                              {t.label}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-2 text-sm text-muted-foreground">
                        {ins.missing.count <= 1 || ins.missing.at === null ? (
                          <>{tx("almostContinuousVillagerProduction")}</>
                        ) : (
                          <>
                            {tx("about")}{" "}<span className="font-medium text-danger">{ins.missing.count} {tx("missingVillagers")}</span> {pick(lang, "à", "at")}{" "}
                            {clock(ins.missing.at)} {tx("comparedWithItsTownCenters")}</>
                        )}
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Age-ups as a plain table (Martin, 14/12: the time tracks were "incompréhensibles"): one row per player, team by
 * team, one column per age; the fastest of each age in yellow, the others with their gap to them.
 */
export function AgeRaceView({ race, teamIndex }: { race: AgeRace; teamIndex: (team: number) => number }) {
  const tx = useTranslations("Aoe4GameInsights");
  const players = [...new Map(race.flatMap((a) => a.entries).map((e) => [e.profileId, e])).values()].sort(
    (a, b) => teamIndex(a.team) - teamIndex(b.team) || (race[0]?.entries.find((x) => x.profileId === a.profileId)?.at ?? 1e9) - (race[0]?.entries.find((x) => x.profileId === b.profileId)?.at ?? 1e9),
  );
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[22rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-1.5 pr-3 font-medium" />
              {race.map((a) => (
                <th key={a.age} className="px-2 py-1.5 text-right font-medium">{a.age}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={p.profileId} className="border-b border-border/60 last:border-0">
                <td className="py-1.5 pr-3">
                  <span className="flex items-center gap-1.5">
                    <span className={`inline-block size-2.5 shrink-0 ${TEAM_TONE[teamIndex(p.team) % 2]}`} aria-hidden />
                    <span className="truncate">{p.name}</span>
                  </span>
                </td>
                {race.map((a) => {
                  const e = a.entries.find((x) => x.profileId === p.profileId);
                  const first = a.entries[0];
                  const top = e && e.profileId === first.profileId;
                  return (
                    <td key={a.age} className="px-2 py-1.5 text-right tabular-nums">
                      {e ? (
                        <>
                          <span className={top ? "font-semibold text-mustard-text" : ""}>{clock(e.at)}</span>
                          {!top && <span className="ml-1 text-xs text-muted-foreground">+{clock(e.at - first.at)}</span>}
                        </>
                      ) : (
                        <span className="text-muted-foreground">–</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{tx("ageTableLegend")}</p>
    </div>
  );
}

/** Score leaders, then team against team bars. */
export function LeadersAndDuel({ leaders, duel, teamNames }: { leaders: Leader[]; duel: DuelRow[]; teamNames: string[] }) {
  const nf = nfIn(useLocale());
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
      <ul className="divide-y divide-border border-y border-border text-sm">
        {leaders.map((l) => (
          <li key={l.category} className="flex items-baseline justify-between gap-3 py-2">
            <span className="text-muted-foreground">{l.category}</span>
            <span>
              <span className="font-medium">{l.name}</span> <span className="tabular-nums text-muted-foreground">{nf.format(l.value)}</span>
            </span>
          </li>
        ))}
      </ul>
      {teamNames.length === 2 && (
        <div className="space-y-3">
          <p className="flex justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className={`inline-block size-2.5 ${TEAM_TONE[0]}`} />{teamNames[0]}</span>
            <span className="flex items-center gap-1.5">{teamNames[1]}<span className={`inline-block size-2.5 ${TEAM_TONE[1]}`} /></span>
          </p>
          {duel.map((r) => {
            const total = r.values[0] + r.values[1] || 1;
            return (
              <div key={r.label}>
                <p className="mb-1 flex justify-between text-sm">
                  <span className="tabular-nums">{nf.format(r.values[0])}</span>
                  <span className="text-muted-foreground">{r.label}</span>
                  <span className="tabular-nums">{nf.format(r.values[1])}</span>
                </p>
                <div className="flex h-3 gap-0.5">
                  <span className={TEAM_TONE[0]} style={{ width: `${(100 * r.values[0]) / total}%` }} />
                  <span className={TEAM_TONE[1]} style={{ width: `${(100 * r.values[1]) / total}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
