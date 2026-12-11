import { cacheLife } from "next/cache";
import { DDRAGON, ddragonLocale, getVersion, patchName } from "@/games/lol/data/ddragon";
import type { Lang } from "@/i18n/format";
import { cdItems, enrichItems, type TftItemFull } from "./items";
import { setFile, type ChampionDetail, type NameMap, type TraitInfo } from "./set";

// Teamfight Tactics: champions, traits, items and augments of the current set, in the visitor's language,
// from Data Dragon (Riot's public files, no key). The set rotates every few months: nothing here names a set,
// it is read from the files ("DA_19_Ahri" → set 19).

type Raw<T> = { data: Record<string, T> };
type RawChampion = { id: string; name: string; cost: number; image: { full: string; icon?: string } };
type RawTrait = { id: string; name: string; image: { full: string } };
type RawItem = { id: string; name: string; image: { full: string } };
type RawAugment = { id: string; name: string; description: string; image: { full: string } };

export type TftChampion = {
  id: string;
  name: string;
  cost: number;
  icon: string;
  /** Wide art of the champion (Data Dragon splash). */
  splash: string;
  /** Id of the trait only this champion has, when it has one ("DA_Alistar19_UniqueTrait"). */
  uniqueTrait?: string;
};
export type TftTrait = { id: string; name: string; icon: string };
export type TftItem = { id: string; name: string; icon: string };
export type TftAugment = { id: string; name: string; description: string; icon: string };

export type TftData = {
  version: string;
  patch: string;
  /** Set number read from the champion ids, or null. */
  set: number | null;
  champions: TftChampion[];
  traits: TftTrait[];
  items: TftItemFull[];
  augments: TftAugment[];
  /** Traits, ability and stats by champion name: only once CommunityDragon publishes the set (see scripts/tft-cdragon.mjs). */
  details: Record<string, ChampionDetail>;
  traitInfo: Record<string, TraitInfo>;
  /** Where details and traitInfo come from: null when the set is not published anywhere yet. */
  detailsSource: "communitydragon" | "wiki" | null;
};

const img = (version: string, group: string, file: string) => `${DDRAGON}/cdn/${version}/img/${group}/${file}`;

async function file<T>(version: string, lang: Lang, name: string): Promise<Raw<T> | null> {
  try {
    const res = await fetch(`${DDRAGON}/cdn/${version}/data/${ddragonLocale(lang)}/${name}.json`, { cache: "no-store", headers: { "User-Agent": "1DIFF (site non commercial)" } });
    return res.ok ? ((await res.json()) as Raw<T>) : null;
  } catch {
    return null;
  }
}

/** Riot's descriptions hold tags like <rules>…</> and line breaks: plain text for a list. */
export function cleanText(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .replace(/ /g, " ")
    .trim();
}

/** One entry per name: a champion with several forms (Akali) appears once, at its lowest cost. */
function uniqueBy<T extends { name: string }>(list: T[], key: (t: T) => string = (t) => t.name): T[] {
  const seen = new Set<string>();
  return list.filter((t) => !seen.has(key(t)) && seen.add(key(t)));
}

export function parseTft(
  version: string,
  lang: Lang,
  raw: {
    champions?: Raw<RawChampion> | null;
    traits?: Raw<RawTrait> | null;
    items?: Raw<RawItem> | null;
    augments?: Raw<RawAugment> | null;
    /** The same files in English, to translate the English names of the wiki (only needed when lang is not English). */
    enChampions?: Raw<RawChampion> | null;
    enTraits?: Raw<RawTrait> | null;
  },
): TftData {
  const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);
  const rawChampions = Object.values(raw.champions?.data ?? {});
  const traits = Object.values(raw.traits?.data ?? {}).map((t) => ({ id: t.id, name: t.name, icon: img(version, "tft-trait", t.image.full) }));
  const set = Number(rawChampions[0]?.id.match(/^DA_(\d+)_|(\d+)$/)?.slice(1).find(Boolean)) || null;
  const names: NameMap = { champions: {}, traits: {} };
  for (const [id, c] of Object.entries(raw.enChampions?.data ?? {})) {
    const local = raw.champions?.data[id]?.name;
    if (local) names.champions[c.name.toLowerCase()] = local;
  }
  for (const [id, x] of Object.entries(raw.enTraits?.data ?? {})) {
    const local = raw.traits?.data[id]?.name;
    if (local) names.traits[x.name.toLowerCase()] = local;
  }
  // English: the names are already right, only the case of a few traits differs (HEARTSTEEL / Heartsteel).
  if (lang === "en") {
    for (const c of rawChampions) names.champions[c.name.toLowerCase()] = c.name;
    for (const x of traits) names.traits[x.name.toLowerCase()] = x.name;
  }
  const extra = setFile(lang, set, names);
  return {
    version,
    patch: patchName(version),
    set,
    details: extra.champions,
    traitInfo: extra.traits,
    detailsSource: extra.source,
    champions: uniqueBy(
      rawChampions
        .map((c) => ({
          id: c.id,
          name: c.name,
          cost: c.cost,
          icon: img(version, "tft-champion", c.image.icon ?? c.image.full),
          splash: img(version, "tft-champion", c.image.full),
          uniqueTrait: traits.find((t) => t.id.startsWith(`${c.id}_`))?.id,
        }))
        .sort((a, b) => a.cost - b.cost || byName(a, b)),
    ),
    traits: traits.sort(byName),
    items: enrichItems(
      uniqueBy(Object.values(raw.items?.data ?? {}).map((i) => ({ id: i.id, name: i.name, icon: img(version, "tft-item", i.image.full) }))).sort(byName),
      cdItems(lang),
      lang,
    ),
    augments: Object.values(raw.augments?.data ?? {})
      .map((a) => ({ id: a.id, name: a.name, description: cleanText(a.description ?? ""), icon: img(version, "tft-augment", a.image.full) }))
      .sort(byName),
  };
}

/** Everything of the current set, in one cached read (days: the set changes with the patch). Null when Data Dragon is unreachable. */
export async function getTft(lang: Lang = "fr"): Promise<TftData | null> {
  "use cache: remote";
  // The set only changes with a patch: keep it for days, refresh in the background.
  cacheLife("days");
  const version = await getVersion();
  const [champions, traits, items, augments, enChampions, enTraits] = await Promise.all([
    file<RawChampion>(version, lang, "tft-champion"),
    file<RawTrait>(version, lang, "tft-trait"),
    file<RawItem>(version, lang, "tft-item"),
    file<RawAugment>(version, lang, "tft-augments"),
    lang === "en" ? null : file<RawChampion>(version, "en", "tft-champion"),
    lang === "en" ? null : file<RawTrait>(version, "en", "tft-trait"),
  ]);
  if (!champions) {
    cacheLife("minutes");
    return null;
  }
  return parseTft(version, lang, { champions, traits, items, augments, enChampions, enTraits });
}
