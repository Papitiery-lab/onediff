import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import {
  RANK_GROUP_LABEL,
  RANK_GROUP_LABEL_EN,
  type AgeComparison,
  type AgeupKind,
  type AgeupLandmark,
  type CivMatchup,
  type RankGroup,
  type TimingReading,
} from "@/games/aoe4/analysis/age-benchmark";
import { biggestGap, type Mark } from "@/games/aoe4/analysis/pro-reference";
import type { GamePlayer } from "@/games/aoe4/aoe4world/types";
import { RankBadge } from "./rank-badge";
import { flagSrc } from "./civ-flag";
import { cn } from "@/lib/utils";

type Lang = "fr" | "en";

export type RankBenchmarkData = {
  civ: string;
  kind: AgeupKind;
  rank: RankGroup | null;
  /** The landmark the averages share, when they are for the player's own landmark. */
  landmark: AgeupLandmark | null;
  games: number;
  ages: AgeComparison[];
  timings: TimingReading[];
  matchups: CivMatchup[];
};

/** A gap in seconds, short: "11 s", "1 min 05" ("1:05" in English). */
const gap = (s: number, lang: Lang) => (s < 60 ? `${s} s` : formatTime(s, lang));
const range = (from: number, to: number, lang: Lang) => `${formatTime(from, lang)} – ${formatTime(to, lang)}`;

function Flag({ civ, lang }: { civ: string; lang: Lang }) {
  return (
    // Tiny static image; next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={flagSrc(civ)} alt="" width={104} height={56} loading="lazy" className="inline-block h-4 w-auto shrink-0" title={civLabel(civ, lang)} />
  );
}

/**
 * The player's game against the players of their civilization, at their rank and in the same mode:
 * age-ups against the average, the win rate of each age-up time, and the matchups of the game.
 */
