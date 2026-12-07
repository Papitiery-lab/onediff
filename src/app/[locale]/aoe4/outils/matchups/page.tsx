import { pick } from "@/i18n/format";
import { pageTitle } from "@/i18n/page-title";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { levelFilter } from "@/games/aoe4/aoe4world/stats";
import { LevelFilter } from "@/games/aoe4/components/level-filter";
import { getMatchupStats, matchupsOf, matrix, MIN_MATCHUP_GAMES, type MatchupStat } from "@/games/aoe4/tools/matchups";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { getTranslations, getLocale } from "next-intl/server";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";

export const generateMetadata = pageTitle("matchups");

type Search = { mode?: string; elo?: string; rang?: string; civ?: string };
const PATH = "/aoe4/outils/matchups";
// aoe4world publishes matchups for 1v1 only.
const MODES = [
  { id: "rm_solo", label: "Classé 1v1" },
  { id: "qm_1v1", label: "Rapide 1v1" },
];

const pct = (n: number) => `${n.toFixed(1).replace(".", ",")} %`;
const minutes = (s: number) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Cell colour: green when the row civ wins, red when it loses, grey when too few games. */
function tone(m?: MatchupStat) {
  if (!m || m.games_count < MIN_MATCHUP_GAMES) return "bg-muted/40 text-muted-foreground";
  const d = m.win_rate - 50;
  if (d >= 6) return "bg-success/45 text-foreground";
  if (d >= 2) return "bg-success/20 text-foreground";
  if (d <= -6) return "bg-danger/45 text-foreground";
  if (d <= -2) return "bg-danger/20 text-foreground";
  return "text-foreground";
}

function List({ title, rows, base }: { title: string; rows: MatchupStat[]; base: Record<string, string | undefined> }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4MatchupsTool");
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Card size="sm">
        <CardContent className="divide-y divide-border">
          {rows.map((m) => (
            <Link
              key={m.other_civilization}
              href={withParams(PATH, base, { civ: m.other_civilization })}
              className="flex items-baseline justify-between gap-3 py-2 text-sm hover:text-brand-text"
            >
              <span>{t("vs")}{" "}{civLabel(m.other_civilization, lang)}</span>
              <span className="flex gap-3 tabular-nums text-muted-foreground">
                <span className={cn("font-medium", m.win_rate >= 50 ? "text-success" : "text-danger")}>{pct(m.win_rate)}</span>
                <span className="hidden sm:inline">{m.games_count.toLocaleString(intlLocale(lang))} {t("games")}</span>
                <span>{minutes(m.duration_median)}</span>
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

function OneCiv({ data, civ, base }: { data: MatchupStat[]; civ: string; base: Record<string, string | undefined> }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4MatchupsTool");
  const { all, tooFew } = matchupsOf(data, civ);
  const best = all.slice(0, 5);
  const worst = all.slice(-5).reverse();
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <List title={t("itsBestMatchups")} rows={best} base={base} />
        <List title={t("itsWorstMatchups")} rows={worst} base={base} />
      </div>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("allItsMatchups")}</h2>
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {all.map((m) => (
            <li key={m.other_civilization} className="flex items-center gap-3 py-1.5 text-sm">
              <span className="w-40 shrink-0 truncate">{civLabel(m.other_civilization, lang)}</span>
              <span className="relative h-2 flex-1 bg-muted" aria-hidden>
                <span className="absolute inset-y-0 left-1/2 w-px bg-foreground/40" />
                <span
                  className={cn("absolute inset-y-0", m.win_rate >= 50 ? "left-1/2 bg-success" : "right-1/2 bg-danger")}
                  style={{ width: `${Math.min(50, Math.abs(m.win_rate - 50) * 5)}%` }}
                />
              </span>
              <span className="w-14 text-right tabular-nums">{pct(m.win_rate)}</span>
            </li>
          ))}
        </ul>
        {tooFew.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("fewerThan")}{" "}{MIN_MATCHUP_GAMES} {t("gamesAgainst")}{" "}{tooFew.map((m) => civLabel(m.other_civilization, lang)).join(", ")}.
          </p>
        )}
      </section>
    </div>
  );
}

