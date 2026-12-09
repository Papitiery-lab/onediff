import type { ModeStats, Player, SeasonStats } from "@/games/aoe4/aoe4world/types";
import { bestPastSeason, levelAtRating, peakRating, rankLevelLabel, rankProgress } from "@/games/aoe4/aoe4world/stats";
import type { SeasonPeaks } from "@/games/aoe4/aoe4world/season-peaks";
import { PeakRank } from "./peak-rank";
import { RankBadge } from "./rank-badge";
import { useLocale, useTranslations } from "next-intl";
import { intlLocale, pct as fmtPct, shortDate, type Lang } from "@/i18n/format";

const LADDERS = [
  { key: "rm_solo", label: "solo" },
  { key: "rm_team", label: "team" },
] as const;


/** Best past season of a ladder, by points. */
function bestPast(m?: ModeStats): SeasonStats | undefined {
  return bestPastSeason(m?.previous_seasons);
}

/** Rank card of one season (past or current): rank, points, world rank, record and last game, on hover, focus or tap. */
function SeasonTip({ x, high, mode, best, align, children }: { x?: SeasonStats; /** Highest rating of that season, when known. */ high?: number; mode: string; best: boolean; align: "start" | "end"; children: React.ReactNode }) {
  const t = useTranslations("Aoe4Player");
  const lang = useLocale() as Lang;
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const final = x?.rating;
  const top = high && final ? Math.max(high, final) : final;
  const level = top ? levelAtRating(top) : null;
  if (!x || !level || !top) return <span className="min-w-0">{children}</span>;
  const lines = [
    high && final && high > final ? t("seasonEnd", { rank: rankLevelLabel(x.rank_level, lang) ?? "–", rating: final }) : "",
    x.rank ? t("worldRank", { rank: nf.format(x.rank) }) : "",
    t("record", { games: x.games_count, wins: x.wins_count ?? 0, losses: x.losses_count ?? 0, rate: x.win_rate === undefined ? "–" : fmtPct(x.win_rate, lang) }),
    x.last_game_at ? t("lastGame", { date: shortDate(x.last_game_at, lang) }) : "",
  ].filter(Boolean);
  return (
    <PeakRank level={level} rankLabel={rankLevelLabel(level, lang) ?? ""} rating={top} title={`${t("seasonN", { n: x.season })} · ${mode} · ${t("peakRank")}`} lines={lines} note={best ? t("bestSeasonNote") : undefined} align={align}>
      {children}
    </PeakRank>
  );
}

