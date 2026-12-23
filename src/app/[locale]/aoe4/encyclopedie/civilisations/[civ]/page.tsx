import { ChevronDown } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { pct as pctFmt } from "@/i18n/format";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { BarList } from "@/components/common/bar-list";
import { FoldedIntro, PageBand } from "@/components/common/page-band";
import { SectionTitle } from "@/components/common/section-title";
import { SubjectBackdrop } from "@/components/common/subject-backdrop";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCivStats, getMatchupStats } from "@/games/aoe4/aoe4world/client";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import { MIN_GAMES } from "@/games/aoe4/aoe4world/stats";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { CIV_GUIDE, civGuide, isCivSlug, type CivGuide } from "@/games/aoe4/data/civ-guide";
import { getCatalog, getTechnologies, type CatalogItem } from "@/games/aoe4/data/encyclopedia";
import { cn } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import { Eye } from "lucide-react";
import { listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { civMatchupTips, civVideos, tipsForCiv, tipView } from "@/games/aoe4/tips";
import { tipLabels } from "@/games/aoe4/tips/labels";
import { CivMatchups, CounterTips, TipsBrowser } from "@/games/aoe4/components/tips-browser";
import { YouTubeEmbed } from "@/games/aoe4/components/youtube-embed";
import { intlLocale } from "@/i18n/format";

const ROOT = "/aoe4/encyclopedie";
const MODES = [
  { id: "rm_solo", label: "modeSolo" },
  { id: "rm_2v2", label: "mode2" },
  { id: "rm_3v3", label: "mode3" },
  { id: "rm_4v4", label: "mode4" },
] as const;
const AGES = [
  { age: 2, label: "ageFeudal" },
  { age: 3, label: "ageCastle" },
  { age: 4, label: "ageImperial" },
] as const;

export function generateStaticParams() {
  return Object.keys(CIV_GUIDE).map((civ) => ({ civ }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/encyclopedie/civilisations/[civ]">) {
  const { civ } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const path = `${ROOT}/civilisations/${civ}`;
  if (!isCivSlug(civ)) return seoMetadata({ path, locale, title: t("encyclopedia.title"), description: t("encyclopedia.description"), noindex: true });
  // A figure in the snippet (Search Console 16/12: page 1, almost no clicks): the solo win rate and the number of tips.
  const solo = await getCivStats("rm_solo").catch(() => null);
  const row = solo?.data.find((d) => d.civilization === civ);
  const values = {
    civ: civLabel(civ, locale as Lang),
    tips: tipsForCiv(civ).played.length,
    wr: row && row.games_count >= MIN_GAMES ? pctFmt(row.win_rate, locale as Lang) : "",
  };
  return seoMetadata({ path, locale, title: t("civ.title", values), description: t(values.wr ? "civ.descriptionWr" : "civ.descriptionTips", values) });
}

/** The band of the sheet: name, the keywords, and the three figures of the season (1v1 win rate, rank among the civilizations, share of games). */
async function CivBand({ slug, keywords }: { slug: string; keywords: string[] }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4CivPage");
  const s = await getCivStats("rm_solo").catch(() => null);
  const ranked = [...(s?.data ?? [])].sort((a, b) => b.win_rate - a.win_rate);
  const i = ranked.findIndex((c) => c.civilization === slug);
  const me = ranked[i];
  return (
    <CivBandView
      slug={slug}
      keywords={keywords}
      stats={me ? [{ value: pctFmt(me.win_rate, lang, 1), label: t("winRate") }, { value: `${i + 1}/${ranked.length}`, label: t("civRank") }, { value: pctFmt(me.pick_rate ?? 0, lang, 1), label: t("pickedIn") }] : undefined}
    />
  );
}

function CivBandView({ slug, keywords, stats }: { slug: string; keywords: string[]; stats?: { value: string; label: string }[] }) {
  const lang = useLocale() as Lang;
  return (
    <PageBand
      tone="aoe4"
      icon={/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */ <img src={flagSrc(slug)} alt="" width={54} height={36} className="h-9 w-[54px] object-cover" />}
      title={civLabel(slug, lang)}
      text={keywords.join(" · ")}
      stats={stats}
    />
  );
}

async function Season({ slug }: { slug: string }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4CivPage");
  const [stats, matchups] = await Promise.all([
    Promise.all(MODES.map((m) => getCivStats(m.id).then((s) => ({ mode: m, s })).catch(() => null))),
    getMatchupStats().catch(() => null),
  ]);
  const rows = stats
    .filter((x): x is NonNullable<typeof x> => !!x)
    .map(({ mode, s }) => {
      const ranked = [...s.data].sort((a, b) => b.win_rate - a.win_rate);
      const i = ranked.findIndex((c) => c.civilization === slug);
      return { mode, patch: s.patch, me: ranked[i], rank: i + 1, of: ranked.length };
    })
    .filter((r) => r.me);
  const solo = rows[0];
  const vs = (matchups?.data ?? []).filter((m) => m.civilization === slug && m.other_civilization !== slug && m.games_count >= MIN_GAMES);
  const best = [...vs].sort((a, b) => b.win_rate - a.win_rate).slice(0, 3);
  const worst = [...vs].sort((a, b) => a.win_rate - b.win_rate).slice(0, 3);

  if (!solo) return <p className="text-muted-foreground">{t("seasonStatsAreNotAvailable")}</p>;
  return (
    <div className="space-y-4">
      <h3 className="text-base">{t("thisSeason")}</h3>
      <div>
        <table className="w-full self-start text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="py-2">{t("mode")}</th>
              <th className="py-2 text-right">{t("wins")}</th>
              <th className="py-2 text-right">{t("rank")}</th>
              <th className="py-2 text-right">{t("games2")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.mode.id} className="border-b border-border">
                <td className="py-2">{t(r.mode.label)}</td>
                <td className={cn("py-2 text-right tabular-nums", r.me.win_rate >= 51 ? "text-success" : r.me.win_rate < 49 ? "text-danger" : "")}>
                  {pctFmt(r.me.win_rate, lang, 1)}
                </td>
                <td className="py-2 text-right tabular-nums">
                  {r.rank}/{r.of}
                </td>
                <td className="py-2 text-right text-muted-foreground tabular-nums">{r.me.games_count.toLocaleString(intlLocale(lang))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {vs.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2">
          <MatchupList title={t("bestMatchups")} items={best} good />
          <MatchupList title={t("toughestMatchups")} items={worst} good={false} />
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {t("data")}{" "}
        <a href="https://aoe4world.com/stats" className="text-brand-text hover:underline">
          aoe4world
        </a>
        {t("patch")}{" "}{solo.patch.split(",").pop()}{t("refreshedEveryFewHoursMatchups")}{" "}{MIN_GAMES} {t("games3")}</p>
    </div>
  );
}

function MatchupList({ title, items, good }: { title: string; items: { other_civilization: string; win_rate: number; games_count: number }[]; good: boolean }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4CivPage");
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <p className={cn("font-semibold", good ? "text-success" : "text-danger")}>{title}</p>
      <BarList
        tone={good ? "good" : "bad"}
        items={items.map((m) => ({
          key: m.other_civilization,
          // eslint-disable-next-line @next/next/no-img-element -- tiny static flag
          icon: <img src={flagSrc(m.other_civilization)} alt="" width={30} height={20} loading="lazy" className="h-5 w-[30px] rounded-[2px] object-cover" />,
          name: <Link href={`${ROOT}/civilisations/${m.other_civilization}`} className="hover:text-brand-text">{t("vs")}{" "}{civLabel(m.other_civilization, lang)}</Link>,
          sub: `${m.games_count.toLocaleString(intlLocale(lang))} ${t("games")}`,
          value: m.win_rate,
          display: pctFmt(m.win_rate, lang, 1),
        }))}
      />
    </div>
  );
}

function Tiles({ items, kind, code }: { items: CatalogItem[]; kind: string; code: string }) {
  const lang = useLocale() as Lang;
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i) => (
        <li key={i.id}>
          <Link href={`${ROOT}/${kind}/${i.id}?civ=${code}`} className="flex h-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 hover:border-brand/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.icon} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate font-medium">{lang === "en" ? i.en : i.fr}</span>
              {(lang === "en" ? i.categoryEn : i.category) && <span className="block truncate text-xs text-muted-foreground">{lang === "en" ? i.categoryEn : i.category}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Content({ slug, guide }: { slug: string; guide: CivGuide }) {
  const t = await getTranslations("Aoe4CivPage");
  const code = guide.code;
  // Units shared only within a civilization and its variants (Mangudai for Mongols and Golden Horde) count as unique.
  const root = guide.variantOf ?? slug;
  const family = new Set(Object.entries(CIV_GUIDE).filter(([s, g]) => s === root || g.variantOf === root).map(([, g]) => g.code));
  const own = (i: CatalogItem) => i.unique || i.civs.every((c) => family.has(c));
  const [units, buildings, techs] = await Promise.all([getCatalog("unites"), getCatalog("batiments"), getTechnologies()]);
  const mine = (i: CatalogItem) => i.civs.includes(code);
  const landmarks = AGES.map((a) => ({ ...a, list: buildings.filter((b) => mine(b) && b.group === `monuments-${a.age}`) })).filter((a) => a.list.length);
  const uniqueUnits = units.filter((u) => mine(u) && own(u));
  const uniqueBuildings = buildings.filter((b) => mine(b) && own(b) && !b.group.startsWith("monuments") && b.group !== "merveilles");
  const uniqueTechs = techs.items.filter((t) => mine(t) && own(t));

  return (
    <>
      {landmarks.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base">{t("landmarks")}</h3>
          <p className="text-sm text-muted-foreground">{t("pickOneOfTwoAt")}</p>
          <div className="space-y-4">
            {landmarks.map((a) => (
              <div key={a.age} className="space-y-2">
                <p className="font-pixel text-xs text-muted-foreground">{t(a.label)}</p>
                <Tiles items={a.list} kind="batiments" code={code} />
              </div>
            ))}
          </div>
        </section>
      )}
      {uniqueUnits.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base">{t("uniqueUnits")}</h3>
          <Tiles items={uniqueUnits} kind="unites" code={code} />
        </section>
      )}
      {uniqueBuildings.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base">{t("uniqueBuildings")}</h3>
          <Tiles items={uniqueBuildings} kind="batiments" code={code} />
        </section>
      )}
      {uniqueTechs.length > 0 && (
        <details className="rounded-xl group border border-border p-4">
          <summary className="cursor-pointer font-medium">
            {t("civilizationSpecificTechnologies")}{" "}<span className="text-muted-foreground tabular-nums">({uniqueTechs.length})</span>
          </summary>
          <div className="mt-3">
            <Tiles items={uniqueTechs} kind="technologies" code={code} />
          </div>
        </details>
      )}
    </>
  );
}


const SECTIONS = [
  { id: "en-bref", label: "navOverview" },
  { id: "builds", label: "navBuilds" },
  { id: "conseils", label: "navTips" },
  { id: "matchups", label: "navMatchups" },
  { id: "jouer-contre", label: "navCounter" },
  { id: "videos", label: "navVideos" },
  { id: "encyclopedie", label: "navEncyclopedia" },
] as const;

/** The page's sections, one tap away: a row that stays under the site header and scrolls sideways on phones. */
function SectionNav({ hide }: { hide: string[] }) {
  const t = useTranslations("Aoe4CivPage");
  return (
    <nav aria-label={t("sectionsOfThePage")} className="sticky top-[var(--page-bar-top)] z-10 -mx-4 border-b border-border bg-background/95 px-4">
      <ul className="flex gap-1 overflow-x-auto py-1 [scrollbar-width:none]">
        {SECTIONS.filter((s) => !hide.includes(s.id)).map((s) => (
          <li key={s.id} className="shrink-0">
            <a href={`#${s.id}`} className="flex min-h-11 items-center border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:border-current hover:text-foreground md:min-h-9">
              {t(s.label)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function Builds({ slug }: { slug: string }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4CivPage");
  const code = civCodeFromSlug(slug);
  if (!code) return null;
  const builds = (await listBuildsWide(code).catch(() => [])).slice(0, 4);
  if (!builds.length) return <p className="text-sm text-muted-foreground">{t("noBuilds")}</p>;
  return (
    <>
      <ul className="grid gap-2 sm:grid-cols-2">
        {builds.map((b) => (
          <li key={b.id}>
            <Link href={`/aoe4/builds/${b.id}`} className="flex h-full min-h-11 flex-col justify-center gap-1 rounded-xl border border-border bg-card p-3 hover:border-brand/60">
              <span className="font-medium leading-snug">{b.title}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Eye className="size-3.5" aria-hidden />
                {b.views.toLocaleString(intlLocale(lang))}
                {(b.creatorName ?? b.author) && <span className="truncate"> · {b.creatorName ?? b.author}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap justify-between gap-2 text-sm">
        <Link href={`/aoe4/builds?civ=${code}`} className="font-medium text-brand-text hover:underline">
          {t("allBuilds", { civ: civLabel(slug, lang) })}
        </Link>
        <span className="text-xs text-muted-foreground">
          {t("buildsFrom")}{" "}
          <a href="https://aoe4guides.com" className="text-brand-text hover:underline">
            aoe4guides.com
          </a>
        </span>
      </p>
    </>
  );
}

/** Matchups with tips, with the ranked 1v1 win rate of each when aoe4world has enough games. */
/** A first batch that shows every age (6 tips each, in the data's order): the rest comes on demand (the page weighed 2.3 MB). */
function firstTips<T extends { ages: number[] }>(all: T[]): T[] {
  const taken = new Map<number, number>();
  return all.filter((t) => {
    const k = t.ages[0] ?? 0;
    const n = taken.get(k) ?? 0;
    if (n >= 6) return false;
    taken.set(k, n + 1);
    return true;
  });
}

/** The civilizations you can filter "Jouer contre" by, with their tip counts, computed on the server so the page need not ship every tip. */
function facedOptions(faced: { civs: string[] }[]): { civ: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of faced) for (const c of t.civs) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([civ, count]) => ({ civ, count }));
}

async function Matchups({ slug, matchups }: { slug: string; matchups: ReturnType<typeof civMatchupTips> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4CivPage");
  const [labels, stats] = await Promise.all([tipLabels(lang), getMatchupStats().catch(() => null)]);
  const rate = (other: string) => {
    const m = stats?.data.find((x) => x.civilization === slug && x.other_civilization === other && x.games_count >= MIN_GAMES);
    return m ? pctFmt(m.win_rate, lang, 1) : undefined;
  };
  return (
    <CivMatchups
      matchups={matchups.map((m, i) =>
        i === 0
          ? { civ: m.civ, withMe: m.withMe.map((x) => tipView(x, lang, slug)), general: m.general.map((x) => tipView(x, lang)), winRate: rate(m.civ) }
          : { civ: m.civ, withMe: [], general: [], count: m.withMe.length + m.general.length, lazy: true, winRate: rate(m.civ) },
      )}
      source={{ civ: slug, lang }}
      labels={labels}
      text={{ pick: t("pickOpponent"), withMe: t("withMe"), general: t.raw("generalVs") as string, winRate: t.raw("matchupWinRate") as string }}
    />
  );
}

export default async function CivPage({ params }: PageProps<"/[locale]/aoe4/encyclopedie/civilisations/[civ]">) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4CivPage");
  const { civ: slug } = await params;
  if (!isCivSlug(slug)) notFound();
  const guide = civGuide(slug, lang);
  const guides = civCodeFromSlug(slug);
  const variants = Object.entries(CIV_GUIDE).filter(([, g]) => g.variantOf === slug);
  const name = civLabel(slug, lang);
  const tips = tipsForCiv(slug);
  const videos = civVideos(slug);
  const matchups = civMatchupTips(slug);
  const labels = await tipLabels(lang);

  return (
    <article className="space-y-8">
      <Link href={`${ROOT}#civilisations`} className="inline-block text-sm text-muted-foreground hover:text-foreground">
        {t("civilizations")}</Link>
      <Suspense fallback={<CivBandView slug={slug} keywords={guide.keywords} />}>
        <CivBand slug={slug} keywords={guide.keywords} />
      </Suspense>
      <header className="space-y-3">
        {(guide.variantOf || variants.length > 0) && (
          <p className="text-sm text-muted-foreground">
            {guide.variantOf ? (
              <>
                {t("variantOf")}{" "}
                <Link href={`${ROOT}/civilisations/${guide.variantOf}`} className="text-brand-text hover:underline">
                  {civLabel(guide.variantOf, lang)}
                </Link>
                .
              </>
            ) : (
              <>
                {variants.length > 1 ? "Variantes" : "Variante"} :{" "}
                {variants.map(([s], i) => (
                  <span key={s}>
                    <Link href={`${ROOT}/civilisations/${s}`} className="text-brand-text hover:underline">
                      {civLabel(s, lang)}
                    </Link>
                    {i < variants.length - 1 ? ", " : "."}
                  </span>
                ))}
              </>
            )}
          </p>
        )}
        {guide.description && <FoldedIntro label={`${t("storyTitle", { civ: civLabel(slug, lang) })} · ${t("read")}`}><p className="max-w-3xl leading-relaxed">{guide.description}</p></FoldedIntro>}
        <nav className="flex flex-wrap gap-2 text-sm">
          <Link href={`${ROOT}/unites?civ=${guide.code}`} className="rounded-lg border border-border px-3 py-1.5 hover:border-brand/60">
            {t("units")}</Link>
          <Link href={`${ROOT}/batiments?civ=${guide.code}`} className="rounded-lg border border-border px-3 py-1.5 hover:border-brand/60">
            {t("buildings")}</Link>
          <Link href={`${ROOT}/technologies?civ=${guide.code}`} className="rounded-lg border border-border px-3 py-1.5 hover:border-brand/60">
            {t("technologies")}</Link>
        </nav>
      </header>

      <SectionNav hide={[...(tips.played.length ? [] : ["conseils"]), ...(matchups.length ? [] : ["matchups"]), ...(tips.faced.length ? [] : ["jouer-contre"]), ...(videos.length ? [] : ["videos"]), ...(guides ? [] : ["builds"])]} />

      <section id="en-bref" aria-labelledby="en-bref-titre" className="scroll-mt-[calc(var(--page-bar-top)+4rem)] space-y-4">
        <SectionTitle id="en-bref-titre">{t("navOverview")}</SectionTitle>
        <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingStats")}</p>}>
          <Season slug={slug} />
        </Suspense>
      </section>

      {guides && (
        <section id="builds" aria-labelledby="builds-titre" className="scroll-mt-[calc(var(--page-bar-top)+4rem)] space-y-3">
          <SectionTitle id="builds-titre">{t("buildsTitle", { civ: name })}</SectionTitle>
          <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
            <Builds slug={slug} />
          </Suspense>
        </section>
      )}

      {tips.played.length > 0 && (
        <details id="conseils" className="group scroll-mt-[calc(var(--page-bar-top)+4rem)]">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 border-b border-border pb-2 [&::-webkit-details-marker]:hidden">
            <SectionTitle id="conseils-titre">{t("tipsTitle", { civ: name })}</SectionTitle>
            <ChevronDown aria-hidden className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 pt-3">
          <p className="max-w-3xl text-sm text-muted-foreground">
            {t("tipsIntro", { n: tips.played.length })}{" "}
            <Link href="/aoe4/encyclopedie/conseils" className="text-brand-text hover:underline">
              {t("basicsLink")}
            </Link>
          </p>
          <TipsBrowser
            tips={firstTips(tips.played).map((x) => tipView(x, lang, slug))}
            modes={["age", "unit", "theme"]}
            labels={labels}
            lazy={{ url: `/api/aoe4/civ-tips?${new URLSearchParams({ civ: slug, lang })}`, total: tips.played.length }}
          />
          </div>
        </details>
      )}

      {matchups.length > 0 && (
        <details id="matchups" className="group scroll-mt-[calc(var(--page-bar-top)+4rem)]">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 border-b border-border pb-2 [&::-webkit-details-marker]:hidden">
            <SectionTitle id="matchups-titre">{t("matchupsTitle", { civ: name })}</SectionTitle>
            <ChevronDown aria-hidden className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 pt-3">
          <p className="max-w-3xl text-sm text-muted-foreground">{t("matchupsIntro")}</p>
          <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
            <Matchups slug={slug} matchups={matchups} />
          </Suspense>
          </div>
        </details>
      )}

      {tips.faced.length > 0 && (
        <details id="jouer-contre" className="group scroll-mt-[calc(var(--page-bar-top)+4rem)]">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 border-b border-border pb-2 [&::-webkit-details-marker]:hidden">
            <SectionTitle id="jouer-contre-titre">{t("counterTitle", { civ: name })}</SectionTitle>
            <ChevronDown aria-hidden className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 pt-3">
          <p className="max-w-3xl text-sm text-muted-foreground">{t("counterIntro", { n: tips.faced.length, civ: name })}</p>
          <CounterTips
            tips={firstTips(tips.faced).map((x) => ({ ...tipView(x, lang), vs: [] }))}
            options={facedOptions(tips.faced)}
            lazy={{ url: `/api/aoe4/civ-tips?${new URLSearchParams({ civ: slug, lang, part: "faced" })}`, total: tips.faced.length }}
            labels={labels}
            pickLabel={t("counterPick")}
          />
          </div>
        </details>
      )}

      {videos.length > 0 && (
        <details id="videos" className="group scroll-mt-[calc(var(--page-bar-top)+4rem)]">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 border-b border-border pb-2 [&::-webkit-details-marker]:hidden">
            <SectionTitle id="videos-titre">{t("videosTitle", { civ: name })}</SectionTitle>
            <ChevronDown aria-hidden className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 pt-3">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((v) => (
              <li key={v.id} className="space-y-1.5">
                <YouTubeEmbed id={v.id} title={`${name} · ${v.channel}`} playLabel={t("play")} />
                <p className="text-sm">
                  {v.channel}{" "}<span className="text-muted-foreground">· {t("videoTips", { n: v.tips })}</span>
                </p>
              </li>
            ))}
          </ul>
          </div>
        </details>
      )}

      <details id="encyclopedie" className="group scroll-mt-[calc(var(--page-bar-top)+4rem)]">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 border-b border-border pb-2 [&::-webkit-details-marker]:hidden">
          <SectionTitle id="encyclopedie-titre">{t("navEncyclopedia")}</SectionTitle>
          <ChevronDown aria-hidden className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-8 pt-3">
      {guide.bonuses.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base">{t("civilizationBonuses")}</h3>
          <ul className="max-w-3xl list-disc space-y-1.5 pl-5 leading-relaxed marker:text-brand">
            {guide.bonuses.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </section>
      )}

      {guide.features.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base">{t("quirks")}</h3>
          <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {guide.features.map((f) => (
              <div key={f.title}>
                <dt className="font-medium">{f.title}</dt>
                <dd className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{f.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Content slug={slug} guide={guide} />
      </Suspense>

        </div>
      </details>

      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        {t("officialGameTextsInFrench")}</p>
      <SubjectBackdrop src={flagSrc(slug)} />
    </article>
  );
}
