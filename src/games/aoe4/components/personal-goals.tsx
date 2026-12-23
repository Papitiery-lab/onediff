import { FoldSection } from "@/components/common/fold-section";
import { getLocale, getTranslations } from "next-intl/server";
import { io } from "next/cache";
import { Target, Trash2 } from "lucide-react";
import { currentUser } from "@/core/account/current";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getPlayerGamesSince } from "@/games/aoe4/aoe4world/client";
import { CIV_IDS, civLabel } from "@/games/aoe4/aoe4world/labels";
import { loadHabitGames } from "@/games/aoe4/gamification/load";
import {
  goalProgress,
  GOAL_TARGET_DEFAULT,
  GOAL_TARGET_MAX,
  GOALS_MAX,
  listGoals,
  type GoalProgress,
  type PersonalGoal,
} from "@/games/aoe4/gamification/personal-goals";
import { addPersonalGoal, removePersonalGoal } from "@/app/[locale]/aoe4/progression/actions";
import { CivSlugFlag, flagSrc } from "@/games/aoe4/components/civ-flag";
import { LocalCombobox } from "@/components/common/local-combobox";
import { Sparkline } from "@/components/common/sparkline";
import { Card, CardContent } from "@/components/ui/card";
import type { Lang } from "@/i18n/format";

/** Today in Paris as YYYY-MM-DD, the default start of a new goal. */
const todayParis = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

const fieldClass = "h-10 w-full rounded-lg border bg-background px-3 text-sm";

/**
 * Goals the player sets: N games of one civilization from a date, every mode, all own accounts added up.
 * Shown on the player's own progress page only, when signed in.
 */
export async function PersonalGoals({ profileIds, path, status }: { profileIds: number[]; path: string; status?: string }) {
  const c = await currentUser();
  if (!c) return null;
  const [locale, goals] = await Promise.all([getLocale(), listGoals(c.db, c.user.id).catch(() => [] as PersonalGoal[])]);
  const back = locale === "en" ? `/en${path}` : path;

  let progress = new Map<string, GoalProgress>();
  if (goals.length > 0) {
    const since = goals.map((g) => g.since).sort()[0];
    const [lists, habits] = await Promise.all([
      Promise.all(profileIds.map(async (id) => ({ account: id, games: await getPlayerGamesSince(id, since).catch(() => []) }))),
      loadHabitGames(profileIds).catch(() => ({ games: [] })),
    ]);
    const games = mergeGames(lists);
    const lost = new Map(habits.games.map((h) => [h.gameId, h.lost]));
    progress = new Map(goals.map((g) => [g.id, goalProgress(g, games, lost)]));
  }

  return <PersonalGoalsBody goals={goals} progress={progress} back={back} status={status} />;
}

/** What the section shows, from goals already read (kept apart from the loading, so it can be drawn without a database). */
export async function PersonalGoalsBody({ goals, progress, back, status }: { goals: PersonalGoal[]; progress: Map<string, GoalProgress>; back: string; status?: string }) {
  const [t, locale] = await Promise.all([getTranslations("Aoe4PersonalGoals"), getLocale()]);
  const lang = locale as Lang;
  // Today's date is the form's default: read it at request time, not while prerendering.
  await io();
  const day = (iso: string) => new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });
  const num = (v: number) => (lang === "en" ? String(v) : String(v).replace(".", ","));
  const civs = [...CIV_IDS].sort((a, b) => civLabel(a, lang).localeCompare(civLabel(b, lang), lang));

  return (
    <FoldSection id="objectifs-perso" title={<span className="inline-flex items-center gap-2"><Target className="size-5 text-brand-text" /> {t("title")}</span>}>
      <p className="text-sm text-muted-foreground">{t("lead")}</p>
      {status === "erreur" && <p className="text-sm text-danger">{t("invalid")}</p>}
      {status === "max" && <p className="text-sm text-danger">{t("tooMany", { max: GOALS_MAX })}</p>}

      {goals.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {goals.map((g) => {
            const p = progress.get(g.id);
            const count = p?.count ?? 0;
            const losses = p ? p.games.filter((x) => x.won === false).length : 0;
            const series = p?.lostSeries ?? [];
            let sum = 0;
            const points = series.map((v, i) => {
              sum += v;
              return { value: v, average: sum / (i + 1), won: null };
            });
            return (
              <Card key={g.id} size="sm" className={p?.done ? "border-success/60" : ""}>
                <CardContent className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="flex min-w-0 items-center gap-2 font-medium">
                      <CivSlugFlag civ={g.civ} lang={lang} />
                      <span>{t("goalName", { target: g.target, civ: civLabel(g.civ, lang) })}</span>
                    </p>
                    <form action={removePersonalGoal}>
                      <input type="hidden" name="id" value={g.id} />
                      <input type="hidden" name="retour" value={back} />
                      <button type="submit" className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t("remove")} title={t("remove")}>
                        <Trash2 className="size-4" />
                      </button>
                    </form>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <span className="text-muted-foreground">
                      {t("since", { date: day(g.since) })}
                      {g.mode !== "all" && <> · {g.mode === "solo" ? t("modeSolo") : t("modeTeam")}</>}
                    </span>
                    <span className={`tabular-nums ${p?.done ? "font-medium text-success" : ""}`}>
                      {p?.done ? t("done") : t("progress", { n: count, of: g.target })}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden bg-muted" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={g.target}>
                    <div className={`h-full ${p?.done ? "bg-success" : "bg-brand"}`} style={{ width: `${Math.round((100 * Math.min(count, g.target)) / g.target)}%` }} />
                  </div>
                  {count > 0 && (
                    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span>{t("record", { wins: p!.wins, losses })}</span>
                      {p?.villagersLost !== null && p?.villagersLost !== undefined && (
                        <span>
                          {t("villagersLost")} <span className="font-medium text-foreground tabular-nums">{num(p.villagersLost)}</span>
                        </span>
                      )}
                    </p>
                  )}
                  {points.length >= 3 && (
                    <Sparkline points={points} lowerIsBetter label={t("lostCurve", { n: points.length })} format={(v) => num(Math.round(v * 10) / 10)} height={72} />
                  )}
                  {count === 0 && <p className="text-sm text-muted-foreground">{t("noGameYet", { civ: civLabel(g.civ, lang) })}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {goals.length < GOALS_MAX && (
        <form action={addPersonalGoal} className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end">
          <input type="hidden" name="retour" value={back} />
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("civ")}</span>
            <LocalCombobox name="civ" flags label={t("civ")} placeholder={t("pickCiv")} inputClassName={fieldClass} options={civs.map((id) => ({ value: id, label: civLabel(id, lang), icon: flagSrc(id) }))} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("mode")}</span>
            <select name="mode" defaultValue="all" className={fieldClass}>
              <option value="all">{t("modeAll")}</option>
              <option value="solo">{t("modeSolo")}</option>
              <option value="team">{t("modeTeam")}</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("target")}</span>
            <input type="number" name="cible" min={1} max={GOAL_TARGET_MAX} defaultValue={GOAL_TARGET_DEFAULT} required inputMode="numeric" className={fieldClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("from")}</span>
            <input type="date" name="depuis" defaultValue={todayParis()} required className={fieldClass} />
          </label>
          <button type="submit" className="h-10 rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
            {t("add")}
          </button>
        </form>
      )}
    </FoldSection>
  );
}