export async function RankBenchmark({ data, lang }: { data: RankBenchmarkData; lang: Lang }) {
  const t = await getTranslations("GameAnalysis.bench");
  const rankName = data.rank ? (lang === "en" ? RANK_GROUP_LABEL_EN : RANK_GROUP_LABEL)[data.rank] : null;
  const civ = civLabel(data.civ, lang);
  const who = t("who", { civ, rank: rankName ?? "", hasRank: data.rank ? "yes" : "no" });
  return (
    <section className="space-y-3" aria-labelledby="reperes">
      <div data-reveal className="flex flex-wrap items-center gap-3">
        {data.rank && <RankBadge level={`${data.rank}_2`} size={36} label={false} />}
        <div className="min-w-0">
          <h2 id="reperes" className="scroll-mt-32 text-lg font-semibold">
            {t("title")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {who} · {t(`mode.${data.kind}`)}
            {data.landmark ? ` · ${t("landmark", { name: data.landmark.name })}` : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {data.ages.length > 0 && (
          <Card data-reveal size="sm">
            <CardContent className="space-y-2">
              <p className="text-sm font-medium">{t("agesTitle")}</p>
              <ul className="divide-y divide-border text-sm">
                {data.ages.map((r) => (
                  <li key={r.age} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[5.5rem_1fr_auto]">
                    <span className="font-medium">{t(`age.${r.age}`)}</span>
                    <span className="col-span-2 row-start-2 text-muted-foreground tabular-nums sm:col-span-1 sm:row-start-auto">
                      {t("youVsAverage", { mine: formatTime(r.mine, lang), average: formatTime(r.average, lang) })}
                    </span>
                    <span className={cn("col-start-2 row-start-1 text-right tabular-nums sm:col-start-auto sm:row-start-auto", r.diff <= 0 ? "text-success" : "text-brand-text")}>
                      {Math.abs(r.diff) < 5 ? t("onPar") : r.diff < 0 ? t("earlier", { gap: gap(-r.diff, lang) }) : t("toGain", { gap: gap(r.diff, lang) })}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {data.timings.length > 0 && (
          <Card data-reveal size="sm">
            <CardContent className="space-y-3">
              <p className="text-sm font-medium">{t("timingTitle")}</p>
              {data.timings.map((r) => {
                const inBest = r.band !== null && r.band.from === r.best.from;
                return (
                  <div key={r.age} className="space-y-1.5">
                    <p className="text-sm">
                      <span className="font-medium">{t(`age.${r.age}`)} : </span>
                      {inBest
                        ? t("timingBest", { mine: formatTime(r.mine, lang), rate: r.best.winRate })
                        : t("timingGoal", {
                            range: range(r.best.from, r.best.to, lang),
                            rate: r.best.winRate,
                            mine: formatTime(r.mine, lang),
                            mineRate: r.band ? Math.round(r.band.winRate) : r.overall,
                            known: r.band ? "yes" : "no",
                          })}
                    </p>
                    <WinBar best={r.best.winRate} mine={r.band ? Math.round(r.band.winRate) : null} overall={r.overall} labels={{ best: t("barBest"), mine: t("barMine"), overall: t("barOverall") }} />
                  </div>
                );
              })}
              <p className="text-xs text-muted-foreground">{t("timingNote")}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {data.matchups.length > 0 && (
        <Card data-reveal size="sm">
          <CardContent className="space-y-2">
            <p className="text-sm font-medium">{t("matchupTitle", { civ })}</p>
            <ul className="flex flex-wrap gap-2">
              {data.matchups.map((m) => (
                <li key={m.opponent} className="inline-flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-sm">
                  <Flag civ={m.opponent} lang={lang} />
                  <span>{civLabel(m.opponent, lang)}</span>
                  <span className={cn("font-medium tabular-nums", m.winRate >= 50 ? "text-success" : "text-brand-text")}>{m.winRate} %</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              {data.matchups.some((m) => m.winRate < 48) ? t("matchupHard") : t("matchupFine")}
            </p>
          </CardContent>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">{t("source", { games: data.games })}</p>
    </section>
  );
}

/** Win rate of the best band, of the player's band and of everyone, on one 35-65 % scale. */
function WinBar({ best, mine, overall, labels }: { best: number; mine: number | null; overall: number; labels: { best: string; mine: string; overall: string } }) {
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - 35) / 30) * 100))}%`;
  return (
    <div className="relative h-6" aria-hidden="true">
      <div className="absolute inset-x-0 top-2.5 h-1 rounded-full bg-border" />
      <span className="absolute top-1 h-4 w-0.5 bg-muted-foreground/60" style={{ left: pos(overall) }} title={`${labels.overall} ${overall} %`} />
      <span className="absolute top-1.5 size-3 -translate-x-1/2 rounded-full bg-success" style={{ left: pos(best) }} title={`${labels.best} ${best} %`} />
      {mine !== null && (
        <span className="absolute top-1.5 size-3 -translate-x-1/2 rounded-full border-2 border-brand bg-card" style={{ left: pos(mine) }} title={`${labels.mine} ${mine} %`} />
      )}
    </div>
  );
}

export type ProReferenceData = {
  gameId: number;
  pro: GamePlayer;
  opponent: GamePlayer | null;
  sameMatchup: boolean;
  marks: Mark[];
};

/** The viewer's game against a top player's game on the same civilization, on a few marks. */
export async function ProReference({ data, lang, viewerName }: { data: ProReferenceData; lang: Lang; viewerName: string }) {
  const t = await getTranslations("GameAnalysis.pro");
  const focus = biggestGap(data.marks);
  const fmt = (m: Mark, v: number | null) => (v === null ? "—" : m.as === "time" ? formatTime(v, lang) : String(v));
  return (
    <section className="space-y-3" aria-labelledby="reference-pro">
      <h2 id="reference-pro" data-reveal className="scroll-mt-32 text-lg font-semibold">
        {t("title")}
      </h2>
      <Card data-reveal size="sm">
        <CardContent className="space-y-3">
          <p className="text-sm">
            {t("intro", {
              pro: data.pro.name,
              rating: data.pro.rating ?? data.pro.mmr ?? 0,
              civ: civLabel(data.pro.civilization, lang),
              opponent: data.opponent ? civLabel(data.opponent.civilization, lang) : "",
              same: data.sameMatchup ? "yes" : "no",
              result: data.pro.result === "win" ? "win" : "loss",
            })}{" "}
            <Link href={`/aoe4/joueurs/${data.pro.profile_id}/parties/${data.gameId}`} className="font-medium text-brand-text underline-offset-4 hover:underline">
              {t("open")}
            </Link>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-1.5 pr-3 font-normal">{t("mark")}</th>
                  <th className="py-1.5 pr-3 font-normal">{viewerName}</th>
                  <th className="py-1.5 font-normal">{data.pro.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.marks.map((m) => {
                  const ahead = m.mine !== null && m.pro !== null && (m.higherIsBetter ? m.mine >= m.pro : m.mine <= m.pro);
                  return (
                    <tr key={m.key} className={cn(focus?.key === m.key && "bg-brand/10")}>
                      <td className="py-2 pr-3">{t(`marks.${m.key}`)}</td>
                      <td className={cn("py-2 pr-3", ahead && "text-success")}>{fmt(m, m.mine)}</td>
                      <td className="py-2">{fmt(m, m.pro)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="rounded-lg border border-brand/40 bg-brand/5 px-3 py-2 text-sm">
            {focus
              ? t(`focus.${focus.key}`, { mine: fmt(focus, focus.mine), pro: fmt(focus, focus.pro) })
              : t("focusNone")}
          </p>
          <p className="text-xs text-muted-foreground">{t("note")}</p>
        </CardContent>
      </Card>
    </section>
  );
}
