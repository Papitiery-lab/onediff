import { getLocale, getTranslations } from "next-intl/server";
import { io } from "next/cache";
import { ChevronDown, Trash2 } from "lucide-react";
import { currentUser } from "@/core/account/current";
import { Link } from "@/i18n/navigation";
import { listBuilds } from "@/games/aoe4/aoe4guides/client";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { myFavorites } from "@/games/aoe4/builds/favorites";
import { civGuide } from "@/games/aoe4/data/civ-guide";
import { tipsForCiv, tipView } from "@/games/aoe4/tips";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getPlayerGamesSince } from "@/games/aoe4/aoe4world/client";
import { CIV_IDS, civLabel } from "@/games/aoe4/aoe4world/labels";
import { loadHabitGames } from "@/games/aoe4/gamification/load";
import {
  goalProgress,
  PLAN_TARGET,
  GOAL_TARGET_MAX,
  GOALS_MAX,
  listGoals,
  type GoalProgress,
  type PersonalGoal,
} from "@/games/aoe4/gamification/personal-goals";
import { addPersonalGoal, removePersonalGoal } from "@/app/[locale]/aoe4/progression/actions";
import { CivSlugFlag, flagSrc } from "@/games/aoe4/components/civ-flag";
import { LocalCombobox } from "@/components/common/local-combobox";
import type { Lang } from "@/i18n/format";

/** Today in Paris as YYYY-MM-DD, the default start of a new goal. */
const todayParis = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

const fieldClass = "h-10 w-full rounded-lg border bg-background px-3 text-sm";

/** The build a plan's civilization follows: the player's newest favourite of that civilization, else the best rated one. */
export type FollowedBuild = { id: string; title: string; favorite: boolean };

export async function followedBuild(c: NonNullable<Awaited<ReturnType<typeof currentUser>>>, civ: string): Promise<FollowedBuild | null> {
  const code = civCodeFromSlug(civ);
  if (!code) return null;
  const fav = (await myFavorites(c.db, c.user.id, code).catch(() => []))[0];
  if (fav) return { id: fav.id, title: fav.title, favorite: true };
  const best = (await listBuilds(code, "score").catch(() => []))[0];
  return best ? { id: best.id, title: best.title, favorite: false } : null;
}

