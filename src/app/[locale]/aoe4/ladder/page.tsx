import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { autoSeo } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getLadder, LADDER_MODES, type Ladder, type LadderMode, type RatingSeries } from "@/games/aoe4/aoe4world/ladder";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { LadderDistribution } from "@/games/aoe4/components/ladder-distribution";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { num, pct, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

type Search = { mode?: string; vue?: string; niveau?: string; civ?: string };
type T = Awaited<ReturnType<typeof getTranslations<"Aoe4Ladder">>>;
const PATH = "/aoe4/ladder";
/** Leagues as aoe4world groups them (gold = 700-999, diamond = 1200-1399): rating floor and ceiling. */
const LEAGUES = [
  { id: "bronze", fr: "Bronze", en: "Bronze", from: 0, to: 499 },
  { id: "argent", fr: "Argent", en: "Silver", from: 500, to: 699 },
  { id: "or", fr: "Or", en: "Gold", from: 700, to: 999 },
  { id: "platine", fr: "Platine", en: "Platinum", from: 1000, to: 1199 },
  { id: "diamant", fr: "Diamant", en: "Diamond", from: 1200, to: 1399 },
  { id: "conquerant", fr: "Conquérant I à III", en: "Conqueror I-III", from: 1400, to: 1699 },
  { id: "conquerant4", fr: "Conquérant IV", en: "Conqueror IV", from: 1700, to: 99999 },
] as const;
type League = (typeof LEAGUES)[number];
const BADGE: Record<string, string> = { bronze: "bronze_1", argent: "silver_1", or: "gold_1", platine: "platinum_1", diamant: "diamond_1", conquerant: "conqueror_1", conquerant4: "conqueror_4" };
const DEFAULT_LEVEL = "plus-bronze";
const bracketStart = (b: string) => (b.startsWith("<") ? 0 : Number(b.replace(">", "").split("-")[0]));

/** One value per civ for a league: the single rating brackets of the league, averaged by games played. */
function leagueValues(l: Ladder, series: RatingSeries[], league: { from: number; to: number }) {
  const idx = l.brackets.slice(0, l.split).map((b, i) => ({ i, s: bracketStart(b) })).filter((x) => x.s >= league.from && x.s <= league.to).map((x) => x.i);
  const games = idx.reduce((a, i) => a + l.games[i], 0);
  const value = (v: (number | null)[]) => {
    let sum = 0;
    let w = 0;
    for (const i of idx) if (v[i] != null) { sum += v[i]! * l.games[i]; w += l.games[i]; }
    return w ? sum / w : null;
  };
  return { games, rows: series.map((s) => ({ civ: s.civ, v: value(s.values) })) };
}

export async function generateMetadata() {
  const t = await getTranslations("Aoe4Ladder");
  return autoSeo("/aoe4/ladder", `${t("title")} AoE IV`);
}

/** "<399" -> "–399", ">700" -> "700+", "400-499" stays. */
const bracketLabel = (b: string) => (b.startsWith("<") ? `–${b.slice(1)}` : b.startsWith(">") ? `${b.slice(1)}+` : b);

/** A civilization's line across the single rating brackets (SVG, scales to the width of the screen). */
function Trend({ series, brackets, color, fmt }: { series: (number | null)[]; brackets: string[]; color: string; fmt: (v: number) => string }) {
  const W = 320;
  const H = 110;
  const pts = series.map((v, i) => ({ v, x: 8 + (i * (W - 16)) / Math.max(1, series.length - 1) })).filter((p): p is { v: number; x: number } => p.v != null);
  if (pts.length < 2) return null;
  const lo = Math.min(...pts.map((p) => p.v));
  const hi = Math.max(...pts.map((p) => p.v));
  const y = (v: number) => 10 + (1 - (v - lo) / Math.max(0.1, hi - lo)) * (H - 20);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full" role="img" aria-label={`${fmt(lo)} – ${fmt(hi)}`}>
        <polyline fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" points={pts.map((p) => `${p.x},${y(p.v)}`).join(" ")} />
        {pts.map((p) => (
          <circle key={p.x} cx={p.x} cy={y(p.v)} r="2.5" fill={color} />
        ))}
      </svg>
      <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>{bracketLabel(brackets[0])}</span>
        <span>{fmt(lo)} – {fmt(hi)}</span>
        <span>{bracketLabel(brackets[series.length - 1])}</span>
      </div>
    </div>
  );
}

