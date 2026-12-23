import { Link } from "@/i18n/navigation";
import { PageBand } from "@/components/common/page-band";
import { autoSeo } from "@/core/site/seo";
import { Map as MapIcon } from "lucide-react";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { getMapCivStats, getMapStats } from "@/games/aoe4/aoe4world/client";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import type { CivStat } from "@/games/aoe4/aoe4world/types";
import { MIN_GAMES, RANKED_MODES } from "@/games/aoe4/aoe4world/stats";
import { mapName, mapSheet } from "@/games/aoe4/maps/maps";
import { ALL_MAPS as EVERY_MAP } from "@/games/aoe4/maps/all-maps";
/** The maps still in the game's choices. */
const ALL_MAPS = EVERY_MAP.filter((m) => !m.retired);
import { rankedMaps } from "@/games/aoe4/draft/pools";
import { mapImage } from "@/games/aoe4/maps/map-images";
import { MapSheetView, MapTags } from "@/games/aoe4/maps/map-sheet-view";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { num, pct, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

type Search = { mode?: string; carte?: string; type?: string };
const ALL = "toutes";
const KINDS = ["land", "hybrid", "water"] as const;
type T = Awaited<ReturnType<typeof getTranslations<"Aoe4Maps">>>;
const PATH = "/aoe4/outils/cartes";

export async function generateMetadata() {
  const t = await getTranslations("Aoe4Maps");
  return autoSeo("/aoe4/outils/cartes", `${t("title")} AoE IV`);
}

function Col({ title, rows, lang }: { title: string; rows: CivStat[]; lang: Lang }) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{title}</p>
      {rows.map((c) => (
        <p key={c.civilization} className="flex justify-between gap-3 text-sm">
          <span>{civLabel(c.civilization, lang)}</span>
          <span className={cn("tabular-nums", c.win_rate >= 50 ? "text-success" : "text-danger")}>{pct(c.win_rate, lang)}</span>
        </p>
      ))}
    </div>
  );
}

async function MapCivs({ t, mode, mapId, lang }: { t: T; mode: string; mapId: number; lang: Lang }) {
  const stats = await getMapCivStats(mode, mapId);
  const ranked = stats.data.filter((c) => c.games_count >= MIN_GAMES).sort((a, b) => b.win_rate - a.win_rate);
  if (!ranked.length) return <p className="text-sm text-muted-foreground">{t("notEnough")}</p>;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Col title={t("winMost")} rows={ranked.slice(0, 5)} lang={lang} />
      <Col title={t("loseMost")} rows={ranked.slice(-5).reverse()} lang={lang} />
    </div>
  );
}

/** The mode tabs, with "All maps" last. */
function ModeTabs({ t, current, lang }: { t: T; current: string; lang: Lang }) {
  return (
    <FilterLinks
      label={t("mode")}
      current={current}
      items={[
        ...RANKED_MODES().map((m) => ({
          value: m.id,
          label: lang === "en" ? m.labelEn : m.label,
          href: withParams(PATH, {}, { mode: m.id === "rm_solo" ? undefined : m.id }),
        })),
        { value: ALL, label: t("allMaps"), href: withParams(PATH, {}, { mode: ALL }) },
      ]}
    />
  );
}

/**
 * Every map of the game (Martin, 22/12: "actualise la partie Cartes"), with the thumbnails of the game's map list, a filter
 * by type, and the sheet of the chosen map when it has one. No call to aoe4world but the ranked pool (cached).
 */
