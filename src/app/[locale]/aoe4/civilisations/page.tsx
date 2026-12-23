import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { LevelFilter } from "@/games/aoe4/components/level-filter";
import { LocalCombobox } from "@/components/common/local-combobox";
import { Suspense } from "react";
import { getMapStats } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { civStatsFrom } from "@/games/aoe4/aoe4world/cumulative";
import { cumulativeFilter, MIN_GAMES, modeOptionLabel, RANKED_MODES, tierList } from "@/games/aoe4/aoe4world/stats";
import { mapKind, mapName, type MapKind } from "@/games/aoe4/maps/maps";

const KINDS: MapKind[] = ["land", "hybrid", "water"];
import { getLocale, getTranslations } from "next-intl/server";
import { intlLocale, pct, type Lang } from "@/i18n/format";
import type { Metadata } from "next";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { PageBand } from "@/components/common/page-band";
import { TierBlock, TierCard } from "@/components/common/tier-block";
import { TierSourceTabs } from "@/games/aoe4/components/tier-source-tabs";

export const generateMetadata = (): Promise<Metadata> => seoPage("civs", PATH);

type Search = { mode?: string; elo?: string; rang?: string; carte?: string; type?: string };
const PATH = "/aoe4/civilisations";

const TIER_TEXT = { S: "tierS", A: "tierA", B: "tierB", C: "tierC", D: "tierD" } as const;

async function Stats({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Civs");
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const modes = RANKED_MODES();
  const mode = modes.some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const level = cumulativeFilter(mode, sp);
  // Map list: one range is exact; for "Silver and above" (two ranges added up) it counts every level.
  const mapsData = await getMapStats(mode, { rating: level.ratings.length === 1 ? level.ratings[0] : undefined });
  // One menu for the map: "t-land" is a type of maps, a number is one map.
  const pickedKind = sp.carte?.startsWith("t-") ? sp.carte.slice(2) : sp.type;
  const kind = KINDS.includes(pickedKind as MapKind) ? (pickedKind as MapKind) : undefined;
  const maps = [...mapsData.data].sort((a, b) => b.games_count - a.games_count);
  const mapId = maps.find((m) => String(m.map_id) === sp.carte)?.map_id;
  const kindMaps = maps.filter((m) => !kind || mapKind(m.map, m.map_id) === kind);
  // One map, every map of one type (Martin, 14/12: "terrestres, hybrides et eau, comme pour Joueurs pro"), or all.
  const stats = await civStatsFrom(mode, level.level, mapId ?? (kind ? kindMaps.map((m) => m.map_id) : undefined));
  const { tiers, tooFew } = tierList(stats.data);
  const total = stats.data.reduce((s, c) => s + c.games_count, 0);
  const base = { mode: mode === "rm_solo" ? undefined : mode, rang: level.value, carte: mapId ? String(mapId) : kind ? `t-${kind}` : undefined };
  const tp = await getTranslations("ProTier");

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <TierSourceTabs current="ladder" />
        <FilterLinks
          menu
          label={t("mode")}
          current={mode}
          items={modes.map((m) => ({ value: m.id, label: modeOptionLabel(m, lang), href: withParams(PATH, base, { mode: m.id === "rm_solo" ? undefined : m.id, carte: undefined }) }))}
        />
        <LevelFilter menu level={level.level} lang={lang} label={t("rank")} href={(v) => withParams(PATH, base, { rang: v })} />
        <form action={PATH} className="flex items-center gap-2">
          {base.mode && <input type="hidden" name="mode" value={base.mode} />}
          {level.value && <input type="hidden" name="rang" value={level.value} />}
          <LocalCombobox
            name="carte"
            submitOnPick
            defaultValue={mapId ? String(mapId) : kind ? `t-${kind}` : ""}
            label={t("map")}
            options={[
              { value: "", label: t("allMaps") },
              ...KINDS.map((k) => ({ value: `t-${k}`, label: tp(`kind.${k}`) })),
              ...maps.map((m) => ({ value: String(m.map_id), label: mapName(m.map, lang), detail: t("mapGamesCount", { count: nf.format(m.games_count) }) })),
            ]}
            className="w-56"
            inputClassName="h-10 rounded-full border border-border bg-card px-3 text-base sm:text-sm"
          />
          <noscript><button className="h-10 rounded-full border border-border px-4 text-sm hover:bg-muted">{t("show")}</button></noscript>
        </form>
      </div>

      <dl className="flex flex-wrap gap-2" title={t("rule", { min: MIN_GAMES })}>
        <div className="rounded-xl border border-border bg-card px-4 py-2">
          <dd className="font-mono text-lg font-bold tabular-nums">{nf.format(total)}</dd>
          <dt className="text-xs text-muted-foreground">{t("totalGames")}</dt>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-2">
          <dd className="font-mono text-lg font-bold tabular-nums">{stats.patch.split(",").pop() ?? ""}</dd>
          <dt className="text-xs text-muted-foreground">{t("patchLabel")}</dt>
        </div>
      </dl>

      <div className="space-y-4">
        {tiers.map(({ tier, civs }) => (
          <TierBlock key={tier} tier={tier} label={t(TIER_TEXT[tier])} empty={t("noCiv")}>
            {civs.length > 0 &&
              civs.map((c) => (
                <TierCard
                  key={c.civilization}
                  title={t("games", { count: nf.format(c.games_count) })}
                  // eslint-disable-next-line @next/next/no-img-element -- tiny static flag
                  icon={<img src={flagSrc(c.civilization)} alt="" width={30} height={20} loading="lazy" className="h-5 w-[30px] rounded-[2px] object-cover" />}
                  name={
                    <Link href={`/aoe4/encyclopedie/civilisations/${c.civilization}`} className="hover:text-brand-text" title={t("seeCivPage")}>
                      {civLabel(c.civilization, lang)}
                    </Link>
                  }
                  sub={c.pick_rate !== undefined ? t("picked", { rate: pct(c.pick_rate, lang) }) : undefined}
                  figure={pct(c.win_rate, lang)}
                />
              ))}
          </TierBlock>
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
      <PageBand tone="aoe4" title={t("title")} text={t("bandText")} />
      <Suspense fallback={<div aria-busy className="min-h-[60svh]" />}>
        <Stats searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
