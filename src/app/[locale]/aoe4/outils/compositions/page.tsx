import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { LocalCombobox } from "@/components/common/local-combobox";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { getCivStats } from "@/games/aoe4/aoe4world/client";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import {
  bestTeams,
  TEAM_CIVS,
  TEAM_MODES,
  teamModel,
  teamPlan,
  teamSize,
  type Line,
  type TeamMode,
  type TeamModel,
  type TeamSample,
} from "@/games/aoe4/tools/teams";
import sampleData from "@/games/aoe4/tools/data/team-sample.json";
import { intlLocale, num, pct, shortDate, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

const sample = sampleData as unknown as TeamSample;
const PATH = "/aoe4/outils/compositions";
const SLOTS = [1, 2, 3, 4];
type Search = Record<string, string | undefined>;
type T = Awaited<ReturnType<typeof getTranslations<"Aoe4Teams">>>;

export async function generateMetadata() {
  const t = await getTranslations("Aoe4Teams");
  return { title: `${t("title")} Age of Empires IV` };
}

const modeOf = (v?: string): TeamMode => (TEAM_MODES.includes(v as TeamMode) ? (v as TeamMode) : "rm_2v2");
const civsOf = (sp: Search, prefix: "n" | "e", size: number) =>
  SLOTS.slice(0, size)
    .map((i) => sp[`${prefix}${i}`])
    .filter((c): c is string => !!c && TEAM_CIVS.includes(c));

/** URL params for a team and an enemy team. */
const teamParams = (mode: TeamMode, ours: string[], theirs: string[]) => ({
  mode,
  ...Object.fromEntries(ours.map((c, i) => [`n${i + 1}`, c])),
  ...Object.fromEntries(theirs.map((c, i) => [`e${i + 1}`, c])),
});

/** aoe4world win rates of the mode, in %; empty when aoe4world does not answer (the sample takes over). */
async function winRates(mode: TeamMode): Promise<Record<string, number>> {
  try {
    const stats = await getCivStats(mode);
    return Object.fromEntries(stats.data.map((d) => [d.civilization, d.win_rate]));
  } catch {
    return {};
  }
}

function Flag({ civ, className }: { civ: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(civ)} alt="" width={36} height={24} className={cn("h-6 w-9 shrink-0 rounded object-cover", className)} />;
}

const listOf = (civs: string[], lang: Lang) => new Intl.ListFormat(intlLocale(lang), { type: "conjunction" }).format(civs.map((c) => civLabel(c, lang)));

/** A plan line: civ lists are written out, with their count for the verb. */
function lineText(t: T, line: Line, lang: Lang) {
  const values: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(line.values ?? {})) {
    if (Array.isArray(v)) {
      values[k] = listOf(v, lang);
      values.n = v.length;
    } else values[k] = v;
  }
  return t(`lines.${line.key}` as Parameters<T>[0], values as never);
}

function TeamForm({ t, mode, ours, theirs, lang }: { t: T; mode: TeamMode; ours: string[]; theirs: string[]; lang: Lang }) {
  const size = teamSize(mode);
  const options = [{ value: "", label: t("any") }, ...TEAM_CIVS.map((c) => ({ value: c, label: civLabel(c, lang), icon: flagSrc(c) }))].sort((a, b) =>
    a.value === "" ? -1 : b.value === "" ? 1 : a.label.localeCompare(b.label, intlLocale(lang)),
  );
  const side = (prefix: "n" | "e", civs: string[], title: string, accent: string) => (
    <fieldset className={cn("space-y-2 rounded-xl border border-border border-t-4 bg-card/60 p-4", accent)}>
      <legend className="sr-only">{title}</legend>
      <p className="text-sm font-semibold">{title}</p>
      {SLOTS.slice(0, size).map((i) => (
        <LocalCombobox
          key={`${mode}-${prefix}${i}-${civs[i - 1] ?? ""}`}
          name={`${prefix}${i}`}
          defaultValue={civs[i - 1] ?? ""}
          label={`${title} ${i}`}
          placeholder={t("any")}
          options={options}
          inputClassName="h-10 w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        />
      ))}
    </fieldset>
  );
  return (
    <form action={PATH} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      <div className="grid gap-4 md:grid-cols-2">
        {side("n", ours, t("ours"), "border-t-brand")}
        {side("e", theirs, t("theirs"), "border-t-info")}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">{t("submit")}</button>
        {(ours.length > 0 || theirs.length > 0) && (
          <Link href={withParams(PATH, {}, { mode })} className="text-sm text-muted-foreground hover:text-foreground">
            {t("reset")}
          </Link>
        )}
      </div>
    </form>
  );
}