/** Phone view: the matrix needs ~25 columns, so pick a civilization and read its matchups as a list. */
function CivPicker({ data, base }: { data: MatchupStat[]; base: Record<string, string | undefined> }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4MatchupsTool");
  const { civs } = matrix(data, civLabel);
  const overall = (c: string) => {
    const rows = data.filter((m) => m.civilization === c && m.other_civilization !== c);
    const n = rows.reduce((s, m) => s + m.games_count, 0);
    return n ? rows.reduce((s, m) => s + m.win_rate * m.games_count, 0) / n : 50;
  };
  return (
    <section className="space-y-2 md:hidden">
      <h2 className="text-lg font-semibold">{t("pickACivilization")}</h2>
      <ul className="divide-y divide-border">
        {civs.map((c) => {
          const w = overall(c);
          return (
            <li key={c}>
              <Link href={withParams(PATH, base, { civ: c })} className="flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={flagSrc(c)} alt="" width={24} height={16} className="h-4 w-6 shrink-0 rounded-sm object-cover" />
                <span className="min-w-0 flex-1 truncate">{civLabel(c, lang)}</span>
                <span className={cn("tabular-nums", w >= 50 ? "text-success" : "text-danger")}>{pct(w)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Table({ data, base }: { data: MatchupStat[]; base: Record<string, string | undefined> }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4MatchupsTool");
  const { civs, cell } = matrix(data, civLabel);
  return (
    <div className="-mx-4 hidden overflow-x-auto px-4 md:block">
      <table className="table-fixed border-collapse text-xs tabular-nums">
        <caption className="sr-only">{t("winRateOfTheRow")}</caption>
        <thead>
          <tr>
            <th className="sticky left-0 z-10 w-44 bg-background" />
            {civs.map((c) => (
              <th key={c} scope="col" className="relative h-40 w-9 min-w-9 p-0 align-bottom">
                <span className="absolute bottom-2 left-1/2 origin-bottom-left -rotate-60 font-sans text-xs font-normal whitespace-nowrap text-muted-foreground">
                  {civLabel(c, lang)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {civs.map((r) => (
            <tr key={r}>
              <th scope="row" className="sticky left-0 z-10 bg-background pr-2 text-left font-sans text-xs font-normal whitespace-nowrap">
                <Link href={withParams(PATH, base, { civ: r })} className="hover:text-brand-text">
                  {civLabel(r, lang)}
                </Link>
              </th>
              {civs.map((c) => {
                const m = cell(r, c);
                return (
                  <td
                    key={c}
                    title={m ? `${civLabel(r, lang)} ${pick(lang, "contre", "vs")} ${civLabel(c, lang)}: ${pct(m.win_rate)} ${pick(lang, "sur", "over")} ${m.games_count.toLocaleString(intlLocale(lang))} ${pick(lang, "parties", "games")}` : undefined}
                    className={cn("h-8 w-9 min-w-9 border border-background text-center", r === c ? "bg-muted/60 text-muted-foreground" : tone(m))}
                  >
                    {m && r !== c ? Math.round(m.win_rate) : ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Matchups({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4MatchupsTool");
  const tc = await getTranslations("Aoe4Civs");
  const sp = await searchParams;
  const mode = MODES.some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const level = levelFilter(mode, sp);
  const stats = await getMatchupStats(mode, level.rating);
  const civ = stats.data.some((m) => m.civilization === sp.civ) ? sp.civ : undefined;
  const base = { mode: mode === "rm_solo" ? undefined : mode, [level.param]: level.value, civ };
  const games = stats.data.reduce((s, m) => s + m.games_count, 0) / 2;

  return (
    <>
      <div className="space-y-2">
        <FilterLinks
          label={t("mode")}
          current={mode}
          items={MODES.map((m) => ({ value: m.id, label: modeLabel(m.id, lang), href: withParams(PATH, {}, { mode: m.id === "rm_solo" ? undefined : m.id, civ, rang: !m.id.startsWith("qm_") && level.ranks ? level.value : undefined }) }))}
        />
        <LevelFilter filter={level} path={PATH} base={base} lang={lang} plus={(r) => tc("plus", { rank: r })} labels={{ rank: tc("rank"), allRanks: tc("allRanksPlus"), elo: tc("elo"), allElo: tc("allElo") }} />
      </div>
      <p className="text-sm text-muted-foreground">
        {Math.round(games).toLocaleString(intlLocale(lang))} {t("gamesAnalyzedByAoe4worldPatch")}{" "}{stats.patch.split(",").pop()}.
        {civ ? null : (
          <span className="hidden md:inline">
            {" "}{t("eachBoxGivesTheWin")}{" "}{MIN_MATCHUP_GAMES} {t("games2")}</span>
        )}
      </p>
      {civ ? (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-2xl font-semibold">{civLabel(civ, lang)}</p>
            <Link href={withParams(PATH, base, { civ: undefined })} className="text-sm text-brand-text hover:underline">
              {t("seeTheFullTable")}</Link>
          </div>
          <OneCiv data={stats.data} civ={civ} base={base} />
        </>
      ) : (
        <>
          <CivPicker data={stats.data} base={base} />
          <Table data={stats.data} base={base} />
        </>
      )}
    </>
  );
}

export default function MatchupsPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/matchups">) {
  const t = useTranslations("Aoe4MatchupsTool");
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">{t("matchups")}</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingMatchups")}</p>}>
        <Matchups searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