/**
 * « Mes civs » of the plan (Martin, 24/12): the civilizations the player works on and the backup one. Each is a
 * civilization goal as before (N games from a date, every mode, all own accounts added up), with its role in the plan.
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

  const builds = new Map(await Promise.all(goals.map(async (g) => [g.id, await followedBuild(c, g.civ)] as const)));
  return <PersonalGoalsBody goals={goals} progress={progress} builds={builds} back={back} status={status} />;
}

/** What the block shows, from goals already read (kept apart from the loading, so it can be drawn without a database). */
export async function PersonalGoalsBody({ goals, progress, builds = new Map(), back, status }: { goals: PersonalGoal[]; progress: Map<string, GoalProgress>; builds?: Map<string, FollowedBuild | null>; back: string; status?: string }) {
  const [t, tp, locale] = await Promise.all([getTranslations("Aoe4PersonalGoals"), getTranslations("Aoe4Plan"), getLocale()]);
  const lang = locale as Lang;
  // Today's date is the form's default: read it at request time, not while prerendering.
  await io();
  const num = (v: number) => (lang === "en" ? String(v) : String(v).replace(".", ","));
  const civs = [...CIV_IDS].sort((a, b) => civLabel(a, lang).localeCompare(civLabel(b, lang), lang));
  const firstSentence = (x?: string) => x?.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? x;
  // Work civilizations first, the backup last, each group in the order they were added.
  const defaultRole = goals.filter((g) => g.role === "work").length >= 2 ? "backup" : "work";
  const ordered = [...goals].sort((a, b) => Number(a.role === "backup") - Number(b.role === "backup"));

  return (
    <section id="objectifs-perso" className="scroll-mt-24 space-y-3 rounded-xl border border-border bg-card/60 p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
          {tp("civsTitle")} <span className="text-xs font-normal text-muted-foreground">{tp("civsLead")}</span>
        </h3>
      </div>
      <p className="text-sm text-muted-foreground">{tp("civsWhy")}</p>
      {status === "erreur" && <p className="text-sm text-danger">{t("invalid")}</p>}
      {status === "max" && <p className="text-sm text-danger">{t("tooMany", { max: GOALS_MAX })}</p>}

      {goals.length === 0 && (
        <div className="space-y-3 rounded-lg border border-dashed border-border p-4">
          <p className="font-medium">{tp("emptyTitle")}</p>
          <p className="text-sm text-muted-foreground">{tp("emptyLead")}</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/aoe4/outils/quelle-civ" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-bold text-on-brand btn-press">
              {tp("takeTest")}
            </Link>
            <a href="#ajouter-civ" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:border-info">
              {tp("chooseMyself")}
            </a>
          </div>
        </div>
      )}

      {ordered.length > 0 && (
        <div className="grid gap-2 md:grid-cols-3 md:gap-3">
          {ordered.map((g) => {
            const p = progress.get(g.id);
            const count = p?.count ?? 0;
            const losses = p ? p.games.filter((x) => x.won === false).length : 0;
            const build = builds.get(g.id);
            const guide = civGuide(g.civ, lang);
            // « Pièges » : what the videos call mistakes with this civilization, the ones about it alone first. No tip, no heading.
            const traps = tipsForCiv(g.civ)
              .played.filter((x) => x.themes.includes("mistake"))
              .sort((a, b) => a.civs.length + a.vs.length - (b.civs.length + b.vs.length))
              .slice(0, 3)
              .map((x) => tipView(x, lang, g.civ));
            const body = (
                <>
                  <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
                    <div>
                      <dd className="font-pixel text-base text-foreground tabular-nums">
                        {count}
                        <span className="text-xs text-muted-foreground"> / {g.target}</span>
                      </dd>
                      <dt>{tp("games", { n: count }).replace(/^\d+\s*/, "")}</dt>
                    </div>
                    <div>
                      <dd className="font-pixel text-base text-foreground tabular-nums">{count > 0 ? tp("record", { wins: p!.wins, losses }) : "–"}</dd>
                      <dt>{t("modeLabel", { mode: g.mode })}</dt>
                    </div>
                    {p?.villagersLost !== null && p?.villagersLost !== undefined && (
                      <div>
                        <dd className="font-pixel text-base text-foreground tabular-nums">{num(p.villagersLost)}</dd>
                        <dt>{tp("lost")}</dt>
                      </div>
                    )}
                  </dl>
                  {count === 0 ? (
                    <p className="text-xs text-muted-foreground">{t("noGameYet", { civ: civLabel(g.civ, lang) })}</p>
                  ) : (
                    <div className="h-1.5 w-full overflow-hidden bg-muted" role="progressbar" aria-label={tp("gamesOf", { n: count, of: g.target })} aria-valuenow={count} aria-valuemin={0} aria-valuemax={g.target}>
                      <div className={`h-full ${p?.done ? "bg-success" : "bg-brand"}`} style={{ width: `${Math.round((100 * Math.min(count, g.target)) / g.target)}%` }} />
                    </div>
                  )}
                  {build ? (
                    <div className="space-y-2">
                      <p className="min-w-0 rounded-md bg-muted/40 px-3 py-2 text-sm">
                        <span className="block truncate font-medium">{build.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {build.favorite ? tp("buildFav") : tp("buildBest")} · {tp("buildSource")}
                        </span>
                      </p>
                      <Link href={`/aoe4/builds/${build.id}`} className="flex min-h-11 items-center justify-center rounded-lg bg-brand px-3 text-center text-sm font-bold text-on-brand btn-press">
                        {tp("openBuild")}
                      </Link>
                    </div>
                  ) : (
                    <Link href={`/aoe4/builds${civCodeFromSlug(g.civ) ? `?civ=${civCodeFromSlug(g.civ)}` : ""}`} className="flex min-h-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">
                      {tp("findBuild")}
                    </Link>
                  )}
                  <details className="group/plan text-sm">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-border px-3 font-semibold [&::-webkit-details-marker]:hidden">
                      {tp("gamePlan")}
                      <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-open/plan:rotate-180" />
                    </summary>
                    <div className="space-y-2 pt-2">
                      {guide?.description && (
                        <p>
                          <span className="block text-xs font-semibold text-teal-text">{tp("plan")}</span>
                          {firstSentence(guide.description)}
                        </p>
                      )}
                      {guide?.bonuses?.length ? (
                        <div>
                          <span className="block text-xs font-semibold text-teal-text">{tp("strengths")}</span>
                          <ul className="list-disc space-y-1 pl-4">
                            {guide.bonuses.slice(0, 3).map((b) => (
                              <li key={b}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {traps.length > 0 && (
                        <div>
                          <span className="block text-xs font-semibold text-teal-text">{tp("traps")}</span>
                          <ul className="list-disc space-y-1 pl-4">
                            {traps.map((x) => (
                              <li key={x.id}>
                                {x.title}{" "}
                                <a href={x.link} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-xs font-medium text-info-text hover:underline">
                                  {tp("see")}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <Link href={`/aoe4/encyclopedie/civilisations/${g.civ}`} className="inline-flex min-h-11 items-center font-semibold text-info-text hover:underline">
                        {tp("civSheet")}
                      </Link>
                    </div>
                  </details>
                </>
            );
            return (
              <article key={g.id} data-motion="1" className="min-w-0 rounded-lg border border-border bg-card">
                {/* On a phone the card is one line that opens (maquette UI/UX, 24/12); on a wide screen everything shows. */}
                <details className="group md:hidden">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-3 py-2 [&::-webkit-details-marker]:hidden">
                    <CivSlugFlag civ={g.civ} lang={lang} className="h-6" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{civLabel(g.civ, lang)}</span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {tp("games", { n: count })}
                        {count > 0 && <> · <span className="whitespace-nowrap">{tp("record", { wins: p!.wins, losses })}</span></>}
                      </span>
                    </span>
                    <RoleTag role={g.role} label={g.role === "backup" ? tp("roleBackup") : tp("roleWork")} />
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="space-y-3 border-t border-border p-3">
                    {body}
                  </div>
                </details>
                <div className="hidden space-y-3 p-3 md:block">
                  <div className="flex items-center gap-3">
                    <CivSlugFlag civ={g.civ} lang={lang} className="h-7" />
                    <span className="min-w-0 flex-1 truncate font-medium">{civLabel(g.civ, lang)}</span>
                    <RoleTag role={g.role} label={g.role === "backup" ? tp("roleBackup") : tp("roleWork")} />
                  </div>
                  {body}
                </div>
              </article>
            );

          })}
        </div>
      )}

      {goals.length < GOALS_MAX && (
        <details id="ajouter-civ" className="group/add scroll-mt-24">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-info-text hover:underline [&::-webkit-details-marker]:hidden">
            {goals.length === 0 ? tp("addCiv") : tp("modify")}
            <ChevronDown aria-hidden className="size-4 transition-transform group-open/add:rotate-180" />
          </summary>
          {ordered.length > 0 && (
            <ul className="flex flex-wrap gap-2 pb-3">
              {ordered.map((g) => (
                <li key={g.id}>
                  <form action={removePersonalGoal}>
                    <input type="hidden" name="id" value={g.id} />
                    <input type="hidden" name="retour" value={back} />
                    <button type="submit" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-info">
                      <Trash2 className="size-4 text-muted-foreground" aria-hidden />
                      {tp("removeCivNamed", { civ: civLabel(g.civ, lang) })}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={addPersonalGoal} className="space-y-4 rounded-xl border bg-card p-4">
            <input type="hidden" name="retour" value={back} />
            <div>
              <p className="font-semibold">{tp("addTitle")}</p>
              <p className="text-sm text-muted-foreground">{tp("addWhy")}</p>
            </div>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("civ")}</span>
              <LocalCombobox name="civ" flags label={t("civ")} placeholder={t("pickCiv")} inputClassName={fieldClass} options={civs.map((id) => ({ value: id, label: civLabel(id, lang), icon: flagSrc(id) }))} />
            </label>
            {/* The two roles as cards that say what each means (Martin, 25/12: « Travail / Secours » alone was not understood). */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{tp("roleQuestion")}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(["work", "backup"] as const).map((r) => (
                  <label key={r} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border p-3 has-[:checked]:border-brand has-[:checked]:bg-brand/10">
                    <input type="radio" name="role" value={r} defaultChecked={r === defaultRole} className="mt-1 size-4 accent-[var(--brand)]" />
                    <span className="min-w-0 text-sm">
                      <span className="block font-semibold">{r === "work" ? tp("roleWorkLong") : tp("roleBackupLong")}</span>
                      <span className="block text-muted-foreground">{r === "work" ? tp("roleWorkHelp") : tp("roleBackupHelp")}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <details className="text-sm">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-info-text">{tp("settings")}</summary>
              <p className="pb-3 text-muted-foreground">{tp("settingsHelp", { n: PLAN_TARGET })}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="font-medium">{tp("settingsMode")}</span>
                  <select name="mode" defaultValue="all" className={fieldClass}>
                    <option value="all">{t("modeAll")}</option>
                    <option value="solo">{t("modeSolo")}</option>
                    <option value="team">{t("modeTeam")}</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium">{tp("settingsTarget")}</span>
                  <input type="number" name="cible" min={1} max={GOAL_TARGET_MAX} defaultValue={PLAN_TARGET} required inputMode="numeric" className={fieldClass} />
                </label>
                <label className="space-y-1">
                  <span className="font-medium">{tp("settingsFrom")}</span>
                  <input type="date" name="depuis" defaultValue={todayParis()} required className={fieldClass} />
                </label>
              </div>
            </details>
            <button type="submit" className="min-h-11 w-full rounded-lg bg-brand px-4 text-sm font-bold text-on-brand btn-press sm:w-auto">
              {tp("addSubmit")}
            </button>
          </form>
        </details>
      )}
    </section>
  );
}

function RoleTag({ role, label }: { role: PersonalGoal["role"]; label: string }) {
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${role === "backup" ? "bg-muted text-muted-foreground" : "bg-brand/20 text-brand-text"}`}>{label}</span>;
}
