import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { LevelFilter } from "@/games/aoe4/components/level-filter";
import { LocalCombobox } from "@/components/common/local-combobox";
import { Suspense } from "react";
import { getCivStats, getMapCivStats, getMapStats } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { civStatsFrom } from "@/games/aoe4/aoe4world/cumulative";
import { cumulativeFilter, MIN_GAMES, modeOptionLabel, STATS_MODES, tierList, type Tier } from "@/games/aoe4/aoe4world/stats";
import { getLocale, getTranslations } from "next-intl/server";
import { intlLocale, pct, type Lang } from "@/i18n/format";
import type { Metadata } from "next";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { TierSourceTabs } from "@/games/aoe4/components/tier-source-tabs";

export const generateMetadata = (): Promise<Metadata> => seoPage("civs", PATH);

type Search = { mode?: string; elo?: string; rang?: string; carte?: string };
const PATH = "/aoe4/civilisations";

const TIER_STYLE: Record<Tier, string> = {
  S: "bg-brand text-on-brand",
  A: "bg-mustard text-on-brand",
  B: "bg-teal text-on-brand",
  C: "bg-secondary text-foreground",
  D: "bg-muted text-muted-foreground",
};
const TIER_TEXT = { S: "tierS", A: "tierA", B: "tierB", C: "tierC", D: "tierD" } as const;

async function Stats({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Civs");
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const mode = STATS_MODES.some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const level = cumulativeFilter(mode, sp);
  // Map list: one range is exact; for "Silver and above" (two ranges added up) it counts every level.
  const mapsData = await getMapStats(mode, { rating: level.ratings.length === 1 ? level.ratings[0] : undefined });
  const maps = [...mapsData.data].sort((a, b) => b.games_count - a.games_count);
  const mapId = maps.find((m) => String(m.map_id) === sp.carte)?.map_id;
  const stats = level.cumulative ? await civStatsFrom(mode, level.value, mapId) : mapId ? await getMapCivStats(mode, mapId, { rating: level.ratings[0] }) : await getCivStats(mode, { rating: level.ratings[0] });
  const { tiers, tooFew } = tierList(stats.data);
  const total = stats.data.reduce((s, c) => s + c.games_count, 0);
  const base = { mode: mode === "rm_solo" ? undefined : mode, [level.param]: level.value, carte: mapId ? String(mapId) : undefined };

  return (
    <>
      <div className="space-y-2">
        <FilterLinks
          label={t("mode")}
          current={mode}
          items={STATS_MODES.map((m) => ({
            value: m.id,
            label: modeOptionLabel(m, lang),
            // Ranked modes share the leagues; quick match has Elo brackets instead: keep the league between ranked modes.
            href: withParams(PATH, {}, { mode: m.id === "rm_solo" ? undefined : m.id, carte: base.carte, rang: m.ranked && level.ranks ? level.value : undefined }),
          }))}
        />
        <LevelFilter filter={level} path={PATH} base={base} lang={lang} plus={(r) => t("plus", { rank: r })} labels={{ rank: t("rank"), allRanks: t("allRanksPlus"), elo: t("elo"), allElo: t("allElo") }} />
        <form action={PATH} className="flex flex-wrap items-center gap-2">
          {base.mode && <input type="hidden" name="mode" value={base.mode} />}
          {level.value && <input type="hidden" name={level.param} value={level.value} />}
          <span className="text-sm text-muted-foreground">
            {t("map")}
          </span>
          <LocalCombobox
            name="carte"
            submitOnPick
            defaultValue={mapId ? String(mapId) : ""}
            label={t("map")}
            options={[
              { value: "", label: t("allMaps") },
              ...maps.map((m) => ({ value: String(m.map_id), label: m.map, detail: t("mapGamesCount", { count: nf.format(m.games_count) }) })),
            ]}
            className="w-64"
            inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
          />
          <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">{t("show")}</button>
        </form>
      </div>

      <p className="text-xs text-muted-foreground" title={t("rule", { min: MIN_GAMES })}>
        {t("intro", { count: nf.format(total), patch: stats.patch.split(",").pop() ?? "" })}
      </p>

      <div className="space-y-3">
        {tiers.map(({ tier, civs }, i) => (
          // The top tier carries the logo's stacked shadow: the one highlighted block of the page.
          <Card key={tier} size="sm" className={i === 0 ? "shadow-stack mr-2.5 mb-5" : undefined}>
            <CardContent className="flex gap-4">
              <div className="flex w-14 shrink-0 flex-col items-center gap-1">
                <span className={cn("flex size-10 items-center justify-center rounded-md text-lg font-bold", TIER_STYLE[tier])}>
                  {tier}
                </span>
                <span className="text-center text-[10px] leading-tight text-muted-foreground">{t(TIER_TEXT[tier])}</span>
              </div>
              {civs.length === 0 ? (
                <p className="self-center text-sm text-muted-foreground">{t("noCiv")}</p>
              ) : (
                <ul className="grid flex-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                  {civs.map((c) => {
                    const code = civCodeFromSlug(c.civilization);
                    return (
                      <li key={c.civilization} className="flex items-center justify-between gap-3 py-1 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          {/* Flag on every screen size, as on the AoE IV home tier list. */}
                          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                          <img src={flagSrc(c.civilization)} alt="" width={30} height={20} loading="lazy" className="h-5 w-[30px] shrink-0 rounded-[2px] object-cover" />
                          {code ? (
                          <Link href={`/aoe4/builds?civ=${code}`} className="font-medium hover:text-brand-text" title={t("seeBuilds")}>
                            {civLabel(c.civilization, lang)}
                          </Link>
                        ) : (
                          <span className="font-medium">{civLabel(c.civilization, lang)}</span>
                        )}
                        </span>
                        <span className="flex gap-3 text-xs text-muted-foreground tabular-nums">
                          <span className="font-medium text-foreground">{pct(c.win_rate, lang)}</span>
                          {c.pick_rate !== undefined && <span>{t("picked", { rate: pct(c.pick_rate, lang) })}</span>}
                          <span className="hidden sm:inline">{t("games", { count: nf.format(c.games_count) })}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {tooFew.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {t("tooFew", { list: tooFew.map((c) => civLabel(c.civilization, lang)).join(", ") })}
        </p>
      )}
    </>
  );
}

export default async function CivsPage({ searchParams }: PageProps<"/[locale]/aoe4/civilisations">) {
  const t = await getTranslations("Aoe4Civs");
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <TierSourceTabs current="ladder" />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Stats searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
