import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { getLadder, LADDER_MODES, type LadderMode, type RatingSeries } from "@/games/aoe4/aoe4world/ladder";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { num, pct, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

type Search = { mode?: string };
const PATH = "/aoe4/ladder";

export async function generateMetadata() {
  const t = await getTranslations("Aoe4Ladder");
  return { title: `${t("title")} AoE IV` };
}

/** Cell colour for a win rate: green above 50 %, red below, in three steps. */
function winTone(v: number | null) {
  if (v == null) return "";
  const d = v - 50;
  if (d >= 4) return "bg-success/45";
  if (d >= 1.5) return "bg-success/20";
  if (d <= -4) return "bg-danger/45";
  if (d <= -1.5) return "bg-danger/20";
  return "";
}

function Heat({ series, brackets, split, lang, kind }: { series: RatingSeries[]; brackets: string[]; split: number; lang: Lang; kind: "win" | "pick" }) {
  const rows = [...series].sort((a, b) => civLabel(a.civ, lang).localeCompare(civLabel(b.civ, lang), lang));
  const max = Math.max(...series.flatMap((s) => s.values.map((v) => v ?? 0)), 1);
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-xs tabular-nums">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-background py-1 pr-3 text-left font-medium" />
            {brackets.map((b, i) => (
              <th key={b} className={cn("px-1 py-1 text-center font-medium text-muted-foreground", i === split && "border-l border-border pl-2")}>
                {b}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.civ}>
              <th className="sticky left-0 z-10 bg-background py-0.5 pr-3 text-left text-sm font-medium whitespace-nowrap">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                <img src={flagSrc(s.civ)} alt="" width={24} height={16} loading="lazy" className="mr-2 inline h-4 w-6 rounded-[2px] object-cover align-text-bottom" />
                {civLabel(s.civ, lang)}
              </th>
              {s.values.map((v, i) => (
                <td
                  key={i}
                  className={cn("px-1 py-1 text-center", kind === "win" && winTone(v), i === split && "border-l border-border")}
                  style={kind === "pick" && v != null ? { backgroundColor: `color-mix(in oklab, var(--color-info) ${Math.round((v / max) * 55)}%, transparent)` } : undefined}
                >
                  {v == null ? "–" : v.toFixed(1).replace(".", lang === "en" ? "." : ",")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const lang: Lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Ladder");
  const sp = await searchParams;
  const mode: LadderMode = LADDER_MODES.includes(sp.mode as LadderMode) ? (sp.mode as LadderMode) : "rm_solo";
  const ladder = await getLadder(mode);
  const modes = LADDER_MODES.map((m) => ({ value: m, label: modeLabel(m, lang), href: withParams(PATH, {}, { mode: m === "rm_solo" ? undefined : m }) }));
  const filter = <FilterLinks label={t("mode")} items={modes} current={mode} />;
  if (!ladder) return (
    <>
      {filter}
      <p className="text-sm text-muted-foreground">{t("unavailable")}</p>
    </>
  );
  const peak = Math.max(...ladder.players.map((p) => p.count), 1);
  const total = ladder.players.reduce((s, p) => s + p.count, 0);
  const marks = [500, 800, 1000, 1200, 1400, 1600, 1800, 2000].map((r) => ({ r, p: ladder.players.find((x) => x.from === r) })).filter((m) => m.p);
  return (
    <>
      {filter}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div>
            <h2 className="text-xl font-semibold">{t("distribution")}</h2>
            <p className="text-sm text-muted-foreground">{t("distributionIntro", { players: num(total, lang) })}</p>
          </div>
          <div role="img" aria-label={t("distribution")} className="flex h-40 items-end gap-px">
            {ladder.players.map((p) => (
              <div
                key={p.from}
                title={t("bucket", { from: p.from, to: p.from + 49, count: num(p.count, lang), top: pct(p.top, lang, 1) })}
                className="min-w-0 flex-1 rounded-t-[2px] bg-info/60"
                style={{ height: `${Math.max(2, (p.count / peak) * 100)}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{ladder.players[0]?.from}</span>
            <span>{ladder.players.at(-1)!.from + 49}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {marks.map(({ r, p }) => (
              <p key={r} className="rounded-lg border border-border px-3 py-2 text-sm">
                <span className="font-semibold tabular-nums">{r}+</span> <span className="text-muted-foreground">{t("topShare", { top: pct(p!.top, lang, 1) })}</span>
              </p>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div>
            <h2 className="text-xl font-semibold">{t("winAcross")}</h2>
            <p className="text-sm text-muted-foreground">{t("winIntro")}</p>
          </div>
          <Heat series={ladder.win} brackets={ladder.brackets} split={ladder.split} lang={lang} kind="win" />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div>
            <h2 className="text-xl font-semibold">{t("pickAcross")}</h2>
            <p className="text-sm text-muted-foreground">{t("pickIntro")}</p>
          </div>
          <Heat series={ladder.pick} brackets={ladder.brackets} split={ladder.split} lang={lang} kind="pick" />
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">{t("source")}</p>
    </>
  );
}

export default async function LadderPage({ searchParams }: PageProps<"/[locale]/aoe4/ladder">) {
  const t = await getTranslations("Aoe4Ladder");
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-3xl text-muted-foreground">{t("intro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
