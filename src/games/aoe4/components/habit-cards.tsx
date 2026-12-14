import { getLocale, getTranslations } from "next-intl/server";
import { Sparkline } from "@/components/common/sparkline";
import { HABIT_MIN_GAMES, habitSeries, type HabitDef, type HabitReading } from "@/core/gamification/habits";
import { loadHabitGames } from "@/games/aoe4/gamification/load";
import { HABITS, readSeasonHabits, recentAverage, type HabitGame, type HabitKey } from "@/games/aoe4/gamification/habits";
import { BadgeEmblem } from "./badge-emblem";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const SHOWN: Record<HabitKey | "rating", (v: number) => string> = {
  production: (v) => `${Math.round(v)} %`,
  pace: (v) => `${Math.round(v)} %`,
  safe: (v) => String(Math.round(v * 10) / 10),
  pressure: (v) => String(Math.round(v * 10) / 10),
  start: (v) => clock(v),
  rating: (v) => String(Math.round(v)),
};
const plain: Record<HabitKey, (v: number) => string> = { ...SHOWN, production: (v) => String(v), pace: (v) => String(v) };

/** The 1DIFF rating as a curve without tiers (Martin, 14/12: "le graphique des notes 1DIFF"). */
const RATING: HabitDef<HabitGame, "rating"> = { key: "rating", lowerIsBetter: false, tiers: [0, 0, 0, 0, 0, 0], value: (g) => g.rating };

/**
 * Game habits as badges with tiers and a progress curve each (Martin, 07/12/2026), read over the whole season
 * (Martin, 14/12), with the last 10 games as the current form and the 1DIFF rating's curve first.
 */
export async function HabitCards({ profileIds }: { profileIds: number[] }) {
  const [t, locale, { games }] = await Promise.all([getTranslations("Aoe4Habits"), getLocale(), loadHabitGames(profileIds)]);
  if (games.length === 0) return <p className="text-sm text-muted-foreground">{t("habitsEmpty")}</p>;
  const readings = readSeasonHabits(games);
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short" });
  const datesOf = (series: { at: string }[]): [string, string] | undefined => (series.length > 1 ? [day(series[0].at), day(series[series.length - 1].at)] : undefined);
  const won = new Map(games.map((g) => [g.at, g.won]));
  const withResult = <P extends { at: string }>(series: P[]) => series.map((p) => ({ ...p, won: won.get(p.at) ?? null }));

  const ratingSeries = withResult(habitSeries(games, RATING));
  const ratingValues = games.map((g) => g.rating).filter((v): v is number => v !== null);
  const ratingSeason = ratingValues.length ? Math.round(ratingValues.reduce((a, b) => a + b, 0) / ratingValues.length) : null;
  const ratingRecent = recentAverage(games, (g) => g.rating);

  /** The last 10 games against the season, in words: the current form. */
  const form = (season: number, recent: number | null, lowerIsBetter: boolean, show: (v: number) => string) => {
    if (recent === null) return null;
    const delta = recent - season;
    const better = lowerIsBetter ? delta < 0 : delta > 0;
    const tone = Math.abs(delta) < Math.max(0.5, Math.abs(season) * 0.03) ? "text-muted-foreground" : better ? "text-success" : "text-destructive";
    const word = tone === "text-muted-foreground" ? t("formSteady") : better ? t("formUp") : t("formDown");
    return (
      <span className={tone}>
        {t("formLast", { value: show(recent) })} · {word}
      </span>
    );
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("habitsLead", { n: games.length })}</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {ratingSeason !== null && ratingSeries.length >= 2 && (
          <li className="space-y-3 rounded-xl border bg-card p-4 md:col-span-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="font-medium">{t("rating.name")}</span>
              <span className="text-xs text-muted-foreground">{t("rating.rule")}</span>
            </div>
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className="text-2xl font-bold tabular-nums">{ratingSeason}</span>
              <span className="text-muted-foreground">{t("seasonAverage")}</span>
              {form(ratingSeason, ratingRecent, false, SHOWN.rating)}
            </p>
            <Sparkline points={ratingSeries} lowerIsBetter={false} format={SHOWN.rating} dates={datesOf(ratingSeries)} label={t("curve", { count: ratingSeries.length })} />
          </li>
        )}
        {HABITS.map((def, i) => {
          const r: HabitReading<HabitKey> = readings[i];
          const series = withResult(habitSeries(games, def));
          const name = t(`habit.${def.key}.name`);
          const show = SHOWN[def.key];
          return (
            <li key={def.key} className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex items-start gap-3">
                <BadgeEmblem glyph={def.key} tier={r.tier} size={44} title={r.tier ? `${name}, ${t(`tier.${r.tier}`)}` : name} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="font-medium">{name}</span>
                    <span className={r.tier ? "text-sm font-medium" : "text-sm text-muted-foreground"}>{r.tier ? t(`tier.${r.tier}`) : "—"}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{t(`habit.${def.key}.rule`)}</p>
                </div>
              </div>
              {r.average === null ? (
                <p className="text-sm text-muted-foreground">{t("notEnough", { n: Math.max(1, HABIT_MIN_GAMES - r.games) })}</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium tabular-nums">{t(`habit.${def.key}.value`, { value: plain[def.key](r.average) })}</p>
                  <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    {form(r.average, recentAverage(games, def.value), def.lowerIsBetter, show)}
                    <span>· {r.next ? t("next", { tier: t(`tier.${r.next.tier}`), value: show(r.next.target) }) : t("top")}</span>
                  </p>
                  <Sparkline
                    points={series}
                    lowerIsBetter={def.lowerIsBetter}
                    target={r.next?.target}
                    targetLabel={r.next ? t(`tier.${r.next.tier}`) : undefined}
                    format={show}
                    dates={datesOf(series)}
                    label={t("curve", { count: series.length })}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-success" aria-hidden />{t("legendWin")}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-destructive" aria-hidden />{t("legendLoss")}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-brand" aria-hidden />{t("legendLine")}</span>
        <span>{t("legendUp")}</span>
      </p>
      <p className="text-xs text-muted-foreground">{t("habitsHelp")}</p>
    </div>
  );
}
