import { pick } from "@/i18n/format";
import { PageBand } from "@/components/common/page-band";
import { pageTitle } from "@/i18n/page-title";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { cumulativeFilter } from "@/games/aoe4/aoe4world/stats";
import { LevelFilter } from "@/games/aoe4/components/level-filter";
import { getMatchupStatsPlus, matchupsOf, matrix, MIN_MATCHUP_GAMES, type MatchupStat } from "@/games/aoe4/tools/matchups";
import { withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { getTranslations, getLocale } from "next-intl/server";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";

export const generateMetadata = pageTitle("matchups", { path: "/aoe4/outils/matchups" });

type Search = { mode?: string; elo?: string; rang?: string; civ?: string };
const PATH = "/aoe4/outils/matchups";
// aoe4world publishes matchups for 1v1 only.
// Ranked only (Martin, 14/12: nobody looks at quick match).
const MODE = "rm_solo";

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
              <span className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                <img src={flagSrc(m.other_civilization)} alt="" width={24} height={16} className="h-4 w-6 shrink-0 self-center rounded-[2px] object-cover" />
                {t("vs")}{" "}{civLabel(m.other_civilization, lang)}
              </span>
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
              <span className="flex w-44 shrink-0 items-center gap-2 truncate">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                <img src={flagSrc(m.other_civilization)} alt="" width={24} height={16} className="h-4 w-6 shrink-0 rounded-[2px] object-cover" />
                <span className="truncate">{civLabel(m.other_civilization, lang)}</span>
              </span>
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
              <th key={c} scope="col" className="w-9 min-w-9 p-0 pb-1 align-bottom">
                {/* Flags rather than slanted names (Martin, 14/12): the name shows on hover. */}
                <Link href={withParams(PATH, base, { civ: c })} title={civLabel(c, lang)} className="mx-auto block w-fit">
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                  <img src={flagSrc(c)} alt={civLabel(c, lang)} width={27} height={18} className="h-[18px] w-[27px] rounded-[2px] object-cover" />
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {civs.map((r) => (
            <tr key={r}>
              <th scope="row" className="sticky left-0 z-10 bg-background pr-2 text-left font-sans text-xs font-normal whitespace-nowrap">
                <Link href={withParams(PATH, base, { civ: r })} className="flex items-center gap-2 hover:text-brand-text">
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                  <img src={flagSrc(r)} alt="" width={24} height={16} className="h-4 w-6 shrink-0 rounded-[2px] object-cover" />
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
  const level = cumulativeFilter(MODE, sp);
  const stats = await getMatchupStatsPlus(MODE, level.ratings);
  const civ = stats.data.some((m) => m.civilization === sp.civ) ? sp.civ : undefined;
  const base = { rang: level.value, civ };
  const games = stats.data.reduce((s, m) => s + m.games_count, 0) / 2;

  return (
    <>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">{t("rankedOnly")}</p>
        <LevelFilter level={level.level} lang={lang} label={tc("rank")} href={(v) => withParams(PATH, base, { rang: v })} />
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
            <p className="flex items-center gap-3 text-2xl font-semibold">
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
              <img src={flagSrc(civ)} alt="" width={36} height={24} className="h-6 w-9 rounded-[3px] object-cover" />
              <Link href={`/aoe4/encyclopedie/civilisations/${civ}`} className="hover:text-brand-text hover:underline">
                {civLabel(civ, lang)}
              </Link>
            </p>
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
      <PageBand tone="aoe4" title={t("matchups")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingMatchups")}</p>}>
        <Matchups searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
