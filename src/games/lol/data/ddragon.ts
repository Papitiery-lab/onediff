import { cacheLife } from "next/cache";
import { toLines } from "./text";

// Champions, objets et runes de League of Legends, dans la langue du visiteur, depuis Data Dragon :
// les fichiers publics de Riot Games, sans clé. https://developer.riotgames.com/docs/lol#data-dragon
export const DDRAGON = "https://ddragon.leagueoflegends.com";

/** Site language → Data Dragon language (official Riot translations). */
export type { Lang } from "@/i18n/format";
import type { Lang } from "@/i18n/format";
export const ddragonLocale = (lang: Lang) => (lang === "en" ? "en_US" : "fr_FR");

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store", headers: { "User-Agent": "1DIFF (site non commercial)" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    // Data Dragon unreachable: pages show an empty list instead of failing.
    return null;
  }
}

/** Latest game version (patch), like "16.23.1". */
export async function getVersion(): Promise<string> {
  "use cache: remote";
  cacheLife("hours");
  const versions = await getJson<string[]>(`${DDRAGON}/api/versions.json`);
  return versions?.[0] ?? "16.23.1";
}

/** "16.23.1" → "16.23", the patch number players use. */
/** The patch number as players say it: Data Dragon and the match data still say "16.24", the game and Riot's notes say "26.24" (season 2026). Display only: stored keys keep the Data Dragon form. */
export const patchLabel = (patch: string) => patch.replace(/^1(\d)\./, "2$1.");
export const patchName = (version: string) => version.split(".").slice(0, 2).join(".");

const img = (version: string, group: string, file: string) => `${DDRAGON}/cdn/${version}/img/${group}/${file}`;

// ---------- Champions ----------

export const ROLES = {
  Assassin: "Assassin",
  Fighter: "Combattant",
  Mage: "Mage",
  Marksman: "Tireur",
  Support: "Support",
  Tank: "Tank",
} as const;
export type Role = keyof typeof ROLES;
export const isRole = (v: unknown): v is Role => typeof v === "string" && v in ROLES;

type RawImage = { full: string };
type RawChampion = {
  id: string;
  key: string;
  name: string;
  title: string;
  blurb: string;
  tags: string[];
  partype: string;
  info: { attack: number; defense: number; magic: number; difficulty: number };
  image: RawImage;
  stats: Record<string, number>;
};
type RawSpell = { id: string; name: string; description: string; cooldownBurn: string; costBurn: string; rangeBurn: string; image: RawImage };
type RawChampionFull = RawChampion & {
  lore: string;
  allytips: string[];
  enemytips: string[];
  spells: RawSpell[];
  passive: { name: string; description: string; image: RawImage };
};

export type ChampionSummary = {
  id: string;
  key: string;
  name: string;
  title: string;
  roles: Role[];
  icon: string;
  difficulty: number;
};

export type Spell = { key: string; name: string; text: string[]; icon: string; cooldown?: string; cost?: string; range?: string };

export type Champion = ChampionSummary & {
  resource: string;
  lore: string;
  splash: string;
  info: RawChampion["info"];
  stats: Record<string, number>;
  passive: Spell;
  spells: Spell[];
  allyTips: string[];
  enemyTips: string[];
};

export function toSummary(c: RawChampion, version: string): ChampionSummary {
  return {
    id: c.id,
    key: c.key,
    name: c.name,
    title: c.title,
    roles: c.tags.filter(isRole),
    icon: img(version, "champion", c.image.full),
    difficulty: c.info.difficulty,
  };
}

export async function getChampions(lang: Lang = "fr"): Promise<ChampionSummary[]> {
  "use cache: remote";
  cacheLife("days");
  const version = await getVersion();
  const j = await getJson<{ data: Record<string, RawChampion> }>(`${DDRAGON}/cdn/${version}/data/${ddragonLocale(lang)}/champion.json`);
  return Object.values(j?.data ?? {})
    .map((c) => toSummary(c, version))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
}

/** What the "which champion" test needs from Riot: tags and the 0 to 10 marks Riot publishes, for every champion. */
export async function getChampionMarks(): Promise<{ id: string; key: string; tags: string[]; info: RawChampion["info"] }[]> {
  "use cache: remote";
  cacheLife("days");
  const version = await getVersion();
  const j = await getJson<{ data: Record<string, RawChampion> }>(`${DDRAGON}/cdn/${version}/data/en_US/champion.json`);
  return Object.values(j?.data ?? {}).map((c) => ({ id: c.id, key: c.key, tags: c.tags, info: c.info }));
}

// Ranks of a "12/11/10/9/8" value are kept as Riot writes them; "0" means none.
const burn = (v: string) => (v && v !== "0" ? v : undefined);