function CivRows({ rows, kind, lang, base, civ }: { rows: { civ: string; v: number }[]; kind: "win" | "pick"; lang: Lang; base: Record<string, string | undefined>; civ: string | null }) {
  const max = Math.max(...rows.map((r) => r.v), 1);
  return (
    <ul className="divide-y divide-border/60">
      {rows.map((r, i) => (
        <li key={r.civ}>
          <Link href={withParams(PATH, base, { civ: civ === r.civ ? undefined : r.civ })} scroll={false} aria-current={civ === r.civ ? "true" : undefined} className={cn("flex min-h-12 items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/40", civ === r.civ && "bg-info/10")}>
            <span className="w-5 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
            <img src={flagSrc(r.civ)} alt="" width={30} height={20} loading="lazy" className="h-5 w-[30px] shrink-0 rounded-[2px] object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{civLabel(r.civ, lang)}</span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted/60">
                <span className={cn("block h-full rounded-full", kind === "win" ? (r.v >= 50 ? "bg-success/70" : "bg-danger/60") : "bg-info/70")} style={{ width: `${kind === "win" ? Math.max(3, ((r.v - 35) / 30) * 100) : Math.max(3, (r.v / max) * 100)}%` }} />
              </span>
            </span>
            <span className={cn("w-14 shrink-0 text-right text-sm font-semibold tabular-nums", kind === "win" && (r.v >= 50 ? "text-success" : "text-danger"))}>{pct(r.v, lang)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Detail({ t, l, lang, civ }: { t: T; l: Ladder; lang: Lang; civ: string }) {
  const pick = l.pick.find((s) => s.civ === civ);
  const win = l.win.find((s) => s.civ === civ);
  const singles = l.brackets.slice(0, l.split);
  if (!pick || !win) return null;
  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <h3 className="text-lg font-semibold">{t("trend", { civ: civLabel(civ, lang) })}</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("winLabel")}</p>
            <Trend series={win.values.slice(0, l.split)} brackets={singles} color="var(--color-success)" fmt={(v) => pct(v, lang)} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("pickLabel")}</p>
            <Trend series={pick.values.slice(0, l.split)} brackets={singles} color="var(--color-info)" fmt={(v) => pct(v, lang)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const lang: Lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Ladder");
  const sp = await searchParams;
  const mode: LadderMode = LADDER_MODES.includes(sp.mode as LadderMode) ? (sp.mode as LadderMode) : "rm_solo";
  const ladder = await getLadder(mode);
  const modes = LADDER_MODES.map((m) => ({ value: m, label: modeLabel(m, lang), href: withParams(PATH, { vue: sp.vue, niveau: sp.niveau }, { mode: m === "rm_solo" ? undefined : m }) }));
  const filter = <FilterLinks label={t("mode")} items={modes} current={mode} />;
  if (!ladder) return (
    <>
      {filter}
      <p className="text-sm text-muted-foreground">{t("unavailable")}</p>
    </>
  );
  const kind: "win" | "pick" = sp.vue === "win" ? "win" : "pick";
  const league: League | null = LEAGUES.find((x) => x.id === sp.niveau?.replace(/^plus-/, "")) ?? null;
  const level = league ? (league.id === "conquerant4" ? "conquerant4" : league.id === "bronze" ? DEFAULT_LEVEL : `plus-${league.id}`) : DEFAULT_LEVEL;
  const range = league ? { from: league.from, to: 99999 } : { from: 0, to: 99999 };
  const name = (x: League) => (lang === "en" ? x.en : x.fr);
  const short = (x: League) => (x.id === "conquerant" ? (lang === "en" ? "Conqueror" : "Conquérant") : name(x));
  const civ = ladder.pick.some((s) => s.civ === sp.civ) ? sp.civ! : null;
  const base = { mode: mode === "rm_solo" ? undefined : mode, vue: kind === "pick" ? undefined : kind, niveau: level === DEFAULT_LEVEL ? undefined : level };
  const pool: RatingSeries[] = kind === "win" ? ladder.win : ladder.pick;
  const picked = leagueValues(ladder, pool, range);
  const rows = picked.rows.filter((r): r is { civ: string; v: number } => r.v != null).sort((a, b) => b.v - a.v);
  const levelLabel = league ? (league.id === "conquerant4" ? name(league) : t("andAbove", { league: short(league) })) : t("andAbove", { league: short(LEAGUES[0]) });
  const href = (niveau: string) => withParams(PATH, { ...base, civ: sp.civ }, { niveau: niveau === DEFAULT_LEVEL ? undefined : niveau });
  // One row, as in the Matchups filter: Bronze + (all ranks) to Conqueror +, then Conqueror IV alone, each with its badge.
  const rankItems = [
    ...LEAGUES.slice(0, 6).map((x, i) => {
      const value = i === 0 ? DEFAULT_LEVEL : `plus-${x.id}`;
      return { value, label: t("andAbove", { league: short(x) }), href: href(value), icon: <RankBadge level={BADGE[x.id]} size={20} label={false} /> };
    }),
    { value: "conquerant4", label: name(LEAGUES[6]), href: href("conquerant4"), icon: <RankBadge level={BADGE.conquerant4} size={20} label={false} /> },
  ];
  const total = ladder.players.reduce((s, p) => s + p.count, 0);
  // Share of players at or above the floor of each league (Bronze + is everybody), one line per league like the filter below.
  const topAt = (from: number) => ladder.players.find((x) => x.from >= from)?.top ?? 0;
  const marks = [
    ...LEAGUES.slice(0, 6).map((x, i) => ({ id: x.id, label: t("andAbove", { league: short(x) }), top: i === 0 ? 100 : topAt(x.from) })),
    { id: LEAGUES[6].id, label: name(LEAGUES[6]), top: topAt(LEAGUES[6].from) },
  ];
  return (
    <>
      {filter}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div>
            <h2 className="text-xl font-semibold">{t("distribution")}</h2>
            <p className="text-sm text-muted-foreground">{t("distributionIntro", { players: num(total, lang) })}</p>
          </div>
          <LadderDistribution
            aria={t("distribution")}
            hint={t("hoverHint")}
            bars={ladder.players.map((p) => ({ count: p.count, label: t("bucket", { from: p.from, to: p.from + 49, count: num(p.count, lang), top: pct(p.top, lang, 1) }) }))}
          />
          <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{ladder.players[0]?.from}</span>
            <span>{ladder.players.at(-1)!.from + 49}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {marks.map((m) => (
              <p key={m.id} className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-sm">
                <RankBadge level={BADGE[m.id]} size={24} label={false} />
                <span className="min-w-0">
                  <span className="block font-semibold whitespace-nowrap">{m.label}</span>
                  <span className="block text-xs whitespace-nowrap text-muted-foreground">{t("topShare", { top: pct(m.top, lang, 1) })}</span>
                </span>
              </p>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div>
            <h2 className="text-xl font-semibold">{t("civsByRating")}</h2>
            <p className="text-sm text-muted-foreground">{t("civsIntro")}</p>
          </div>
          <FilterLinks
            label={t("view")}
            items={[
              { value: "pick", label: t("pickLabel"), href: withParams(PATH, { ...base, civ: sp.civ }, { vue: undefined }) },
              { value: "win", label: t("winLabel"), href: withParams(PATH, { ...base, civ: sp.civ }, { vue: "win" }) },
            ]}
            current={kind}
          />
          <div className="space-y-1">
            <FilterLinks label={t("leagues")} items={rankItems} current={level} />
          </div>
          <p className="text-sm text-muted-foreground">
            {t("levelGames", { level: levelLabel, count: num(picked.games, lang) })} {t("tapCiv")}
          </p>
          <CivRows rows={rows} kind={kind} lang={lang} base={base} civ={civ} />
        </CardContent>
      </Card>
      {civ && <Detail t={t} l={ladder} lang={lang} civ={civ} />}
      <p className="text-xs text-muted-foreground">{t("source")}</p>
    </>
  );
}

export default async function LadderPage({ searchParams }: PageProps<"/[locale]/aoe4/ladder">) {
  const t = await getTranslations("Aoe4Ladder");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="max-w-3xl text-muted-foreground">{t("intro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
