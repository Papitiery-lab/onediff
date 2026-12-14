import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getAgeupDistribution, getAgeupMatchups, getAgeupStats } from "@/games/aoe4/aoe4world/client";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import { MIN_GAMES, RANK_GROUP_LABEL_EN, type AgeupKind, type CivAgeups, type RankGroup, type TimingBucket } from "@/games/aoe4/analysis/age-benchmark";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { num, pct, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

type Search = { mode?: string; rang?: string; tri?: string; civ?: string };
type T = Awaited<ReturnType<typeof getTranslations<"Aoe4Timings">>>;
const PATH = "/aoe4/timings";
const MODES: AgeupKind[] = ["rm_solo", "rm_2v2", "rm_3v3", "rm_4v4"];
const RANKS: RankGroup[] = ["bronze", "silver", "gold", "platinum", "diamond", "conqueror"];
const RANK_FR: Record<RankGroup, string> = { bronze: "Bronze", silver: "Argent", gold: "Or", platinum: "Platine", diamond: "Diamant", conqueror: "Conquérant" };
const SORTS = ["feudal", "castle", "imperial", "win", "games"] as const;
type Sort = (typeof SORTS)[number];

export async function generateMetadata() {
  const t = await getTranslations("Aoe4Timings");
  return { title: `${t("title")} AoE IV` };
}

const age = (v: number | null, lang: Lang) => (v == null ? "–" : formatTime(v, lang));

/** Bands of the age-up times of one civilization: games in each, and the win rate. */
function bands(buckets: TimingBucket[], key: TimingBucket["age"], width: number) {
  const map = new Map<number, { wins: number; losses: number }>();
  for (const b of buckets.filter((x) => x.age === key)) {
    const from = Math.floor(b.at / width) * width;
    const cur = map.get(from) ?? { wins: 0, losses: 0 };
    cur.wins += b.wins;
    cur.losses += b.losses;
    map.set(from, cur);
  }
  const all = [...map.entries()].map(([from, v]) => ({ from, games: v.wins + v.losses, winRate: (v.wins / Math.max(1, v.wins + v.losses)) * 100 })).sort((a, b) => a.from - b.from);
  const total = all.reduce((s, b) => s + b.games, 0);
  // Keep the bands that hold at least 1 % of the games: the tails say nothing.
  return all.filter((b) => b.games >= total * 0.01);
}

async function CivDetail({ t, civ, mode, rank, lang }: { t: T; civ: string; mode: AgeupKind; rank: RankGroup | null; lang: Lang }) {
  const [dist, matchups] = await Promise.all([getAgeupDistribution(civ, rank, mode).catch(() => []), getAgeupMatchups(civ, rank, mode).catch(() => [])]);
  const sets = [
    { key: "age2" as const, label: t("feudal"), width: 30 },
    { key: "age3" as const, label: t("castle"), width: 60 },
  ].map((s) => ({ ...s, rows: bands(dist, s.key, s.width) }));
  const peak = Math.max(...sets.flatMap((s) => s.rows.map((r) => r.games)), 1);
  const ms = matchups.filter((m) => m.games >= MIN_GAMES).sort((a, b) => b.winRate - a.winRate);
  return (
    <Card>
      <CardContent className="space-y-5 p-4 sm:p-5">
        <h2 className="text-xl font-semibold">{t("detail", { civ: civLabel(civ, lang) })}</h2>
        {sets.map((s) => (
          <div key={s.key} className="space-y-1">
            <p className="text-sm font-medium">{t("winByTiming", { age: s.label })}</p>
            {s.rows.length === 0 && <p className="text-sm text-muted-foreground">{t("noData")}</p>}
            {s.rows.map((r) => (
              <div key={r.from} className="flex items-center gap-2 text-xs tabular-nums">
                <span className="w-14 shrink-0 text-muted-foreground">{formatTime(r.from, lang)}</span>
                <span className="h-4 min-w-0 flex-1">
                  <span className={cn("block h-full rounded-sm", r.winRate >= 50 ? "bg-success/50" : "bg-danger/40")} style={{ width: `${Math.max(2, (r.games / peak) * 100)}%` }} />
                </span>
                <span className={cn("w-12 shrink-0 text-right font-medium", r.winRate >= 50 ? "text-success" : "text-danger")}>{pct(r.winRate, lang)}</span>
                <span className="hidden w-16 shrink-0 text-right text-muted-foreground sm:inline">{num(r.games, lang)}</span>
              </div>
            ))}
          </div>
        ))}
        {ms.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              { title: t("bestAgainst"), rows: ms.slice(0, 5) },
              { title: t("worstAgainst"), rows: ms.slice(-5).reverse() },
            ].map((col) => (
              <div key={col.title} className="space-y-1">
                <p className="text-sm font-medium">{col.title}</p>
                {col.rows.map((m) => (
                  <p key={m.opponent} className="flex justify-between gap-3 text-sm">
                    <span>{civLabel(m.opponent, lang)}</span>
                    <span className={cn("tabular-nums", m.winRate >= 50 ? "text-success" : "text-danger")}>{pct(m.winRate, lang)}</span>
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const lang: Lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Timings");
  const sp = await searchParams;
  const mode = MODES.includes(sp.mode as AgeupKind) ? (sp.mode as AgeupKind) : "rm_solo";
  const rank = RANKS.includes(sp.rang as RankGroup) ? (sp.rang as RankGroup) : null;
  const sort: Sort = SORTS.includes(sp.tri as Sort) ? (sp.tri as Sort) : "feudal";
  const base = { mode: mode === "rm_solo" ? undefined : mode, rang: rank ?? undefined, tri: sort === "feudal" ? undefined : sort };
  const stats = await getAgeupStats(rank, mode).catch(() => null);
  const modeLabels: Record<AgeupKind, string> = { rm_solo: t("mode1"), rm_2v2: "2v2", rm_3v3: "3v3", rm_4v4: "4v4" };
  const rankLabels = lang === "en" ? RANK_GROUP_LABEL_EN : RANK_FR;
  const filters = (
    <div className="space-y-1">
      <FilterLinks label={t("modeLabel")} items={MODES.map((m) => ({ value: m, label: modeLabels[m], href: withParams(PATH, base, { mode: m === "rm_solo" ? undefined : m, civ: sp.civ }) }))} current={mode} />
      <FilterLinks label={t("rankLabel")} items={[{ value: "all", label: t("allRanks"), href: withParams(PATH, base, { rang: undefined, civ: sp.civ }) }, ...RANKS.map((r) => ({ value: r, label: rankLabels[r], href: withParams(PATH, base, { rang: r, civ: sp.civ }) }))]} current={rank ?? "all"} />
    </div>
  );
  if (!stats) return (
    <>
      {filters}
      <p className="text-sm text-muted-foreground">{t("unavailable")}</p>
    </>
  );
  const rows = stats.civs.filter((c) => c.games >= MIN_GAMES);
  const key = (c: CivAgeups) => (sort === "win" ? -(c.winRate ?? 0) : sort === "games" ? -c.games : (c[sort] ?? Infinity));
  rows.sort((a, b) => key(a) - key(b));
  const best = (k: "feudal" | "castle" | "imperial") => Math.min(...rows.map((c) => c[k] ?? Infinity));
  const fastest = { feudal: best("feudal"), castle: best("castle"), imperial: best("imperial") };
  const head = (s: Sort, label: string) => (
    <Link href={withParams(PATH, base, { tri: s === "feudal" ? undefined : s, civ: sp.civ })} className={cn("hover:text-foreground", sort === s ? "text-foreground underline underline-offset-4" : "text-muted-foreground")}>
      {label}
    </Link>
  );
  const landmarks = stats.byLandmark
    .filter((r) => r.games >= MIN_GAMES)
    .map((r) => ({ ...r, name: stats.landmarks.find((l) => l.pbgid === r.landmark)?.name ?? "?" }))
    .sort((a, b) => (a.feudal ?? Infinity) - (b.feudal ?? Infinity));
  const civ = sp.civ && stats.civs.some((c) => c.civ === sp.civ) ? sp.civ : null;
  return (
    <>
      {filters}
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <p className="text-sm text-muted-foreground">{t("tableIntro")}</p>
          <div className="-mx-4 overflow-x-auto px-4 pb-2">
            <table className="w-full min-w-[520px] text-sm tabular-nums">
              <thead>
                <tr className="text-xs">
                  <th className="sticky left-0 z-10 bg-background py-1 pr-3 text-left font-medium text-muted-foreground">{t("civ")}</th>
                  <th className="px-2 py-1 text-right font-medium">{head("games", t("games"))}</th>
                  <th className="px-2 py-1 text-right font-medium">{head("win", t("winRate"))}</th>
                  <th className="px-2 py-1 text-right font-medium">{head("feudal", t("feudal"))}</th>
                  <th className="px-2 py-1 text-right font-medium">{head("castle", t("castle"))}</th>
                  <th className="px-2 py-1 text-right font-medium">{head("imperial", t("imperial"))}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.civ} className={cn("border-t border-border/60", civ === c.civ && "bg-info/10")}>
                    <th className="sticky left-0 z-10 bg-background py-1.5 pr-3 text-left font-medium whitespace-nowrap">
                      <Link href={withParams(PATH, base, { civ: c.civ })} scroll={false} className="hover:text-brand-text">
                        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                        <img src={flagSrc(c.civ)} alt="" width={24} height={16} loading="lazy" className="mr-2 inline h-4 w-6 rounded-[2px] object-cover align-text-bottom" />
                        {civLabel(c.civ, lang)}
                      </Link>
                    </th>
                    <td className="px-2 py-1.5 text-right text-muted-foreground">{num(c.games, lang)}</td>
                    <td className={cn("px-2 py-1.5 text-right font-medium", (c.winRate ?? 50) >= 50 ? "text-success" : "text-danger")}>{c.winRate == null ? "–" : pct(c.winRate, lang)}</td>
                    {(["feudal", "castle", "imperial"] as const).map((k) => (
                      <td key={k} className={cn("px-2 py-1.5 text-right", c[k] === fastest[k] && "font-semibold text-info-text")}>
                        {age(c[k], lang)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">{t("clickCiv")}</p>
        </CardContent>
      </Card>
      {civ && <CivDetail t={t} civ={civ} mode={mode} rank={rank} lang={lang} />}
      {landmarks.length > 0 && (
        <Card>
          <CardContent className="space-y-3 p-4 sm:p-5">
            <h2 className="text-xl font-semibold">{t("landmarks")}</h2>
            <p className="text-sm text-muted-foreground">{t("landmarksIntro")}</p>
            <div className="-mx-4 overflow-x-auto px-4 pb-2">
              <table className="w-full min-w-[480px] text-sm tabular-nums">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th className="py-1 pr-3 text-left font-medium">{t("landmark")}</th>
                    <th className="px-2 py-1 text-right font-medium">{t("games")}</th>
                    <th className="px-2 py-1 text-right font-medium">{t("winRate")}</th>
                    <th className="px-2 py-1 text-right font-medium">{t("feudal")}</th>
                  </tr>
                </thead>
                <tbody>
                  {landmarks.map((r, i) => (
                    <tr key={`${r.civ}-${r.landmark}-${i}`} className="border-t border-border/60">
                      <td className="py-1.5 pr-3">
                        <span className="font-medium">{r.name}</span> <span className="text-muted-foreground">· {civLabel(r.civ, lang)}</span>
                      </td>
                      <td className="px-2 py-1.5 text-right text-muted-foreground">{num(r.games, lang)}</td>
                      <td className={cn("px-2 py-1.5 text-right font-medium", (r.winRate ?? 50) >= 50 ? "text-success" : "text-danger")}>{r.winRate == null ? "–" : pct(r.winRate, lang)}</td>
                      <td className="px-2 py-1.5 text-right">{age(r.feudal, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">{t("source")}</p>
    </>
  );
}

export default async function TimingsPage({ searchParams }: PageProps<"/[locale]/aoe4/timings">) {
  const t = await getTranslations("Aoe4Timings");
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