/** "90 points avant Or III", with how much of the current division is done. */
function NextRank({ rating }: { rating: number }) {
  const t = useTranslations("Aoe4Player");
  const lang = useLocale() as Lang;
  const r = rankProgress(rating);
  if (!r.next) return <p className="text-sm text-muted-foreground">{t("topDivision")}</p>;
  return (
    <div className="space-y-1 pt-1">
      <p className="text-sm">
        <span className="font-mono font-semibold tabular-nums">{r.missing}</span> {t("pointsBefore", { count: r.missing, rank: rankLevelLabel(r.next.level, lang) ?? "" })}
      </p>
      <div
        className="h-2 w-52 max-w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={t("progressTo", { rank: rankLevelLabel(r.next.level, lang) ?? "" })}
        aria-valuenow={Math.round(100 * r.progress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-gradient-to-r from-mustard via-brand to-pink" style={{ width: `${Math.round(100 * r.progress)}%` }} />
      </div>
    </div>
  );
}

/** The rating, with the highest rank reached shown on hover, focus or tap. */
export function Peak({ m, className, align, children }: { m?: ModeStats; className?: string; align?: "start" | "end"; children: React.ReactNode }) {
  const t = useTranslations("Aoe4Player");
  const lang = useLocale() as Lang;
  const peak = peakRating(m);
  const level = levelAtRating(peak);
  if (!peak || !level) return <span className={className}>{children}</span>;
  return (
    <PeakRank level={level} rankLabel={rankLevelLabel(level, lang) ?? ""} rating={peak} title={t("peakRank")} align={align}>
      <span className={className}>{children}</span>
    </PeakRank>
  );
}

function LadderCard({ label, m, season, peaks, ladderKey }: { label: string; m?: ModeStats; season: number | undefined; peaks?: SeasonPeaks; ladderKey: "rm_solo" | "rm_team" }) {
  const t = useTranslations("Aoe4Player");
  const lang = useLocale() as Lang;
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const pct = (n?: number) => (n === undefined ? "–" : fmtPct(n, lang));
  const best = bestPast(m);
  const ranked = !!m && m.games_count > 0 && !!m.rank_level && m.rank_level !== "unranked";
  return (
    <div className="flex items-center gap-5 rounded-xl border border-border bg-card p-4 shadow-stack sm:p-5">
      <RankBadge level={ranked ? m!.rank_level : "unranked"} size={96} label={false} />
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          {label}
          {season ? ` · ${t("season", { n: season })}` : ""}
        </p>
        <p className="text-2xl font-bold tracking-tight sm:text-[28px]">{ranked ? rankLevelLabel(m!.rank_level, lang) : t("unranked")}</p>
        {ranked ? (
          <>
            <p className="tabular-nums">
              <Peak m={m} className="font-mono text-3xl font-semibold">{m!.rating}</Peak>
              <span className="text-sm text-muted-foreground"> {t("points")} · {t("worldRank", { rank: nf.format(m!.rank ?? 0) })}</span>
            </p>
            <p className="text-sm text-muted-foreground tabular-nums">
              {t("record", { games: m!.games_count, wins: m!.wins_count ?? 0, losses: m!.losses_count ?? 0, rate: pct(m!.win_rate) })}
            </p>
            <NextRank rating={m!.rating ?? 0} />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {m && m.games_count > 0 ? t("placement", { games: m.games_count }) : t("noRanked")}
          </p>
        )}
        {!ranked && best && (
          <p className="text-sm text-muted-foreground">
            <SeasonTip x={best} high={best ? peaks?.[ladderKey]?.[best.season] : undefined} mode={label} best align="start">
              <span>{t("bestPast", { rank: rankLevelLabel(best.rank_level, lang) ?? "", rating: best.rating ?? 0, season: best.season })}</span>
            </SeasonTip>
          </p>
        )}
      </div>
    </div>
  );
}

/** Current season of the two ranked ladders, big, then past seasons, small. */
export function SeasonPanel({ player, peaks }: { player: Player; peaks?: SeasonPeaks }) {
  const t = useTranslations("Aoe4Player");
  const lang = useLocale() as Lang;
  const season = player.modes.rm_solo?.season ?? player.modes.rm_team?.season;
  const past = new Map<number, Partial<Record<"rm_solo" | "rm_team", SeasonStats>>>();
  for (const { key } of LADDERS) {
    for (const s of player.modes[key]?.previous_seasons ?? []) {
      if (!s.games_count) continue;
      past.set(s.season, { ...past.get(s.season), [key]: s });
    }
  }
  const seasons = [...past.entries()].sort((a, b) => b[0] - a[0]);

  return (
    <section aria-labelledby="saison">
      <h2 id="saison" className="sr-only">
        {t("currentSeason")}
      </h2>
      {/* Solo and team of the season stacked on the left, past seasons listed beside them: no sideways scrolling (Martin, 06/12). */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div className="grid gap-5">
          {LADDERS.map((l) => (
            <LadderCard key={l.key} label={t(l.label)} m={player.modes[l.key]} season={season} peaks={peaks} ladderKey={l.key} />
          ))}
        </div>
        {seasons.length > 0 && (
          <div className="space-y-2 rounded-xl border border-border bg-card p-3">
            <p className="font-pixel text-xs uppercase text-muted-foreground">{t("pastSeasons")}</p>
            <ul className="divide-y divide-border">
              {seasons.map(([n, s]) => (
                <li key={n} className="grid grid-cols-[4.5rem_1fr_1fr] items-center gap-2 py-1.5 text-xs">
                  <span className="font-pixel text-xs uppercase text-muted-foreground">{t("seasonN", { n })}</span>
                  {LADDERS.map((l, i) => {
                    const x = s[l.key];
                    const mode = l.label === "solo" ? t("solo") : t("teamShort");
                    return (
                      <span key={l.key} className="flex min-w-0 items-center gap-1.5">
                        <SeasonTip x={x} high={peaks?.[l.key]?.[n]} mode={mode} best={!!x && x === bestPastSeason(player.modes[l.key]?.previous_seasons)} align={i === 0 ? "start" : "end"}>
                          <span className="flex min-w-0 items-center gap-1.5">
                            <RankBadge level={x?.rank_level ?? "unranked"} size={22} label={false} />
                            <span className="min-w-0 leading-tight">
                              <span className="block truncate">{x ? (rankLevelLabel(x.rank_level, lang) ?? "–") : "–"}</span>
                              {x && <span className="block font-mono text-xs text-muted-foreground tabular-nums">{x.rating ?? "–"}</span>}
                            </span>
                          </span>
                        </SeasonTip>
                      </span>
                    );
                  })}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