function BestList({ t, model, mode, ours, theirs, lang }: { t: T; model: TeamModel; mode: TeamMode; ours: string[]; theirs: string[]; lang: Lang }) {
  const teams = bestTeams(model, teamSize(mode), { fixed: ours, theirs, limit: 10 });
  const title = ours.length ? t("bestWith", { civs: listOf(ours, lang) }) : theirs.length ? t("bestVs") : t("best");
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <ol className="divide-y divide-border rounded-xl border border-border bg-card/60">
        {teams.map((team, i) => (
          <li key={team.civs.join("+")}>
            <Link
              href={withParams(PATH, {}, teamParams(mode, team.civs, theirs))}
              className={cn("group flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-info/8", i === 0 && "bg-brand/6")}
            >
              <span className="w-6 font-mono text-sm text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1.5">
                {team.civs.map((c, k) => (
                  <span key={`${c}-${k}`} className="flex items-center gap-2 text-sm font-medium">
                    <Flag civ={c} />
                    {civLabel(c, lang)}
                  </span>
                ))}
              </span>
              <span className="flex items-center gap-4">
                <span className="hidden text-xs text-muted-foreground sm:inline">{t("pairGames", { n: team.games })}</span>
                <span className={cn("font-mono text-lg font-semibold tabular-nums", team.chance >= 0.5 ? "text-teal" : "text-danger")}>{pct(team.chance * 100, lang)}</span>
                <ArrowRight className="size-4 text-muted-foreground group-hover:text-info-text" aria-label={t("openPlan")} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

const ROLE_TONE = { rush: "bg-danger/15 text-danger", pressure: "bg-brand/15 text-brand-text", fastCastle: "bg-mustard/15 text-mustard", boom: "bg-teal/15 text-teal" };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function PlanView({ t, model, ours, theirs, lang }: { t: T; model: TeamModel; ours: string[]; theirs: string[]; lang: Lang }) {
  const plan = teamPlan(model, ours, theirs);
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card/60 p-5 shadow-stack">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight">{t("plan")}</h2>
          {theirs.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {t("vs")}
              {theirs.map((c, i) => (
                <Flag key={`${c}-${i}`} civ={c} className="h-5 w-7" />
              ))}
            </p>
          )}
        </div>
        <p className="text-right">
          <span className={cn("score block font-mono text-4xl font-bold tabular-nums", plan.chance >= 0.5 ? "text-teal" : "text-danger")}>{pct(plan.chance * 100, lang)}</span>
          <span className="text-xs text-muted-foreground">{t("chanceLabel")}</span>
        </p>
      </div>

      <ul className={cn("grid gap-4 sm:grid-cols-2", ours.length >= 3 && "lg:grid-cols-3", ours.length === 4 && "xl:grid-cols-4")}>
        {plan.players.map((p, i) => (
          <li key={`${p.civ}-${i}`} className="space-y-3 rounded-xl border border-border bg-card/60 p-4">
            <div className="flex items-center gap-3">
              <Flag civ={p.civ} className="h-8 w-12" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{civLabel(p.civ, lang)}</p>
                <p className="flex flex-wrap gap-1.5 pt-1 text-xs">
                  <span className={cn("rounded-md px-2 py-0.5 font-medium", ROLE_TONE[p.role])}>{t("role", { role: p.role })}</span>
                  {p.position && <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">{t("position", { position: p.position })}</span>}
                </p>
              </div>
            </div>
            <dl className="space-y-1 text-sm">
              {p.timings.map((tm) => (
                <div key={tm.key} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("timing", { key: tm.key })}</dt>
                  <dd className="font-mono tabular-nums">
                    {clock(tm.from)}–{clock(tm.to)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="flex flex-wrap gap-1.5">
              {p.army.map((a) => (
                <span key={a} className="rounded-md border border-border px-2 py-0.5 text-xs first-letter:uppercase">
                  {t("army", { army: a })}
                </span>
              ))}
            </p>
          </li>
        ))}
      </ul>

      <div className={cn("grid gap-4", plan.enemy.length > 0 && "md:grid-cols-2")}>
        <Notes title={t("teamNotes")} lines={plan.team.map((l) => lineText(t, l, lang))} tone="border-l-brand" />
        {plan.enemy.length > 0 && <Notes title={t("enemyNotes")} lines={plan.enemy.map((l) => lineText(t, l, lang))} tone="border-l-info" />}
      </div>
    </section>
  );
}

function Notes({ title, lines, tone }: { title: string; lines: string[]; tone: string }) {
  return (
    <div className={cn("space-y-2 rounded-xl border border-l-4 border-border bg-card/60 p-4", tone)}>
      <h3 className="font-semibold">{title}</h3>
      <ul className="space-y-1.5 text-sm">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

async function Teams({ searchParams }: { searchParams: Promise<Search> }) {
  const lang: Lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Teams");
  const sp = await searchParams;
  const mode = modeOf(sp.mode);
  const size = teamSize(mode);
  const ours = civsOf(sp, "n", size);
  const theirs = civsOf(sp, "e", size);
  const model = teamModel(sample.modes[mode], await winRates(mode));
  const games = TEAM_MODES.reduce((s, m) => s + sample.modes[m].games, 0);

  return (
    <div className="space-y-8">
      <FilterLinks
        label={t("mode")}
        current={mode}
        items={TEAM_MODES.map((m) => ({ value: m, label: modeLabel(m, lang), href: withParams(PATH, {}, teamParams(m, ours.slice(0, teamSize(m)), theirs.slice(0, teamSize(m)))) }))}
      />
      <TeamForm t={t} mode={mode} ours={ours} theirs={theirs} lang={lang} />
      {ours.length === size ? (
        <PlanView t={t} model={model} ours={ours} theirs={theirs} lang={lang} />
      ) : (
        <BestList t={t} model={model} mode={mode} ours={ours} theirs={theirs} lang={lang} />
      )}
      <p className="text-xs text-muted-foreground">
        {t("source", { games: num(games, lang), players: sample.players, from: shortDate(sample.since, lang), to: shortDate(sample.generatedAt, lang) })}
      </p>
    </div>
  );
}

export default async function TeamsPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/compositions">) {
  const t = await getTranslations("Aoe4Teams");
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
        <Teams searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
