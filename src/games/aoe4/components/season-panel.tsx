import type { ModeStats, Player, SeasonStats } from "@/games/aoe4/aoe4world/types";
import { levelAtRating, peakRating, rankLevelLabel, rankProgress } from "@/games/aoe4/aoe4world/stats";
import type { SeasonPeaks } from "@/games/aoe4/aoe4world/season-peaks";
import { PeakRank } from "./peak-rank";
import { RankBadge } from "./rank-badge";
import { useLocale, useTranslations } from "next-intl";
import { intlLocale, pct as fmtPct, type Lang } from "@/i18n/format";

const LADDERS = [
  { key: "rm_solo", label: "solo" },
  { key: "rm_team", label: "team" },
] as const;


/** Best past season of a ladder, by points. */
function bestPast(m?: ModeStats): SeasonStats | undefined {
  return (m?.previous_seasons ?? []).filter((s) => s.games_count && s.rank_level && s.rank_level !== "unranked").sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
}

/**
 * A past season, with its card on hover, focus or tap: the highest rank reached that season (aoe4world
 * page; the final one when unknown), the end of season rank when it differs, world rank, record and last game.
 */
function SeasonTip({ x, high, mode, best, align, children }: { x?: SeasonStats; high?: number; mode: string; best: boolean; align: "start" | "end"; children: React.ReactNode }) {
  const t = useTranslations("Aoe4Player");
  const lang = useLocale() as Lang;
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const final = x?.rating;
  const top = high && final ? Math.max(high, final) : (final ?? high);
  const level = top ? levelAtRating(top) : null;
  if (!x || !top || !level) return <>{children}</>;
  const lines = [
    final && top > final ? t("seasonEnd", { rank: rankLevelLabel(x.rank_level, lang) ?? "–", rating: final }) : "",
    x.rank ? t("worldRank", { rank: nf.format(x.rank) }) : "",
    t("record", { games: x.games_count, wins: x.wins_count ?? 0, losses: x.losses_count ?? 0, rate: x.win_rate === undefined ? "–" : fmtPct(x.win_rate, lang) }),
    // Past seasons: the year matters ("29/12/2025", not "29/12").
    x.last_game_at ? t("lastGame", { date: new Date(x.last_game_at).toLocaleDateString(intlLocale(lang), { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Paris" }) }) : "",
  ].filter(Boolean);
  return (
    <PeakRank level={level} rankLabel={rankLevelLabel(level, lang) ?? ""} rating={top} title={`${t("seasonN", { n: x.season })} · ${mode} · ${t("seasonPeak")}`} lines={lines} note={best ? t("bestSeasonNote") : undefined} align={align}>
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
        className="h-1.5 w-full max-w-52 overflow-hidden rounded-full bg-muted"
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

function LadderCard({ label, m, season, high }: { label: string; m?: ModeStats; season: number | undefined; /** Highest rating of each past season. */ high?: Record<number, number> }) {
  const t = useTranslations("Aoe4Player");
  const lang = useLocale() as Lang;
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const pct = (n?: number) => (n === undefined ? "–" : fmtPct(n, lang));
  const best = bestPast(m);
  const ranked = !!m && m.games_count > 0 && !!m.rank_level && m.rank_level !== "unranked";
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
      <RankBadge level={ranked ? m!.rank_level : "unranked"} size={64} label={false} />
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-medium text-muted-foreground">
          {label}
          {season ? ` · ${t("season", { n: season })}` : ""}
        </p>
        <p className="text-xl font-bold tracking-tight">{ranked ? rankLevelLabel(m!.rank_level, lang) : t("unranked")}</p>
        {ranked ? (
          <>
            <p className="tabular-nums">
              <Peak m={m} className="font-mono text-2xl font-semibold">{m!.rating}</Peak>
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
            <SeasonTip x={best} high={high?.[best.season]} mode={label} best align="start">
              {t("bestPast", { rank: rankLevelLabel(best.rank_level, lang) ?? "", rating: best.rating ?? 0, season: best.season })}
            </SeasonTip>
          </p>
        )}
      </div>
    </div>
  );
}

/** Current season of the two ranked ladders, big, then past seasons, small. */
export function SeasonPanel({ player, peaks }: { player: Player; /** Highest rating of each past season (getSeasonPeaks). */ peaks?: SeasonPeaks }) {
  const t = useTranslations("Aoe4Player");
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
      {/* Compact (Martin, 13/12 then 14/12): solo, team and past seasons side by side on large screens,
          past seasons as one row per season (solo and team columns); stacked on mobile. */}
      <div className={`grid gap-3 sm:grid-cols-2 ${seasons.length > 0 ? "lg:grid-cols-3" : ""}`}>
        {LADDERS.map((l) => (
          <LadderCard key={l.key} label={t(l.label)} m={player.modes[l.key]} season={season} high={peaks?.[l.key]} />
        ))}
        {seasons.length > 0 && (
          // On large screens the list takes the height of the two cards and scrolls inside it.
          <div className="relative rounded-xl border border-border bg-card sm:col-span-2 lg:col-span-1 lg:min-h-40">
            <div className="px-3 py-2 lg:absolute lg:inset-0 lg:overflow-y-auto lg:[scrollbar-width:thin]">
              <table className="w-full text-xs">
                <caption className="sr-only">{t("pastSeasons")}</caption>
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th scope="col" className="pb-1 font-pixel font-normal uppercase">{t("pastSeasonsShort")}</th>
                    <th scope="col" className="pb-1 font-medium">{t("solo")}</th>
                    <th scope="col" className="pb-1 font-medium">{t("teamShort")}</th>
                  </tr>
                </thead>
                <tbody>
                  {seasons.map(([n, s]) => (
                    <tr key={n} className="border-t border-border/60">
                      <th scope="row" className="py-1 pr-2 text-left font-semibold text-muted-foreground">S{n}</th>
                      {LADDERS.map((l, i) => {
                        const x = s[l.key];
                        return (
                          <td key={l.key} className="py-1">
                            <SeasonTip x={x} high={peaks?.[l.key]?.[n]} mode={l.label === "solo" ? t("solo") : t("teamShort")} best={!!x && x === bestPast(player.modes[l.key])} align={i === 0 ? "start" : "end"}>
                              <span className="flex items-center gap-1.5">
                                <RankBadge level={x?.rank_level ?? "unranked"} size={20} label={false} />
                                <span className="font-mono tabular-nums">{x?.rating ?? "–"}</span>
                              </span>
                            </SeasonTip>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