export async function getChampion(id: string, lang: Lang = "fr"): Promise<Champion | null> {
  "use cache: remote";
  cacheLife("days");
  if (!/^[A-Za-z0-9]+$/.test(id)) return null;
  const version = await getVersion();
  const j = await getJson<{ data: Record<string, RawChampionFull> }>(`${DDRAGON}/cdn/${version}/data/${ddragonLocale(lang)}/champion/${id}.json`);
  const c = j?.data?.[id];
  if (!c) return null;
  return {
    ...toSummary(c, version),
    resource: c.partype,
    lore: toLines(c.lore).join("\n"),
    splash: `${DDRAGON}/cdn/img/champion/splash/${c.id}_0.jpg`,
    info: c.info,
    stats: c.stats,
    passive: { key: "P", name: c.passive.name, text: toLines(c.passive.description), icon: img(version, "passive", c.passive.image.full) },
    spells: c.spells.map((s, i) => ({
      key: "QWER"[i] ?? "",
      name: s.name,
      text: toLines(s.description),
      icon: img(version, "spell", s.image.full),
      cooldown: burn(s.cooldownBurn),
      cost: burn(s.costBurn),
      range: burn(s.rangeBurn) === "25000" ? "global" : burn(s.rangeBurn),
    })),
    // Riot sometimes ships the story as a "tip" (Naafiri): drop tips that are part of the lore.
    allyTips: c.allytips.filter((t) => t.trim() && !c.lore.includes(t.trim())),
    enemyTips: c.enemytips.filter((t) => t.trim() && !c.lore.includes(t.trim())),
  };
}

// ---------- Objets ----------

export const ITEM_KINDS = {
  legendaires: "Légendaires",
  bottes: "Bottes",
  intermediaires: "Intermédiaires",
  base: "De base",
  depart: "De départ",
  consommables: "Consommables",
} as const;
export type ItemKind = keyof typeof ITEM_KINDS;
export const isItemKind = (v: unknown): v is ItemKind => typeof v === "string" && v in ITEM_KINDS;

export type RawItem = {
  name: string;
  description: string;
  plaintext?: string;
  from?: string[];
  into?: string[];
  image: RawImage;
  gold: { base: number; total: number; sell: number; purchasable: boolean };
  tags: string[];
  maps: Record<string, boolean>;
  inStore?: boolean;
  hideFromAll?: boolean;
  requiredChampion?: string;
  requiredAlly?: string;
};

export type Item = {
  id: string;
  name: string;
  kind: ItemKind;
  icon: string;
  price: number;
  plaintext?: string;
  text: string[];
  from: string[];
  into: string[];
};

/** Items a player can buy on Summoner's Rift (map 11), without the copies used by other modes. */
export function onRift(id: string, i: RawItem): boolean {
  return (
    /^\d{4}$/.test(id) &&
    i.maps["11"] === true &&
    i.gold.purchasable &&
    i.inStore !== false &&
    !i.hideFromAll &&
    !i.requiredChampion &&
    !i.requiredAlly
  );
}

export function itemKind(i: RawItem): ItemKind {
  if (i.tags.includes("Consumable") || i.tags.includes("Trinket")) return "consommables";
  if (i.tags.includes("Boots")) return "bottes";
  if (i.tags.includes("Lane") || i.tags.includes("Jungle")) return "depart";
  if (!i.into?.length && (i.from?.length || i.gold.total >= 2000)) return "legendaires";
  if (i.from?.length) return "intermediaires";
  return "base";
}

export async function getItems(lang: Lang = "fr"): Promise<Item[]> {
  "use cache: remote";
  cacheLife("days");
  const version = await getVersion();
  const j = await getJson<{ data: Record<string, RawItem> }>(`${DDRAGON}/cdn/${version}/data/${ddragonLocale(lang)}/item.json`);
  const data = j?.data ?? {};
  // Some items exist twice under one name (jungle pets, for example): keep the first id.
  const seen = new Set<string>();
  const keep = new Set(
    Object.entries(data)
      .filter(([id, i]) => onRift(id, i))
      .sort(([a], [b]) => Number(a) - Number(b))
      .filter(([, i]) => !seen.has(i.name) && !!seen.add(i.name))
      .map(([id]) => id),
  );
  return [...keep]
    .map((id) => {
      const i = data[id];
      return {
        id,
        name: i.name,
        kind: itemKind(i),
        icon: img(version, "item", i.image.full),
        price: i.gold.total,
        plaintext: i.plaintext || undefined,
        text: toLines(i.description),
        from: (i.from ?? []).filter((f) => keep.has(f)),
        into: (i.into ?? []).filter((f) => keep.has(f)),
      };
    })
    .sort((a, b) => b.price - a.price || a.name.localeCompare(b.name, lang));
}

// ---------- Runes ----------

type RawRune = { id: number; key: string; icon: string; name: string; shortDesc: string; longDesc: string };
type RawPath = { id: number; key: string; icon: string; name: string; slots: { runes: RawRune[] }[] };

export type Rune = { id: number; name: string; icon: string; text: string[] };
export type RunePath = { id: number; key: string; name: string; icon: string; keystones: Rune[]; rows: Rune[][] };

export async function getRunes(lang: Lang = "fr"): Promise<RunePath[]> {
  "use cache: remote";
  cacheLife("days");
  const version = await getVersion();
  const j = await getJson<RawPath[]>(`${DDRAGON}/cdn/${version}/data/${ddragonLocale(lang)}/runesReforged.json`);
  const rune = (r: RawRune): Rune => ({ id: r.id, name: r.name, icon: `${DDRAGON}/cdn/img/${r.icon}`, text: toLines(r.shortDesc) });
  return (j ?? []).map((p) => ({
    id: p.id,
    key: p.key,
    name: p.name,
    icon: `${DDRAGON}/cdn/img/${p.icon}`,
    keystones: (p.slots[0]?.runes ?? []).map(rune),
    rows: p.slots.slice(1).map((s) => s.runes.map(rune)),
  }));
}