async function AllMaps({ t, sp, lang }: { t: T; sp: Search; lang: Lang }) {
  const kind = KINDS.find((k) => k === sp.type);
  const ranked = new Set(await rankedMaps());
  const shown = ALL_MAPS.filter((m) => !kind || m.kind === kind);
  const open = ALL_MAPS.find((m) => String(m.id) === sp.carte);
  const sheet = open ? mapSheet(open.id) ?? mapSheet(open.en) : null;
  const href = (extra: Record<string, string | undefined>) => withParams(PATH, { mode: ALL }, { type: kind, ...extra });
  return (
    <>
      <ModeTabs t={t} current={ALL} lang={lang} />
      <p className="text-sm text-muted-foreground">{t("allMapsLead", { count: ALL_MAPS.length })}</p>
      <FilterLinks
        label={t("allKinds")}
        current={kind ?? "all"}
        items={[
          { value: "all", label: `${t("allKinds")} (${ALL_MAPS.length})`, href: withParams(PATH, { mode: ALL }, {}) },
          ...KINDS.map((k) => ({ value: k, label: `${t("kindPlural", { kind: k })} (${ALL_MAPS.filter((m) => m.kind === k).length})`, href: withParams(PATH, { mode: ALL }, { type: k }) })),
        ]}
      />
      {open ? (
        <Card size="sm" id="fiche" className="scroll-mt-32 border-brand">
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              {mapImage(open.slug) ? (
                // eslint-disable-next-line @next/next/no-img-element -- 220 px WebP thumbnail
                <img src={mapImage(open.slug)!} alt="" width={160} height={160} className="size-32 shrink-0 rounded-md object-cover sm:size-40" />
              ) : null}
              <div className="min-w-0 space-y-1">
                <h2 className="text-xl font-semibold">{lang === "fr" ? open.fr : open.en}</h2>
                <p className="text-sm text-muted-foreground">{t("kind", { kind: open.kind })}{ranked.has(open.slug) ? ` · ${t("inRanked")}` : ""}</p>
                <Link href={href({})} className="text-sm text-brand-text hover:underline">{t("closeSheet")}</Link>
              </div>
            </div>
            {sheet ? <MapSheetView t={t} map={sheet} lang={lang} /> : <p className="text-sm text-muted-foreground">{t("noSheet")}</p>}
          </CardContent>
        </Card>
      ) : null}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
        {shown.map((m) => {
          const image = mapImage(m.slug);
          return (
            <li key={m.slug}>
              <Link
                href={`${href({ carte: String(m.id) })}#fiche`}
                aria-current={open?.slug === m.slug ? "true" : undefined}
                className={cn("relative block overflow-hidden rounded-lg border bg-muted/30 transition-colors hover:border-info", open?.slug === m.slug ? "border-brand" : "border-border")}
              >
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 220 px WebP thumbnails
                  <img src={image} alt="" loading="lazy" width={220} height={220} className="aspect-square w-full object-cover" />
                ) : (
                  <span aria-hidden className="grid aspect-square w-full place-items-center bg-info-surface text-info-text">
                    <MapIcon className="size-8" />
                  </span>
                )}
                {ranked.has(m.slug) ? <span className="absolute left-1 top-1 rounded bg-brand/90 px-1.5 text-xs font-semibold text-on-brand">{t("inRanked")}</span> : null}
                <span className="block px-1.5 py-1 text-center text-xs leading-tight font-medium break-words">{lang === "fr" ? m.fr : m.en}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

async function Maps({ searchParams }: { searchParams: Promise<Search> }) {
  const lang: Lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Maps");
  const sp = await searchParams;
  if (sp.mode === ALL) return <AllMaps t={t} sp={sp} lang={lang} />;
  const mode = RANKED_MODES().some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const data = await getMapStats(mode);
  const total = data.data.reduce((s, m) => s + m.games_count, 0);
  // Event and custom maps with a handful of games are left out.
  const maps = data.data.filter((m) => m.games_count >= MIN_GAMES).sort((a, b) => b.games_count - a.games_count);
  const open = maps.find((m) => String(m.map_id) === sp.carte);
  const base = { mode: mode === "rm_solo" ? undefined : mode };

  return (
    <>
      <ModeTabs t={t} current={mode} lang={lang} />
      <p className="text-sm text-muted-foreground">{t("analysed", { games: num(total, lang), patch: data.patch.split(",").pop() ?? "" })}</p>
      <ul className="space-y-2">
        {maps.map((m) => {
          const isOpen = open?.map_id === m.map_id;
          const sheet = mapSheet(m.map_id) ?? mapSheet(m.map);
          const image = mapImage(m.map_id) ?? mapImage(sheet?.slug ?? m.map);
          return (
            <li key={m.map_id} id={`carte-${m.map_id}`} className="scroll-mt-32">
              <Card size="sm" className={cn(isOpen && "border-brand")}>
                <CardContent className="space-y-3">
                  <Link
                    href={`${withParams(PATH, base, { carte: isOpen ? undefined : String(m.map_id) })}${isOpen ? "" : `#carte-${m.map_id}`}`}
                    aria-expanded={isOpen}
                    className="block space-y-2 hover:text-brand-text"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <span className="flex items-center gap-3">
                        {image ? (
                          // Map thumbnail from the game's map list, or the wiki icon (see map-images.ts).
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={image}
                            alt=""
                            width={isOpen ? 160 : 56}
                            height={isOpen ? 160 : 56}
                            loading="lazy"
                            className={cn("shrink-0 rounded-md object-cover", isOpen ? "size-32 sm:size-40" : "size-14")}
                          />
                        ) : (
                          // Same tile for the maps without an illustration, so the list looks the same everywhere.
                          <span
                            aria-hidden
                            className={cn("grid shrink-0 place-items-center rounded-md border border-border bg-info-surface text-info-text", isOpen ? "size-32 sm:size-40" : "size-14")}
                          >
                            <MapIcon className={isOpen ? "size-12" : "size-6"} />
                          </span>
                        )}
                        <span className="font-medium">{mapName(m.map, lang)}</span>
                      </span>
                      <span className="flex flex-wrap gap-x-4 text-xs text-muted-foreground tabular-nums">
                        <span>{t("share", { value: pct((m.games_count / total) * 100, lang) })}</span>
                        {m.duration_median && <span>{t("median", { value: formatTime(m.duration_median, lang) })}</span>}
                        {m.highest_win_rate_civilization && <span>{t("bestCiv", { civ: civLabel(m.highest_win_rate_civilization, lang) })}</span>}
                      </span>
                    </span>
                    {sheet && !isOpen && <MapTags t={t} map={sheet} />}
                  </Link>
                  {isOpen && (
                    <>
                      {sheet ? <MapSheetView t={t} map={sheet} lang={lang} /> : <p className="text-sm text-muted-foreground">{t("noSheet")}</p>}
                      <Suspense fallback={<p className="text-sm text-muted-foreground">{t("detailLoading")}</p>}>
                        <MapCivs t={t} mode={mode} mapId={m.map_id} lang={lang} />
                      </Suspense>
                      <Link
                        href={withParams("/aoe4/civilisations", {}, { mode: base.mode, carte: String(m.map_id) })}
                        className="inline-block text-sm text-brand-text hover:underline"
                      >
                        {t("tierList", { map: mapName(m.map, lang) })}
                      </Link>
                    </>
                  )}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default async function MapsPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/cartes">) {
  const t = await getTranslations("Aoe4Maps");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="max-w-3xl text-muted-foreground">{t("intro")}</p>
      <p className="text-xs text-muted-foreground">{t("imagesSource")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Maps searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
