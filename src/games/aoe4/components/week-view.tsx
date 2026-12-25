import { getLocale, getTranslations } from "next-intl/server";
import { io } from "next/cache";
import { ArrowRight, BarChart3, Check, ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/common/copy-button";
import { currentUser } from "@/core/account/current";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { mergeGames, type AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { assess, goalCatalog, weekStart, weeklyGoals, type FactsById, type Goal } from "@/games/aoe4/coach/coach";
import { gameReads } from "@/games/aoe4/gamification/game-reads";
import { getGoalPicks, listGoals } from "@/games/aoe4/gamification/personal-goals";
import { recapText } from "@/games/aoe4/gamification/week-recap";
import { LOWER_IS_BETTER, weekBounds, weekReview, type WeekPoint } from "@/games/aoe4/gamification/week-review";
import { themeForWeakPoint, type Theme } from "@/games/aoe4/tips/tags";
import { focusOnGoal } from "@/app/[locale]/aoe4/progression/actions";
import { CivSlugFlag } from "./civ-flag";
import { followedBuild } from "./personal-goals";
import { RatingBadge } from "./rating-badge";

export type WeekSearch = { civ?: string; sem?: string };

const PATH = "/aoe4/progression/semaine";
const SITE = "https://onediff.app";
/** How many weeks back the arrows go: the 50 newest games of each account rarely reach further. */
const WEEKS_BACK = 4;
const BASELINE = 10;
const PATH_STEP_OF_THEME: Partial<Record<Theme, number>> = { economy: 1, build: 2, defense: 3, army: 5, map: 6 };

const href = (civ: string | undefined, back: number) => {
  const q = new URLSearchParams();
  if (civ) q.set("civ", civ);
  if (back) q.set("sem", String(back));
  const s = q.toString();
  return s ? `${PATH}?${s}` : PATH;
};

/**
 * « Ma semaine » (Martin, 25/12; maquette UI/UX): the week of the plan on one page, in four parts. All the plan's
 * civilizations together, or one of them. It replaces the « Cette semaine » view of « Mon bilan »: one review, not two.
 */
export async function WeekView({ searchParams }: { searchParams: Promise<WeekSearch> }) {
  const [lang, t, sp, mine, me] = await Promise.all([getLocale() as Promise<Lang>, getTranslations("Aoe4Week"), searchParams, myProfiles(), currentUser()]);
  if (mine.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <h1>{t("title")}</h1>
        <p className="text-muted-foreground">{t("signin")}</p>
        <Link href="/compte" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-bold text-on-brand btn-press">
          {t("signinLink")}
        </Link>
      </div>
    );
  }
  const [lists, plan, picks] = await Promise.all([
    Promise.all(mine.map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: 50 }).catch(() => ({ games: [] }))).games }))),
    me ? listGoals(me.db, me.user.id).catch(() => []) : [],
    me ? getGoalPicks(me.db, me.user.id).catch(() => []) : [],
  ]);
  // Work civilizations first, as in the plan.
  const planCivs = [...new Set([...plan].sort((a, b) => Number(a.role === "backup") - Number(b.role === "backup")).map((g) => g.civ))];
  const civ = sp.civ && planCivs.includes(sp.civ) ? sp.civ : undefined;
  const back = Math.min(WEEKS_BACK, Math.max(0, Math.trunc(Number(sp.sem)) || 0));

  // The week depends on the current time: read it at request time, not while prerendering.
  await io();
  const { from, to } = weekBounds(weekStart(new Date()), back);
  const all = mergeGames(lists);
  // « Toutes mes civs » is the plan's civilizations when the plan has some, every game otherwise.
  const inScope = (g: AccountGame) => (civ ? g.me?.civilization === civ : planCivs.length === 0 || planCivs.includes(g.me?.civilization ?? ""));
  const scoped = all.filter(inScope);
  const at = (g: AccountGame) => new Date(g.game.started_at).getTime();
  const week = scoped.filter((g) => at(g) >= from.getTime() && at(g) < to.getTime());
  const before = scoped.filter((g) => at(g) < from.getTime());
  const baseline = before.slice(0, BASELINE);
  const wanted = civ ? [...week, ...baseline] : [...all.filter((g) => at(g) >= from.getTime() && at(g) < to.getTime()), ...all.slice(0, 15), ...all.filter((g) => at(g) < from.getTime()).slice(0, BASELINE), ...baseline];
  const { reads } = await gameReads([...new Map(wanted.map((g) => [g.game.game_id, g])).values()].slice(0, 40));
  const facts: FactsById = new Map([...reads].map(([id, r]) => [id, r.facts]));

  setAnalysisLang(lang);
  // Targets come from the games before the week, as in « Mes objectifs »; the axes from the week itself once it is long enough.
  const base = assess(baseline.length ? baseline : week, facts);
  // The goals of the week are the player's three goals over every game, as « Mes objectifs » counts them; with one
  // civilization picked they are read on its games alone.
  // With every civilization, the current week uses exactly what the plan uses (the 10 newest games set the targets).
  const inWeek = (g: AccountGame) => at(g) >= from.getTime() && at(g) < to.getTime();
  const everyWeek = civ ? week : all.filter(inWeek);
  const everyBase = civ ? baseline : back === 0 ? all.slice(0, BASELINE) : all.filter((g) => at(g) < from.getTime()).slice(0, BASELINE);
  const recent = civ ? [...week, ...baseline].slice(0, 15) : back === 0 ? all.slice(0, 15) : [...everyWeek, ...everyBase].slice(0, 15);
  const goals = weeklyGoals(civ ? base : assess(everyBase.length ? everyBase : everyWeek, facts), everyWeek, facts, recent, picks).filter((g): g is Goal => g !== null);
  const r = weekReview(week, baseline, facts, goals, (week.length >= 3 ? assess(week, facts) : base).axes);

  const name = (c: string) => civLabel(c, lang);
  const day = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });
  const last = new Date(to.getTime() - 12 * 3600 * 1000);
  const letters = t("days").split(",");
  const dayNames = t("dayNames").split(",");
  const num = (v: number) => new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: Math.abs(v) >= 100 ? 0 : 1 }).format(v);
  const diff = r.recap.rating !== null && r.recap.before !== null ? r.recap.rating - r.recap.before : null;
  const played = r.recap.wins + r.recap.losses;
  const older = back < WEEKS_BACK && before.length > 0;
  const focusCiv = civ ?? planCivs.find((c) => r.civs.some((x) => x.civ === c)) ?? planCivs[0];
  const build = me && focusCiv ? await followedBuild(me, focusCiv) : null;
  const theme = r.next ? themeForWeakPoint(r.next.key) : null;
  const step = theme ? (PATH_STEP_OF_THEME[theme] ?? null) : null;
  const focusGoal = me && back === 0 && r.next ? (goalCatalog(base, facts, [...week, ...baseline].slice(0, 15)).find((c) => c.key === r.next!.key) ?? null) : null;
  // Known from the goals themselves, so the link does not depend on how many summaries were read in time.
  const hasGoal = r.next ? picks.includes(r.next.key as never) || goals.some((g) => g.key === r.next!.key) : false;
  const text = recapText(r.recap, lang, name, `${SITE}${lang === "en" ? "/en" : ""}${PATH}`);

  const pointLead = (p: WeekPoint, good: boolean) =>
    p.kind === "axis"
      ? `${good ? t("axisAbove") : t("axisBelow")}${p.lower ? ` ${t("lowerBetter")}` : ""}`
      : `${p.done ? `${t("goalDone")} ` : ""}${t("goalHits", { n: p.hits.filter(Boolean).length, of: p.hits.length })}`;
  const axisName = (key: string, label: string) => (key === "bank" ? t("axisBank") : label);
  const arrow = "grid size-11 place-items-center rounded-lg border border-border text-muted-foreground";
  const chip = (on: boolean) => cn("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm", on ? "border-info bg-info/15 font-semibold text-info-text" : "border-border text-muted-foreground hover:text-foreground");
  const jump = "inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm font-semibold text-muted-foreground hover:text-foreground";

  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <nav aria-label={t("crumb")} className="text-sm text-muted-foreground">
        <Link href="/aoe4/progression#mon-plan" className="inline-flex min-h-11 items-center gap-1 hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
      </nav>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>{t("title")}</h1>
        <div className="flex items-center gap-2">
          {older ? (
            <Link href={href(civ, back + 1)} aria-label={t("prev")} className={cn(arrow, "hover:border-info hover:text-foreground")}>
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
          ) : (
            <span className={cn(arrow, "opacity-40")} aria-hidden>
              <ChevronLeft className="size-4" />
            </span>
          )}
          <p className="text-sm font-semibold tabular-nums">{t("range", { from: day.format(from).replace(/\s.*$/, ""), to: day.format(last) })}</p>
          {back > 0 ? (
            <Link href={href(civ, back - 1)} aria-label={t("next")} className={cn(arrow, "hover:border-info hover:text-foreground")}>
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : (
            <span className={cn(arrow, "opacity-40")} aria-hidden>
              <ChevronRight className="size-4" />
            </span>
          )}
        </div>
      </header>

      {planCivs.length > 0 && (
        <nav aria-label={t("civsLabel")} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <Link href={href(undefined, back)} aria-current={civ ? undefined : "page"} className={chip(!civ)}>
            {t("allCivs")}
          </Link>
          {planCivs.map((c) => (
            <Link key={c} href={href(c, back)} aria-current={civ === c ? "page" : undefined} className={chip(civ === c)}>
              <CivSlugFlag civ={c} lang={lang} className="h-4" />
              {name(c)}
            </Link>
          ))}
        </nav>
      )}

      <nav aria-label={t("jump")} className="sticky top-16 z-10 flex gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1 [scrollbar-width:none]">
        {(
          [
            ["chiffres", t("tabFigures")],
            ["marche", t("tabWorked")],
            ["revoir", t("tabReview")],
            ["travailler", t("tabNext")],
          ] as const
        ).map(([id, label]) => (
          <a key={id} href={`#${id}`} className={jump}>
            {label}
          </a>
        ))}
      </nav>

      <section className="featured-gold mr-2 mb-2 space-y-4 p-4 sm:p-5">
        <div>
          <p className="font-heading text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
            {r.recap.wins} <span className="text-success">{t("w")}</span> {r.recap.losses} {t("l")}
          </p>
          <p className="mt-1 text-muted-foreground">{civ ? t("gamesCiv", { n: played, civ: name(civ) }) : planCivs.length ? t("gamesPlan", { n: played }) : t("gamesWeek", { n: played })}</p>
        </div>
        {/* One block per game, day by day: wins above, losses below. */}
        <ol className="grid grid-cols-7 items-end gap-2" aria-label={t("tabFigures")}>
          {r.days.map((d, i) => (
            <li key={i} className="flex flex-col items-stretch gap-1" title={t("dayTally", { day: dayNames[i], wins: d.wins, losses: d.losses })}>
              <span className="flex min-h-16 flex-col justify-end gap-1" aria-hidden>
                {d.wins + d.losses === 0 && <span className="h-1 rounded-full bg-muted" />}
                {Array.from({ length: Math.min(d.wins, 6) }, (_, k) => (
                  <span key={`w${k}`} className="h-2.5 rounded-sm bg-success" />
                ))}
                {Array.from({ length: Math.min(d.losses, 6) }, (_, k) => (
                  <span key={`l${k}`} className="h-2.5 rounded-sm bg-danger/70" />
                ))}
              </span>
              <span className="text-center text-xs text-muted-foreground" aria-hidden>
                {letters[i]}
              </span>
              <span className="sr-only">{t("dayTally", { day: dayNames[i], wins: d.wins, losses: d.losses })}</span>
            </li>
          ))}
        </ol>
        <dl className="grid grid-cols-2 gap-2">
          {r.recap.ratingGain !== null && (
            <Tile label={t("elo")}>
              <span className={r.recap.ratingGain > 0 ? "text-success" : undefined}>
                {r.recap.ratingGain > 0 ? "+" : r.recap.ratingGain < 0 ? "−" : ""}
                {Math.abs(r.recap.ratingGain)}
              </span>
            </Tile>
          )}
          {r.recap.rating !== null && (
            <Tile label={t("rating")}>
              {r.recap.rating}
              {diff ? (
                <span className={cn("ml-2 text-sm", diff > 0 ? "text-success" : "text-muted-foreground")}>
                  {diff > 0 ? "+" : "−"}
                  {Math.abs(diff)}
                </span>
              ) : null}
            </Tile>
          )}
          {r.recap.mvps > 0 && <Tile label={t("mvp")}>{r.recap.mvps}</Tile>}
          {r.recap.goalsTotal > 0 && back === 0 && !civ && (
            <Tile label={t("goals")}>
              {r.recap.goalsDone}/{r.recap.goalsTotal}
            </Tile>
          )}
        </dl>
      </section>

      <Part id="chiffres" tone="border-t-brand" badge={<BarChart3 className="size-4 text-brand-text" aria-hidden />} title={t("figuresTitle")}>
        {r.civs.length > 0 ? (
          <ul className="divide-y divide-border">
            {r.civs.map((c) => (
              <li key={c.civ} className="flex items-center gap-3 py-3">
                <CivSlugFlag civ={c.civ} lang={lang} className="h-6" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{name(c.civ)}</span>
                  <span className="block text-sm text-muted-foreground tabular-nums">{t("civLine", { n: c.games, wins: c.wins, losses: c.losses })}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{civ ? t("gamesCiv", { n: 0, civ: name(civ) }) : t("gamesWeek", { n: 0 })}</p>
        )}
        {r.best && (
          <div className="flex items-center gap-3 rounded-lg border border-border p-3">
            <RatingBadge score={r.best.rating} className="text-xl" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t("bestTitle")}</span>
              <span className="block truncate text-sm text-muted-foreground">{t("bestLine", { civ: name(r.best.civ), map: r.best.map, day: dayNames[r.best.day] ?? "" })}</span>
            </span>
            <Link href={`/aoe4/joueurs/${r.best.account}/parties/${r.best.gameId}`} className="inline-flex min-h-11 items-center font-semibold text-info-text hover:underline">
              {t("review")}
            </Link>
          </div>
        )}
      </Part>

      <Part id="marche" tone="border-t-success" badge={<Check className="size-4 text-success" aria-hidden />} title={t("workedTitle")}>
        {!r.enough ? (
          <p className="text-sm text-muted-foreground">{civ ? t("shortCiv", { n: r.missing, civ: name(civ) }) : t("short", { n: r.missing })}</p>
        ) : r.worked.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("workedEmpty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {r.worked.map((p) => (
              <Point key={p.key} p={p.kind === "axis" ? { ...p, label: axisName(p.key, p.label) } : p} good lead={pointLead(p, true)} you={t("you")} rank={t("rank")} num={num} />
            ))}
          </ul>
        )}
      </Part>

      <Part id="revoir" tone="border-t-danger/70" badge={<RotateCw className="size-4 text-danger" aria-hidden />} title={t("reviewTitle")}>
        {!r.enough ? (
          <p className="text-sm text-muted-foreground">{civ ? t("shortCiv", { n: r.missing, civ: name(civ) }) : t("short", { n: r.missing })}</p>
        ) : r.toReview.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("reviewEmpty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {r.toReview.map((p) => (
              <Point key={p.key} p={p.kind === "axis" ? { ...p, label: axisName(p.key, p.label) } : p} lead={pointLead(p, false)} you={t("you")} rank={t("rank")} num={num} />
            ))}
          </ul>
        )}
      </Part>

      <section id="travailler" className="scroll-mt-32 space-y-3 rounded-xl border border-info/60 border-t-4 border-t-info bg-info/10 p-4 sm:p-5">
        <h2 className="flex items-center gap-3 text-lg">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-info/20">
            <ArrowRight className="size-4 text-info-text" aria-hidden />
          </span>
          {t("nextTitle")}
        </h2>
        {r.next ? (
          <>
            <p className="font-heading text-xl font-bold">{axisName(r.next.key, r.next.label)}</p>
            <p className="text-sm text-muted-foreground">
              {r.next.ref !== undefined ? t("nextVsRank", { value: num(r.next.value), ref: num(r.next.ref) }) : r.next.display}
              {LOWER_IS_BETTER.includes(r.next.key) && <> {t("lowerBetter")}</>} {t("nextWorth")}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("nextEmpty")}</p>
        )}
        <div className="flex flex-wrap gap-2">
          {focusGoal && !hasGoal ? (
            <form action={focusOnGoal}>
              <input type="hidden" name="key" value={focusGoal.key} />
              <button type="submit" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-bold text-on-brand btn-press">
                {t("makeGoal")}
              </button>
            </form>
          ) : hasGoal ? (
            <Link href="/aoe4/progression#objectifs-semaine" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-success hover:underline">
              <Check className="size-4" aria-hidden />
              {t("alreadyGoal")}
            </Link>
          ) : null}
          <Link href="/aoe4/parcours" className="inline-flex min-h-11 items-center rounded-lg border border-info/60 px-4 text-sm font-semibold text-info-text hover:bg-info/10">
            {step ? t("pathStep", { n: step }) : t("pathLink")}
          </Link>
          {build && focusCiv && (
            <Link href={`/aoe4/builds/${build.id}`} className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:border-info">
              {t("build", { civ: name(focusCiv) })}
            </Link>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {played > 0 ? <CopyButton text={text} label={t("copy")} done={t("copied")} className="min-h-11" /> : <span />}
        <Link href="/aoe4/moi/parties" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:border-info">
          {t("seeGames")}
        </Link>
      </div>
    </article>
  );
}

