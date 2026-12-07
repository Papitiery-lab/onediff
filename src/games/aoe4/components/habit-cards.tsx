import { getTranslations } from "next-intl/server";
import { Sparkline } from "@/components/common/sparkline";
import { HABIT_MIN_GAMES, habitSeries, readHabits, type HabitReading } from "@/core/gamification/habits";
import { loadHabitGames } from "@/games/aoe4/gamification/load";
import { HABITS, type HabitKey } from "@/games/aoe4/gamification/habits";
import { BadgeEmblem } from "./badge-emblem";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const SHOWN: Record<HabitKey, (v: number) => string> = {
  production: (v) => String(v),
  pace: (v) => String(v),
  safe: (v) => String(v),
  pressure: (v) => String(v),
  start: (v) => clock(v),
};

/**
 * Game habits as badges with tiers and a progress curve each (Martin, 07/12/2026): how your production, your
 * villagers lost, your pressure and your Feudal time evolve over your last analysed games.
 */
export async function HabitCards({ profileIds }: { profileIds: number[] }) {
  const [t, { games }] = await Promise.all([getTranslations("Aoe4Habits"), loadHabitGames(profileIds)]);
  if (games.length === 0) return <p className="text-sm text-muted-foreground">{t("habitsEmpty")}</p>;
  const readings = readHabits(HABITS, games);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("habitsLead")}</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {HABITS.map((def, i) => {
          const r: HabitReading<HabitKey> = readings[i];
          const series = habitSeries(games, def);
          const name = t(`habit.${def.key}.name`);
          const show = SHOWN[def.key];
          return (
            <li key={def.key} className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex items-start gap-3">
                <BadgeEmblem glyph={def.key} tier={r.tier} size={52} title={r.tier ? `${name}, ${t(`tier.${r.tier}`)}` : name} />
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
                <div className="space-y-1.5">
                  <p className="text-sm font-medium tabular-nums">{t(`habit.${def.key}.value`, { value: show(r.average) })}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.improving && r.before !== null ? t("improving", { before: show(r.before), value: show(r.average) }) : r.before !== null ? t("steady") : t("measured", { n: r.games })}
                    {" · "}
                    {r.next ? t("next", { tier: t(`tier.${r.next.tier}`), value: show(r.next.target) }) : t("top")}
                  </p>
                  <Sparkline points={series} lowerIsBetter={def.lowerIsBetter} target={r.next?.target} label={t("curve", { count: series.length })} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">{t("curveLegend")} {t("habitsHelp")}</p>
    </div>
  );
}
