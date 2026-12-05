import type { ModeStats, Player, SeasonStats } from "@/games/aoe4/aoe4world/types";
import { rankLevelLabel, rankProgress } from "@/games/aoe4/aoe4world/stats";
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

function LadderCard({ label, m, season }: { label: string; m?: ModeStats; season: number | undefined }) {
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
              <span className="font-mono text-3xl font-semibold">{m!.rating}</span>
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
            {t("bestPast", { rank: rankLevelLabel(best.rank_level, lang) ?? "", rating: best.rating ?? 0, season: best.season })}
          </p>
        )}
      </div>
    </div>
  );
}

/** Current season of the two ranked ladders, big, then past seasons, small. */
export function SeasonPanel({ player }: { player: Player }) {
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
    <section aria-labelledby="saison" className="space-y-6">
      <h2 id="saison" className="sr-only">
        {t("currentSeason")}
      </h2>
      <div className="grid gap-5 md:grid-cols-2">
        {LADDERS.map((l) => (
          <LadderCard key={l.key} label={t(l.label)} m={player.modes[l.key]} season={season} />
        ))}
      </div>
      {seasons.length > 0 && (
        <div className="space-y-2">
          <p className="font-pixel text-[11px] uppercase text-muted-foreground">{t("pastSeasons")}</p>
          <ul className="flex gap-2 overflow-x-auto pb-2">
            {seasons.map(([n, s]) => (
              <li key={n} className="min-w-36 shrink-0 rounded-xl border border-border bg-card px-3 py-2">
                <p className="font-pixel text-[10px] uppercase text-muted-foreground">{t("seasonN", { n })}</p>
                {LADDERS.map((l) => {
                  const x = s[l.key];
                  return (
                    <div key={l.key} className="mt-1 flex items-center gap-2 text-xs">
                      <RankBadge level={x?.rank_level ?? "unranked"} size={22} label={false} />
                      <span className="w-12 text-muted-foreground">{l.label === "solo" ? t("solo") : t("teamShort")}</span>
                      <span className="truncate">{x ? `${rankLevelLabel(x.rank_level, lang) ?? "–"} · ${x.rating ?? "–"}` : "–"}</span>
                    </div>
                  );
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