function Tile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-background/60 px-3 py-2">
      <dd className="font-heading text-2xl font-bold tabular-nums">{children}</dd>
      <dt className="text-sm text-muted-foreground">{label}</dt>
    </div>
  );
}

function Part({ id, tone, badge, title, children }: { id: string; tone: string; badge: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section id={id} data-motion="1" className={cn("scroll-mt-32 space-y-3 rounded-xl border border-border border-t-4 bg-card p-4 sm:p-5", tone)}>
      <h2 className="flex items-center gap-3 text-lg">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">{badge}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A goal with one square per game of the week, or an axis as two bars: the player and the winners of their rank. */
function Point({ p, good = false, lead, you, rank, num }: { p: WeekPoint; good?: boolean; lead: string; you: string; rank: string; num: (v: number) => string }) {
  const tone = good ? "bg-success" : "bg-danger/70";
  if (p.kind === "goal") {
    return (
      <li className="space-y-2 py-3">
        <p className="font-semibold">{p.title}</p>
        <p className="text-sm text-muted-foreground">{lead}</p>
        <p className="flex flex-wrap gap-1.5" aria-hidden>
          {p.hits.map((h, i) => (
            <span key={i} className={cn("size-4 rounded-sm", h ? "bg-success" : good ? "bg-muted" : "bg-danger/70")} />
          ))}
        </p>
      </li>
    );
  }
  // The longer bar is always the better one: on a « less is better » axis the widths are turned around.
  const max = Math.max(p.value, p.ref, 1);
  const min = Math.max(Math.min(p.value, p.ref), 0);
  const width = (v: number) => Math.max(3, Math.round(p.lower ? (100 * min) / Math.max(v, 1) : (100 * v) / max));
  return (
    <li className="space-y-2 py-3">
      <p className="font-semibold">{p.label}</p>
      <p className="text-sm text-muted-foreground">{lead}</p>
      <dl className="grid grid-cols-[5rem_1fr_4rem] items-center gap-x-3 gap-y-1.5 text-sm">
        <dt className="text-muted-foreground">{you}</dt>
        <dd className="h-2.5 overflow-hidden rounded-full bg-muted">
          <span className={cn("block h-full rounded-full", tone)} style={{ width: `${width(p.value)}%` }} />
        </dd>
        <dd className="text-right font-semibold tabular-nums">{num(p.value)}</dd>
        <dt className="text-muted-foreground">{rank}</dt>
        <dd className="h-2.5 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-muted-foreground/60" style={{ width: `${width(p.ref)}%` }} />
        </dd>
        <dd className="text-right font-semibold tabular-nums">{num(p.ref)}</dd>
      </dl>
    </li>
  );
}
