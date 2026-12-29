import { LocalCombobox } from "@/components/common/local-combobox";
import { PageBand } from "@/components/common/page-band";
import { autoSeo } from "@/core/site/seo";
import { mapName } from "@/games/aoe4/maps/maps";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { bestTeams, TEAM_CIVS, TEAM_MODES, teamSize, type TeamMode, type TeamModel } from "@/games/aoe4/tools/teams";
import { civsFrom, modeOf, modelFor, planHref, planView, rankOf, sample, PLAN_MAPS, PLAN_PATH } from "@/games/aoe4/tools/plan-view";
import { type PlusLevel as Rank } from "@/games/aoe4/aoe4world/stats";
import { LevelFilter } from "@/games/aoe4/components/level-filter";
import { mapSheet } from "@/games/aoe4/maps/maps";
import { TeamPlanCard } from "@/games/aoe4/components/team-plan-card";
import { intlLocale, num, pct, shortDate, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

const PATH = PLAN_PATH;
const SLOTS = [1, 2, 3, 4];
type Search = Record<string, string | undefined>;
type T = Awaited<ReturnType<typeof getTranslations<"Aoe4Teams">>>;

export async function generateMetadata() {
  const t = await getTranslations("Aoe4Teams");
  return autoSeo("/aoe4/outils/compositions", `${t("title")} Age of Empires IV`);
}

const teamParams = (mode: TeamMode, ours: string[], theirs: string[], map?: string | null, rank?: Rank | null) =>
  Object.fromEntries(new URLSearchParams(planHref(mode, ours, theirs, map, rank).split("?")[1]));

function Flag({ civ, className }: { civ: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(civ)} alt="" width={36} height={24} className={cn("h-6 w-9 shrink-0 rounded object-cover", className)} />;
}

const listOf = (civs: string[], lang: Lang) => new Intl.ListFormat(intlLocale(lang), { type: "conjunction" }).format(civs.map((c) => civLabel(c, lang)));

function TeamForm({ t, mode, ours, theirs, map, rank, lang }: { t: T; mode: TeamMode; ours: string[]; theirs: string[]; map: string | null; rank: Rank | null; lang: Lang }) {
  const size = teamSize(mode);
  const options = [{ value: "", label: t("any") }, ...TEAM_CIVS.map((c) => ({ value: c, label: civLabel(c, lang), icon: flagSrc(c) }))].sort((a, b) =>
    a.value === "" ? -1 : b.value === "" ? 1 : a.label.localeCompare(b.label, intlLocale(lang)),
  );
  const side = (prefix: "n" | "e", civs: string[], title: string, accent: string) => (
    <fieldset className={cn("space-y-2 rounded-xl border border-border border-t-4 bg-card/60 p-4", accent)}>
      <legend className="sr-only">{title}</legend>
      <p className="text-sm font-semibold">{title}</p>
      {SLOTS.slice(0, size).map((i) => (
        // A list with the civilization flags (Martin, 14/12), every option shown on focus like a select.
        <LocalCombobox
          key={`${mode}-${prefix}${i}-${civs[i - 1] ?? ""}`}
          name={`${prefix}${i}`}
          defaultValue={civs[i - 1] ?? ""}
          label={`${title} ${i}`}
          options={options}
          flags
          inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        />
      ))}
    </fieldset>
  );
  return (
    <form action={PATH} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      {rank && <input type="hidden" name="rang" value={rank} />}
      <div className="grid gap-4 md:grid-cols-2">
        {side("n", ours, t("ours"), "border-t-brand")}
        {side("e", theirs, t("theirs"), "border-t-info")}
      </div>
      <label className="block max-w-sm space-y-1 text-sm">
        <span className="text-muted-foreground">{t("map")}</span>
        <select
          key={`map-${map ?? ""}`}
          name="carte"
          defaultValue={map ?? ""}
          className="h-10 w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        >
          {[{ value: "", label: t("any") }, ...PLAN_MAPS.map((m) => ({ value: m.slug, label: mapName(m.name, lang) }))].map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">{t("submit")}</button>
        {(ours.length > 0 || theirs.length > 0 || map) && (
          <Link href={withParams(PATH, {}, { mode })} className="text-sm text-muted-foreground hover:text-foreground">
            {t("reset")}
          </Link>
        )}
      </div>
    </form>
  );
}

function BestList({ t, model, mode, ours, theirs, map, rank, lang }: { t: T; model: TeamModel; mode: TeamMode; ours: string[]; theirs: string[]; map: string | null; rank: Rank | null; lang: Lang }) {
  const teams = bestTeams(model, teamSize(mode), { fixed: ours, theirs, limit: 10 });
  const solo = mode === "rm_1v1";
  const title = solo
    ? theirs.length ? t("bestVs1v1", { civs: listOf(theirs, lang) }) : t("best1v1")
    : ours.length ? t("bestWith", { civs: listOf(ours, lang) }) : theirs.length ? t("bestVs") : t("best");
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <ol className="divide-y divide-border rounded-xl border border-border bg-card/60">
        {teams.map((team, i) => (
          <li key={team.civs.join("+")}>
            <Link
              href={withParams(PATH, {}, teamParams(mode, team.civs, theirs, map, rank))}
              prefetch={false}
              rel="nofollow"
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
                {team.games > 0 && (
                  <span className="hidden text-xs text-muted-foreground sm:inline">{t(solo ? "matchGames" : "pairGames", { n: team.games })}</span>
                )}
                <span className={cn("font-mono text-lg font-semibold tabular-nums", team.chance >= 0.5 ? "text-teal-text" : "text-danger")}>{pct(team.chance * 100, lang)}</span>
                <ArrowRight className="size-4 text-muted-foreground group-hover:text-info-text" aria-label={t("openPlan")} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

async function Teams({ searchParams }: { searchParams: Promise<Search> }) {
  const lang: Lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Teams");
  const sp = await searchParams;
  const mode = modeOf(sp.mode);
  const size = teamSize(mode);
  const ours = civsFrom((k) => sp[k], "n", size);
  const theirs = civsFrom((k) => sp[k], "e", size);
  const games = Object.values(sample.modes).reduce((s, m) => s + m.games, 0);
  const map = mapSheet(sp.carte)?.slug ?? null;
  const rank = rankOf(sp.rang);

  return (
    <div className="space-y-8">
      <FilterLinks
        label={t("mode")}
        current={mode}
        items={TEAM_MODES.map((m) => ({ value: m, label: modeLabel(m, lang), href: withParams(PATH, {}, teamParams(m, ours.slice(0, teamSize(m)), theirs.slice(0, teamSize(m)), map, rank)) }))}
      />
      <LevelFilter level={rank ?? "bronze"} lang={lang} label={t("rank")} href={(v) => withParams(PATH, {}, teamParams(mode, ours, theirs, map, v ?? null))} />
      <TeamForm t={t} mode={mode} ours={ours} theirs={theirs} map={map} rank={rank} lang={lang} />
      {ours.length === size ? (
        <TeamPlanCard view={await planView(mode, ours, theirs, lang, map, rank)} />
      ) : (
        <BestList t={t} model={await modelFor(mode, rank)} mode={mode} ours={ours} theirs={theirs} map={map} rank={rank} lang={lang} />
      )}
      <p className="text-xs text-muted-foreground">
        {mode === "rm_1v1"
          ? t("source1v1")
          : t("source", { games: num(games, lang), players: sample.players, from: shortDate(sample.since, lang), to: shortDate(sample.generatedAt, lang) })}
      </p>
    </div>
  );
}

export default async function TeamsPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/compositions">) {
  const t = await getTranslations("Aoe4Teams");
  return (
    <section className="space-y-6">
      <PageBand tone="aoe4" title={t("title")} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
        <Teams searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
