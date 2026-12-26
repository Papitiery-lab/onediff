import { cleanGameText } from "./game-text";
import { ratingOf } from "./secondary";
import { getDb } from "@/core/db";
import { saveSnapshot } from "@/core/db/gate";
import { wfetch } from "@/games/wow/http";
import { cacheLife } from "next/cache";
import { after } from "next/server";

// Blizzard Game Data / Profile API, Retail only: namespace profile-{region}. Client credentials flow with the 1DIFF client
// (BLIZZARD_CLIENT_ID / BLIZZARD_CLIENT_SECRET). WoW Forever has no namespace yet (checked 07/12): nothing to read there.
export const hasBlizzardKey = () => Boolean(process.env.BLIZZARD_CLIENT_ID && process.env.BLIZZARD_CLIENT_SECRET);

export async function token(): Promise<string | null> {
  "use cache: remote";
  const id = process.env.BLIZZARD_CLIENT_ID;
  const secret = process.env.BLIZZARD_CLIENT_SECRET;
  if (!id || !secret) return null;
  try {
    const res = await wfetch("https://oauth.battle.net/token", {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) throw new Error(`Blizzard token ${res.status}`);
    const j = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!j.access_token) return null;
    // The token lives about a day: keep it for a few hours.
    cacheLife({ stale: 60, revalidate: 3 * 3600, expire: 6 * 3600 });
    return j.access_token;
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type BlizzardCharacter = { name: string; level: number; cls: string; race: string; spec: string | null; ilvl: number | null; faction: string; realm: string; guild: string | null; achievements: number | null };

/** Public Retail character summary. Null if the key is missing, the character private or never logged in, or Blizzard is down. */
export async function getBlizzardCharacter(region: string, realm: string, name: string, locale = "fr_FR"): Promise<BlizzardCharacter | null> {
  "use cache";
  const t = await token();
  if (!t) return null;
  try {
    const path = `profile/wow/character/${encodeURIComponent(realm)}/${encodeURIComponent(name.toLowerCase())}`;
    const res = await wfetch(`https://${region}.api.blizzard.com/${path}?namespace=profile-${region}&locale=${locale}`, { headers: { Authorization: `Bearer ${t}` } });
    if (!res.ok) {
      cacheLife("minutes");
      return null;
    }
    type Named = { name?: string };
    const j = (await res.json()) as { name?: string; level?: number; character_class?: Named; race?: Named; active_spec?: Named; equipped_item_level?: number; faction?: Named; realm?: Named; guild?: Named; achievement_points?: number };
    cacheLife("hours");
    return {
      name: String(j.name ?? name),
      level: Number(j.level ?? 0),
      cls: String(j.character_class?.name ?? ""),
      race: String(j.race?.name ?? ""),
      spec: j.active_spec?.name ?? null,
      ilvl: typeof j.equipped_item_level === "number" ? j.equipped_item_level : null,
      faction: String(j.faction?.name ?? ""),
      realm: String(j.realm?.name ?? realm),
      guild: j.guild?.name ?? null,
      achievements: typeof j.achievement_points === "number" ? j.achievement_points : null,
    };
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type ForeverCharacter = { name: string; surname: string; level: number; cls: string; race: string; faction: string; ruleset: string | null; guild: string | null; ilvl: number | null; items: { slot: string; name: string }[] };

/**
 * WoW Forever character: namespace profile-forever-{region}, path "name-surname" (the surname plays the part of the realm).
 * Undocumented by Blizzard and liable to change; characters show from level 10 and only after logging out. Null when missing or unreachable.
 */
export async function getForeverCharacter(region: string, name: string, surname: string, locale = "fr_FR"): Promise<ForeverCharacter | null> {
  "use cache";
  const t = await token();
  if (!t) return null;
  const base = `https://${region}.api.blizzard.com/profile/wow/character/${encodeURIComponent(name.toLowerCase())}-${encodeURIComponent(surname.toLowerCase())}`;
  const q = `namespace=profile-forever-${region}&locale=${locale}`;
  const headers = { Authorization: `Bearer ${t}` };
  try {
    type Named = { name?: string };
    const res = await wfetch(`${base}?${q}`, { headers });
    if (!res.ok) {
      cacheLife("minutes");
      return null;
    }
    const j = (await res.json()) as { name?: string; surname?: string; level?: number; character_class?: Named; race?: Named; faction?: Named; ruleset?: Named | string; guild?: Named; equipped_item_level?: number };
    const eq = await wfetch(`${base}/equipment?${q}`, { headers })
      .then((r) => (r.ok ? (r.json() as Promise<{ equipped_items?: { slot?: Named; name?: string }[] }>) : null))
      .catch(() => null);
    cacheLife("hours");
    return {
      name: String(j.name ?? name),
      surname: String(j.surname ?? surname),
      level: Number(j.level ?? 0),
      cls: String(j.character_class?.name ?? ""),
      race: String(j.race?.name ?? ""),
      faction: String(j.faction?.name ?? ""),
      ruleset: typeof j.ruleset === "string" ? j.ruleset : (j.ruleset?.name ?? null),
      guild: j.guild?.name ?? null,
      ilvl: typeof j.equipped_item_level === "number" ? j.equipped_item_level : null,
      items: (eq?.equipped_items ?? []).flatMap((i) => (i.name ? [{ slot: i.slot?.name ?? "", name: i.name }] : [])),
    };
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

// Game data (static-{region}): the dungeon journal, which says which boss drops which item. Retail. Cached for days: it changes with patches.
type Ref = { id?: number; name?: string };
async function staticGet<T>(path: string, locale: string, region = "eu", ns = "static"): Promise<T | null> {
  const t = await token();
  if (!t) return null;
  const res = await wfetch(`https://${region}.api.blizzard.com/data/wow/${path}${path.includes("?") ? "&" : "?"}namespace=${ns}-${region}&locale=${locale}`, { headers: { Authorization: `Bearer ${t}` } });
  return res.ok ? ((await res.json()) as T) : null;
}

export type JournalInstance = { id: number; name: string };
export type Expansion = { id: number; name: string; dungeons: JournalInstance[]; raids: JournalInstance[]; /** When the journal was read (ms). */ at: number };

const refs = (v: Ref[] | undefined): JournalInstance[] => (v ?? []).flatMap((r) => (r.id && r.name ? [{ id: r.id, name: r.name }] : []));

/** The latest expansion of the journal (highest id) with its dungeons and raids. Null without key or when Blizzard is down. */
export async function getCurrentExpansion(locale = "fr_FR"): Promise<Expansion | null> {
  "use cache: remote";
  try {
    const index = await staticGet<{ tiers?: Ref[] }>("journal-expansion/index", locale);
    const last = [...(index?.tiers ?? [])].filter((x) => x.id).sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0];
    if (!last?.id) throw new Error("Blizzard journal: no expansion");
    const e = await staticGet<{ id: number; name?: string; dungeons?: Ref[]; raids?: Ref[] }>(`journal-expansion/${last.id}`, locale);
    if (!e) throw new Error("Blizzard journal: expansion unreadable");
    cacheLife("days");
    return { id: e.id, name: e.name ?? last.name ?? "", dungeons: refs(e.dungeons), raids: refs(e.raids), at: Date.now() };
  } catch (err) {
    console.error(err);
    cacheLife("minutes");
    return null;
  }
}

const normName = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Picture of a boss of a WoW Forever raid that also exists in the Retail journal (Onyxia, classic raids): the encounter is found by the exact
 * English name of the raid AND of the boss, in any expansion of the journal. No match, or no creature display: null (never a look-alike).
 */
export async function getClassicBossImage(raid: string, boss: string): Promise<string | null> {
  "use cache: remote";
  try {
    const index = await staticGet<{ tiers?: Ref[] }>("journal-expansion/index", "en_US");
    if (!index?.tiers) throw new Error("Blizzard journal: no expansions");
    let instance: number | null = null;
    for (const t of index.tiers) {
      if (!t.id || instance) continue;
      const e = await staticGet<{ raids?: Ref[]; dungeons?: Ref[] }>(`journal-expansion/${t.id}`, "en_US");
      // Warcraft Logs says "Onyxia"; the journal's raid is "Onyxia's Lair": the one alias allowed besides the exact name.
      const names = new Set([normName(raid), normName(`${raid}'s Lair`)]);
      instance = [...(e?.raids ?? []), ...(e?.dungeons ?? [])].find((r) => r.id && r.name && names.has(normName(r.name)))?.id ?? null;
    }
    if (!instance) console.warn(`[classic-boss-art] no journal instance for "${raid}"`);
    let image: string | null = null;
    if (instance) {
      const inst = await staticGet<{ encounters?: Ref[] }>(`journal-instance/${instance}`, "en_US");
      const enc = inst?.encounters?.find((x) => x.id && x.name && normName(x.name) === normName(boss));
      const e = enc?.id ? await staticGet<{ creatures?: { creature_display?: { id?: number } }[] }>(`journal-encounter/${enc.id}`, "en_US") : null;
      const display = e?.creatures?.find((c) => c.creature_display?.id)?.creature_display?.id;
      if (!display) console.warn(`[classic-boss-art] no creature display for "${boss}" (${raid})`);
      if (display) image = (await staticGet<{ assets?: { key?: string; value?: string }[] }>(`media/creature-display/${display}`, "en_US"))?.assets?.find((a) => a.key === "zoom")?.value ?? null;
    }
    if (image) cacheLife("days");
    else cacheLife("hours");
    return image;
  } catch (err) {
    console.error(err);
    cacheLife("minutes");
    return null;
  }
}

export type LootItem = { id: number; name: string };
export type Ability = { title: string; text: string };
export type Boss = { id: number; name: string; items: LootItem[]; description: string; abilities: Ability[]; /** Picture of the boss from Blizzard's creature media (the journal's first creature). Absent when the journal gives none. */ image?: string | null };
export type InstanceLoot = { id: number; name: string; bosses: Boss[] };

/** One dungeon or raid: its bosses and the items each one drops, from the journal. */
export async function getInstanceLoot(id: number, locale = "fr_FR"): Promise<InstanceLoot | null> {
  "use cache: remote";
  try {
    const inst = await staticGet<{ id: number; name?: string; encounters?: Ref[] }>(`journal-instance/${id}`, locale);
    if (!inst) throw new Error(`Blizzard journal: instance ${id} unreadable`);
    const bosses = await Promise.all(
      (inst.encounters ?? []).flatMap((e) => (e.id ? [e.id] : [])).map(async (eid): Promise<Boss | null> => {
        type Section = { title?: string; body_text?: string; sections?: Section[] };
        const e = await staticGet<{ id: number; name?: string; description?: string; items?: { item?: Ref }[]; sections?: Section[]; creatures?: { creature_display?: { id?: number } }[] }>(`journal-encounter/${eid}`, locale);
        if (!e) return null;
        // Only the creature display the journal itself names for this boss: no guess when it names none or the media is unreadable.
        const display = e.creatures?.find((c) => c.creature_display?.id)?.creature_display?.id;
        const image = display ? ((await staticGet<{ assets?: { key?: string; value?: string }[] }>(`media/creature-display/${display}`, "en_US").catch(() => null))?.assets?.find((a) => a.key === "zoom")?.value ?? null) : null;
        const seen = new Set<number>();
        const items = (e.items ?? []).flatMap((i) => (i.item?.id && i.item.name && !seen.has(i.item.id) ? (seen.add(i.item.id), [{ id: i.item.id, name: i.item.name }]) : []));
        // The journal's ability sections (title and text, nested ones flattened): what the boss does, which is the base of any strategy.
        const flat = (v: Section[] | undefined): Ability[] => (v ?? []).flatMap((x) => [...(x.title && x.body_text ? [{ title: x.title, text: x.body_text }] : []), ...flat(x.sections)]);
        return { id: e.id, name: e.name ?? "", items, description: e.description ?? "", abilities: flat(e.sections).slice(0, 12), image };
      }),
    );
    cacheLife("days");
    return { id: inst.id, name: inst.name ?? "", bosses: bosses.filter((b): b is Boss => b !== null) };
  } catch (err) {
    console.error(err);
    cacheLife("minutes");
    return null;
  }
}

export type ItemInfo = {
  id: number;
  name: string;
  quality: string;
  level: number | null;
  requiredLevel: number | null;
  slot: string | null;
  kind: string | null;
  binding: string | null;
  icon: string | null;
  stats: string[];
  effects: string[];
  /** The set this item belongs to, with its pieces and bonuses. */
  set: { id: number; name: string; pieces: { id: number; name: string }[]; bonuses: string[] } | null;
  /** True for crafted gear (the crafter picks its stats). */
  crafted: boolean;
};

/** Quality colours of the game (rare blue, epic purple…), readable on both themes. */
export const QUALITY_COLOR: Record<string, string> = { POOR: "#9d9d9d", COMMON: "currentColor", UNCOMMON: "#2fbf3a", RARE: "#3d8bff", EPIC: "#b46cff", LEGENDARY: "#ff8f1f", ARTIFACT: "#e6cc80", HEIRLOOM: "#00ccff" };

/**
 * Reads of item categories, for the whole site: the same item asked twice at once is read once, and at most 24 reads run at a time
 * (a category pick can ask for up to 1 200 items; two visitors must not double the calls to Blizzard or pile up in memory).
 */
const READS = new Map<string, Promise<unknown>>();
const READ_WAIT: (() => void)[] = [];
let reading = 0;
function limitedRead<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = READS.get(key) as Promise<T> | undefined;
  if (hit) return hit;
  const run = (async () => {
    while (reading >= 24) await new Promise<void>((r) => READ_WAIT.push(r));
    reading++;
    try {
      return await fn();
    } finally {
      reading--;
      READ_WAIT.shift()?.();
    }
  })();
  READS.set(key, run);
  const forget = () => READS.delete(key);
  run.then(forget, forget);
  return run;
}

/** Item class id of a Forever item (2 weapon, 4 armor, 0 consumable, 7 trade goods…): one small read, cached for days. Null when Blizzard does not know the item. */
export async function getForeverItemClass(id: number, region = "eu"): Promise<number | null> {
  "use cache";
  try {
    type R = { item_class?: { id?: number } };
    // ~43% of the ids Forever lists are unknown to static-forever: retail's item of the same id stands in.
    const it = await limitedRead(`cls/${region}/${id}`, async () => (await staticGet<R>(`item/${id}`, "en_GB", region, "static-forever").catch(() => null)) ?? (await staticGet<R>(`item/${id}`, "en_GB", region).catch(() => null)));
    const c = it?.item_class?.id;
    if (typeof c === "number") cacheLife("days");
    else cacheLife("hours");
    return typeof c === "number" ? c : null;
  } catch {
    cacheLife("minutes");
    return null;
  }
}

/**
 * Class, subclass and slot of a Forever item, in one small read (no cache: the caller keeps the answer in the database, an item's
 * class almost never changes). cls -1 = Blizzard knows no such item. Null = the read failed (try again later).
 */
export async function readItemMeta(id: number, region = "eu"): Promise<{ cls: number; sub: number; inv: string } | null> {
  type R = { item_class?: { id?: number }; item_subclass?: { id?: number }; inventory_type?: { type?: string } };
  try {
    // ~43% of the ids Forever lists are unknown to static-forever: retail's item of the same id stands in.
    // Only a real "not found" (404) from both marks an item unknown for good; a refusal (429), an outage (5xx) or a missing key
    // answers null, so nothing wrong is stored and the item is tried again later.
    const got = await limitedRead(`meta/${region}/${id}`, async () => {
      const one = async (ns: string): Promise<{ status: number; body: R | null }> => {
        const t = await token();
        if (!t) return { status: 0, body: null };
        const res = await wfetch(`https://${region}.api.blizzard.com/data/wow/item/${id}?namespace=${ns}-${region}&locale=en_GB`, { headers: { Authorization: `Bearer ${t}` } });
        return { status: res.status, body: res.ok ? ((await res.json()) as R) : null };
      };
      const a = await one("static-forever").catch(() => ({ status: 0, body: null as R | null }));
      if (a.body) return a;
      const b = await one("static").catch(() => ({ status: 0, body: null as R | null }));
      return b.body ? b : { status: a.status === 404 && b.status === 404 ? 404 : 0, body: null };
    });
    if (!got.body) return got.status === 404 ? { cls: -1, sub: 0, inv: "" } : null;
    const it = got.body;
    return { cls: it.item_class?.id ?? -1, sub: it.item_subclass?.id ?? 0, inv: it.inventory_type?.type ?? "" };
  } catch {
    return null;
  }
}

/** Name, quality and icon of a retail item (stand-in for the Forever items static-forever does not know). Null when unknown. */
export async function getRetailItemLite(id: number, locale = "fr_FR", region = "eu"): Promise<{ name: string; quality: string; level: number | null; icon: string | null } | null> {
  "use cache";
  try {
    const [it, media] = await Promise.all([
      staticGet<{ name?: string; quality?: { type?: string }; level?: number }>(`item/${id}`, locale, region).catch(() => null),
      staticGet<{ assets?: { key?: string; value?: string }[] }>(`media/item/${id}`, locale, region).catch(() => null),
    ]);
    if (!it?.name) {
      cacheLife("hours");
      return null;
    }
    cacheLife("days");
    return { name: it.name, quality: it.quality?.type ?? "COMMON", level: it.level ?? null, icon: media?.assets?.find((a) => a.key === "icon")?.value ?? null };
  } catch {
    cacheLife("minutes");
    return null;
  }
}

/** An item of WoW Forever (its own game data, static-forever): name, quality, level and icon. Null when Blizzard does not know it. */
export async function getForeverItem(id: number, locale = "fr_FR", region = "eu"): Promise<{ name: string; quality: string; level: number | null; icon: string | null } | null> {
  "use cache";
  try {
    const [it, media] = await Promise.all([
      staticGet<{ name?: string; quality?: { type?: string }; level?: number }>(`item/${id}`, locale, region, "static-forever").catch(() => null),
      staticGet<{ assets?: { key?: string; value?: string }[] }>(`media/item/${id}`, locale, region, "static-forever").catch(() => null),
    ]);
    const icon = media?.assets?.find((a) => a.key === "icon")?.value ?? null;
    if (!it?.name && !icon) {
      cacheLife("hours");
      return null;
    }
    cacheLife("days");
    return { name: it?.name ?? "", quality: it?.quality?.type ?? "COMMON", level: it?.level ?? null, icon };
  } catch {
    cacheLife("minutes");
    return null;
  }
}

/**
 * One item from Blizzard's game data (name, level, slot, type, stats, effects) and its icon (item media).
 * Retail. Cached for days. Null without key, for an unknown item, or when Blizzard is down.
 */
export async function getItem(id: number, locale = "fr_FR"): Promise<ItemInfo | null> {
  "use cache";
  try {
    type Named = { name?: string; type?: string };
    type Spell = { description?: string };
    const [it, media] = await Promise.all([
      staticGet<{
        id: number;
        name?: string;
        quality?: Named;
        level?: number;
        required_level?: number;
        inventory_type?: Named;
        item_subclass?: Named;
        item_class?: Named;
        preview_item?: {
          binding?: Named;
          stats?: { display?: { display_string?: string } }[];
          spells?: Spell[];
          armor?: { display?: { display_string?: string } };
          modified_crafting_stat?: unknown[];
          set?: { item_set?: { id?: number; name?: string }; items?: { item?: { id?: number; name?: string } }[]; effects?: { display_string?: string; required_count?: number }[] };
        };
      }>(`item/${id}`, locale),
      staticGet<{ assets?: { key?: string; value?: string }[] }>(`media/item/${id}`, locale),
    ]);
    if (!it?.name) throw new Error(`Blizzard item ${id} unreadable`);
    const setId = it.preview_item?.set?.item_set?.id;
    const setFull = setId ? await staticGet<{ effects?: { display_string?: string; required_count?: number }[] }>(`item-set/${setId}`, locale).catch(() => null) : null;
    cacheLife("days");
    const p = it.preview_item;
    return {
      id: it.id,
      name: it.name,
      quality: it.quality?.type ?? "COMMON",
      level: it.level ?? null,
      requiredLevel: it.required_level ?? null,
      slot: it.inventory_type?.name ?? null,
      kind: [it.item_class?.name, it.item_subclass?.name].filter((x) => x && x !== it.inventory_type?.name).join(" · ") || null,
      binding: p?.binding?.name ?? null,
      icon: media?.assets?.find((a) => a.key === "icon")?.value ?? null,
      stats: [p?.armor?.display?.display_string, ...(p?.stats ?? []).map((s) => s.display?.display_string)].filter((x): x is string => !!x),
      effects: (p?.spells ?? []).map((s) => s.description).filter((x): x is string => !!x),
      set: p?.set?.item_set?.id && p.set.item_set.name ? { id: p.set.item_set.id, name: p.set.item_set.name, pieces: (p.set.items ?? []).flatMap((x) => (x.item?.id && x.item.name ? [{ id: x.item.id, name: x.item.name }] : [])), bonuses: (setFull?.effects ?? []).flatMap((x) => (x.display_string ? [x.required_count ? `(${x.required_count}) ${x.display_string}` : x.display_string] : [])) } : null,
      crafted: Array.isArray(p?.modified_crafting_stat) && p.modified_crafting_stat.length > 0,
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type ArmoryItem = { slot: string; slotType: string; id: number; name: string; quality: string; level: number | null; icon: string | null; enchant: string | null; gems: number };
export type ArmoryStat = { label: string; value: number; pct?: number };
export type ArmoryTalents = { spec: string; specId: number | null; active: boolean; talents: { id: number; name: string; rank: number }[] };
export type ArmorySet = { name: string; worn: number; total: number; effects: { text: string; required: number; active: boolean }[] };
export type Armory = { render: string | null; avatar: string | null; items: ArmoryItem[]; stats: ArmoryStat[]; specs: ArmoryTalents[]; sets: ArmorySet[] };

/**
 * What the Blizzard armory shows beyond the summary: character render, equipment with icons, main stats, specs and chosen talents.
 * Retail, one call per block, all optional: a block that fails is simply left out. Null without key.
 */
export async function getArmory(region: string, realm: string, name: string, locale = "fr_FR"): Promise<Armory | null> {
  "use cache";
  return loadArmory(region, `${encodeURIComponent(realm)}/${encodeURIComponent(name.toLowerCase())}`, `profile-${region}`, locale);
}

/** Same armory block for a WoW Forever character (namespace profile-forever, "name-surname" path). Fewer blocks may exist. */
export async function getForeverArmory(region: string, name: string, surname: string, locale = "fr_FR"): Promise<Armory | null> {
  "use cache";
  return loadArmory(region, `${encodeURIComponent(name.toLowerCase())}-${encodeURIComponent(surname.toLowerCase())}`, `profile-forever-${region}`, locale, true);
}

async function loadArmory(region: string, path: string, namespace: string, locale: string, forever = false): Promise<Armory | null> {
  const t = await token();
  if (!t) return null;
  const base = `https://${region}.api.blizzard.com/profile/wow/character/${path}`;
  const q = `namespace=${namespace}&locale=${locale}`;
  const get = async <T>(sub: string): Promise<T | null> => {
    try {
      const r = await wfetch(`${base}/${sub}?${q}`, { headers: { Authorization: `Bearer ${t}` } });
      return r.ok ? ((await r.json()) as T) : null;
    } catch {
      return null;
    }
  };
  type Named = { name?: string; type?: string };
  const [eq, media, st, sp] = await Promise.all([
    get<{ equipped_items?: { slot?: Named; item?: { id?: number }; name?: string; quality?: Named; level?: { value?: number }; enchantments?: { display_string?: string }[]; sockets?: unknown[]; set?: { item_set?: { id?: number; name?: string }; items?: { is_equipped?: boolean }[]; effects?: { display_string?: string; required_count?: number; is_active?: boolean }[] } }[] }>("equipment"),
    get<{ assets?: { key?: string; value?: string }[] }>("character-media"),
    get<{ strength?: { effective?: number }; agility?: { effective?: number }; intellect?: { effective?: number }; stamina?: { effective?: number }; melee_crit?: { rating?: number; rating_normalized?: number; value?: number }; spell_crit?: { rating?: number; rating_normalized?: number; value?: number }; melee_haste?: { rating?: number; rating_normalized?: number; value?: number }; mastery?: { rating?: number; rating_normalized?: number; value?: number }; versatility?: number; versatility_damage_done_bonus?: number; health?: number }>("statistics"),
    get<{ specializations?: { specialization?: Named & { id?: number }; loadouts?: { is_active?: boolean; selected_class_talents?: { tooltip?: { talent?: { id?: number; name?: string }; spell_tooltip?: { spell?: { name?: string } } }; rank?: number }[]; selected_spec_talents?: { tooltip?: { talent?: { id?: number; name?: string }; spell_tooltip?: { spell?: { name?: string } } }; rank?: number }[] }[] }[]; active_specialization?: Named }>("specializations"),
  ]);
  if (!eq && !media && !st && !sp) {
    cacheLife("minutes");
    return null;
  }
  const items = await Promise.all(
    (eq?.equipped_items ?? []).flatMap((i) => (i.item?.id ? [i] : [])).map(async (i): Promise<ArmoryItem> => {
      // Forever has its own item data (ids and icons the Retail data may not have): ask it first, then Retail.
      const fi = forever ? await getForeverItem(i.item!.id!, locale, region) : null;
      const info = fi?.icon ? fi : await getItem(i.item!.id!, locale);
      return {
        slot: i.slot?.name ?? "",
        slotType: i.slot?.type ?? "",
        id: i.item!.id!,
        name: i.name ?? info?.name ?? "",
        quality: i.quality?.type ?? info?.quality ?? "COMMON",
        level: i.level?.value ?? info?.level ?? null,
        icon: info?.icon ?? null,
        enchant: cleanGameText(i.enchantments?.[0]?.display_string ?? "") || null,
        gems: i.sockets?.length ?? 0,
      };
    }),
  );
  const sets: ArmorySet[] = [];
  for (const i of eq?.equipped_items ?? []) {
    const st2 = i.set;
    const id = st2?.item_set?.id;
    if (!st2 || !id || sets.some((x) => x.name === st2.item_set?.name)) continue;
    sets.push({
      name: st2.item_set?.name ?? "",
      worn: (st2.items ?? []).filter((x) => x.is_equipped).length,
      total: st2.items?.length ?? 0,
      effects: (st2.effects ?? []).map((e) => ({ text: e.display_string ?? "", required: e.required_count ?? 0, active: Boolean(e.is_active) })).filter((e) => e.text),
    });
  }
  const asset = (k: string) => media?.assets?.find((a) => a.key === k)?.value ?? null;
  const stats: ArmoryStat[] = [];
  const push = (label: string, value: number | undefined, pct?: number) => value ? stats.push({ label, value: Math.round(value), pct: pct === undefined ? undefined : Math.round(pct * 10) / 10 }) : null;
  const main = st && Math.max(st.strength?.effective ?? 0, st.agility?.effective ?? 0, st.intellect?.effective ?? 0);
  push("main", main || undefined);
  push("stamina", st?.stamina?.effective);
  push("crit", ratingOf(st?.spell_crit) || ratingOf(st?.melee_crit), st?.spell_crit?.value || st?.melee_crit?.value);
  push("haste", ratingOf(st?.melee_haste), st?.melee_haste?.value);
  push("mastery", ratingOf(st?.mastery), st?.mastery?.value);
  push("versatility", st?.versatility, st?.versatility_damage_done_bonus);
  const active = sp?.active_specialization?.name;
  const specs = (sp?.specializations ?? []).map((s): ArmoryTalents => {
    const l = s.loadouts?.find((x) => x.is_active) ?? s.loadouts?.[0];
    const sel = [...(l?.selected_class_talents ?? []), ...(l?.selected_spec_talents ?? [])];
    return {
      spec: s.specialization?.name ?? "",
      specId: s.specialization?.id ?? null,
      active: s.specialization?.name === active,
      talents: sel.flatMap((x) => {
        const tl = x.tooltip?.talent;
        const nm = tl?.name ?? x.tooltip?.spell_tooltip?.spell?.name;
        return tl?.id && nm ? [{ id: tl.id, name: nm, rank: x.rank ?? 1 }] : [];
      }),
    };
  });
  cacheLife("hours");
  return { render: asset("main-raw") ?? asset("main"), avatar: asset("avatar"), items, stats, specs, sets };
}


export type TalentChoice = { id: number; name: string; desc: string; spellId: number | null; icon: string | null };
export type TalentNode = { id: number; row: number; col: number; choice: boolean; names: string[]; talentIds: number[]; max: number; unlocks: number[]; icon: string | null; talents: TalentChoice[] };
export type TalentTree = { classNodes: TalentNode[]; specNodes: TalentNode[] };

type RawTip = { talent?: { id?: number; name?: string }; spell_tooltip?: { spell?: { id?: number; name?: string }; description?: string } };
type RawNode = { id?: number; display_row?: number; display_col?: number; node_type?: { type?: string }; unlocks?: number[]; ranks?: { rank?: number; tooltip?: RawTip; choice_of_tooltips?: RawTip[] }[] };
/** A node where the player picks one talent out of two gives them in `choice_of_tooltips`, not `tooltip`: unread, it was an empty square. Exported for tests. */
export const toNodes = (v: RawNode[] | undefined): TalentNode[] =>
  (v ?? []).flatMap((n) => {
    if (!n.id || n.display_row == null || n.display_col == null) return [];
    const talents: TalentChoice[] = (n.ranks ?? [])
      .flatMap((r) => [...(r.tooltip ? [r.tooltip] : []), ...(r.choice_of_tooltips ?? [])])
      .flatMap((tip) => (tip.talent?.id ? [{ id: tip.talent.id, name: tip.talent.name ?? tip.spell_tooltip?.spell?.name ?? "", desc: tip.spell_tooltip?.description ?? "", spellId: tip.spell_tooltip?.spell?.id ?? null, icon: null }] : []));
    const uniq = talents.filter((x, i) => talents.findIndex((y) => y.id === x.id) === i);
    // The node that only picks the hero tree has no talent of its own: it was an empty square at the edge of the tree.
    if (uniq.length === 0) return [];
    return [{ id: n.id, row: n.display_row, col: n.display_col, choice: n.node_type?.type === "CHOICE" || uniq.length > 1, names: uniq.map((x) => x.name), talentIds: uniq.map((x) => x.id), max: Math.max(1, ...(n.ranks ?? []).map((r) => r.rank ?? 1)), unlocks: n.unlocks ?? [], icon: null, talents: uniq }];
  });

/** The talent tree of one specialization (class tree and spec tree with node positions), from the game data. Cached for days. */
/** `_v`: cache version, bumped when the shape of the result changes (2: hero nodes out of the spec tree, 3: talents of the choice nodes, 4: no node without a talent). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function getTalentTree(specId: number, locale = "fr_FR", region = "eu", _v = 4): Promise<TalentTree | null> {
  "use cache: remote";
  try {
    const index = await staticGet<{ spec_talent_trees?: { key?: { href?: string } }[] }>("talent-tree/index", locale, region);
    const href = index?.spec_talent_trees?.map((x) => x.key?.href ?? "").find((h) => new RegExp(`/playable-specialization/${specId}(?:\\?|$)`).test(h));
    const m = href?.match(/talent-tree\/(\d+)\/playable-specialization\/(\d+)/);
    if (!m) throw new Error(`Blizzard talent tree: spec ${specId} not found`);
    const tree = await staticGet<{ class_talent_nodes?: RawNode[]; spec_talent_nodes?: RawNode[]; hero_talent_trees?: { hero_talent_nodes?: { id?: number }[] }[] }>(`talent-tree/${m[1]}/playable-specialization/${m[2]}`, locale, region);
    if (!tree) throw new Error("Blizzard talent tree unreadable");
    const classNodes = toNodes(tree.class_talent_nodes);
    // Blizzard lists the hero trees' nodes inside the spec nodes too (28 extra nodes on a Shaman, in two odd clusters): they are drawn elsewhere, so out here.
    const hero = new Set((tree.hero_talent_trees ?? []).flatMap((h) => (h.hero_talent_nodes ?? []).map((n) => n.id)));
    const specNodes = toNodes((tree.spec_talent_nodes ?? []).filter((n) => !hero.has(n.id)));
    // One icon per node: the spell media of its first talent (cached with the tree for days; a missing icon leaves the node without one).
    const spells = [...new Set([...classNodes, ...specNodes].flatMap((n) => n.talents.flatMap((x) => (x.spellId ? [x.spellId] : []))))];
    const icons = new Map<number, string>();
    await Promise.all(
      spells.map(async (id) => {
        const m = await staticGet<{ assets?: { key?: string; value?: string }[] }>(`media/spell/${id}`, locale, region).catch(() => null);
        const url = m?.assets?.find((a) => a.key === "icon")?.value;
        if (url) icons.set(id, url);
      }),
    );
    for (const n of [...classNodes, ...specNodes]) {
      for (const x of n.talents) x.icon = (x.spellId && icons.get(x.spellId)) || null;
      n.icon = n.talents.find((x) => x.icon)?.icon ?? null;
    }
    cacheLife("days");
    return { classNodes, specNodes };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type ClassIcons = { classes: Record<string, string>; specs: Record<string, string> };

/**
 * Icons of the classes and specializations from the game data (media), keyed by English name ("Death Knight", "Death Knight|Blood"):
 * the names Raider.io and Warcraft Logs use. Cached for days. Null without key.
 */
export async function getClassIcons(): Promise<ClassIcons | null> {
  "use cache: remote";
  try {
    const [cIdx, sIdx] = await Promise.all([
      staticGet<{ classes?: Ref[] }>("playable-class/index", "en_US"),
      staticGet<{ character_specializations?: Ref[] }>("playable-specialization/index", "en_US"),
    ]);
    if (!cIdx?.classes?.length) throw new Error("Blizzard classes unreadable");
    const icon = async (kind: string, id: number) => (await staticGet<{ assets?: { key?: string; value?: string }[] }>(`media/${kind}/${id}`, "en_US"))?.assets?.find((a) => a.key === "icon")?.value ?? null;
    const classes: Record<string, string> = {};
    const specs: Record<string, string> = {};
    const owner = new Map<number, string>();
    // Few requests at a time: ~55 at once made Blizzard refuse most of them, which left most icons empty for a whole day.
    const inBatches = async <T,>(items: T[], run: (x: T) => Promise<void>) => {
      for (let i = 0; i < items.length; i += 6) await Promise.all(items.slice(i, i + 6).map(run));
    };
    await inBatches(cIdx.classes, async (c) => {
      if (!c.id || !c.name) return;
      const [url, detail] = await Promise.all([icon("playable-class", c.id), staticGet<{ specializations?: Ref[] }>(`playable-class/${c.id}`, "en_US")]);
      if (url) classes[c.name] = url;
      for (const sp of detail?.specializations ?? []) if (sp.id) owner.set(sp.id, c.name);
    });
    await inBatches(sIdx?.character_specializations ?? [], async (sp) => {
      const cls = sp.id ? owner.get(sp.id) : null;
      if (!sp.id || !sp.name || !cls) return;
      const url = await icon("playable-specialization", sp.id);
      if (url) specs[`${cls}|${sp.name}`] = url;
    });
    // An incomplete answer is not kept for a day: the next visit tries again.
    if (Object.keys(specs).length < 36 || Object.keys(classes).length < 13) {
      cacheLife("minutes");
      return { classes, specs };
    }
    cacheLife("days");
    return { classes, specs };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type Profession = { name: string; skill: number; max: number; primary: boolean };
/** kind: the bracket family; spec only for Shuffle and Blitz, which are rated per specialization ("Fire Mage"). */
export type PvpBracket = { label: string; kind: "2v2" | "3v3" | "rbg" | "shuffle" | "blitz"; spec: string | null; rating: number; played: number; won: number };

/** "demonhunter-havoc" or "demon-hunter-havoc" -> { cls: "Demon Hunter", spec: "Havoc" } (English names, the ones icons use). Null when the class is unknown. Pure. */
export function specFromSlug(rest: string): { cls: string; spec: string } | null {
  for (const c of CLASS_SLUGS) {
    for (const form of [c, c.replace(/-/g, "")]) {
      if (rest.startsWith(`${form}-`)) return { cls: cap(c), spec: cap(rest.slice(form.length + 1)) };
    }
  }
  return null;
}

const CLASS_SLUGS = ["death-knight", "demon-hunter", "druid", "evoker", "hunter", "mage", "monk", "paladin", "priest", "rogue", "shaman", "warlock", "warrior"];
const cap = (s: string) => s.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/** "shuffle-mage-fire" -> { kind: "shuffle", spec: "Fire Mage" }; "2v2", "3v3", "rbg" as they are. Null for anything else. Pure. */
export function parseBracket(slug: string): { kind: PvpBracket["kind"]; spec: string | null } | null {
  const s = slug.toLowerCase();
  if (s === "2v2" || s === "3v3" || s === "rbg") return { kind: s, spec: null };
  const m = s.match(/^(shuffle|blitz)-(.+)$/);
  if (!m) return null;
  const found = specFromSlug(m[2]);
  return { kind: m[1] as "shuffle" | "blitz", spec: found ? `${found.spec} ${found.cls}` : cap(m[2]) };
}
export type Extras = {
  professions: Profession[];
  achievementPoints: number | null;
  recentAchievements: { name: string; at: number }[];
  honorLevel: number | null;
  honorableKills: number | null;
  pvp: PvpBracket[];
  guild: { name: string; realmSlug: string } | null;
};

/**
 * Rest of the armory (retail): professions, achievements, PvP ratings and honor, guild. Every block optional. Past PvP seasons are not exposed
 * by Blizzard's profile API, so only the current season shows. Null without key.
 */
export async function getCharacterExtras(region: string, realm: string, name: string, locale = "fr_FR"): Promise<Extras | null> {
  "use cache";
  return loadExtras(region, `${encodeURIComponent(realm)}/${encodeURIComponent(name.toLowerCase())}`, `profile-${region}`, locale);
}

/** The same extras for a WoW Forever character (undocumented namespace: any block may be missing). */
export async function getForeverExtras(region: string, name: string, surname: string, locale = "fr_FR"): Promise<Extras | null> {
  "use cache";
  return loadExtras(region, `${encodeURIComponent(name.toLowerCase())}-${encodeURIComponent(surname.toLowerCase())}`, `profile-forever-${region}`, locale);
}

async function loadExtras(region: string, path: string, namespace: string, locale: string): Promise<Extras | null> {
  const t = await token();
  if (!t) return null;
  const base = `https://${region}.api.blizzard.com/profile/wow/character/${path}`;
  const q = `namespace=${namespace}&locale=${locale}`;
  const get = async <T>(sub: string): Promise<T | null> => {
    try {
      const r = await wfetch(`${base}${sub ? `/${sub}` : ""}?${q}`, { headers: { Authorization: `Bearer ${t}` } });
      return r.ok ? ((await r.json()) as T) : null;
    } catch {
      return null;
    }
  };
  type Named = { name?: string };
  type Tier = { skill_points?: number; max_skill_points?: number };
  type Prof = { profession?: Named; tiers?: Tier[] };
  const [profs, ach, pvp, summary] = await Promise.all([
    get<{ primaries?: Prof[]; secondaries?: Prof[] }>("professions"),
    get<{ total_points?: number; recent_events?: { achievement?: Named; timestamp?: number }[] }>("achievements"),
    get<{ honor_level?: number; honorable_kills?: number; brackets?: { href?: string }[] }>("pvp-summary"),
    get<{ guild?: { name?: string; realm?: { slug?: string } } }>(""),
  ]);
  // The summary lists every bracket the character played this season (2v2, 3v3, rbg and one per spec for Shuffle and Blitz).
  const slugs = (pvp?.brackets ?? []).flatMap((b) => {
    const slug = b.href?.split("/pvp-bracket/")[1]?.split("?")[0];
    return slug && parseBracket(slug) ? [slug] : [];
  }).slice(0, 24);
  const brackets = await Promise.all(slugs.map((slug) => get<{ rating?: number; season_match_statistics?: { played?: number; won?: number } }>(`pvp-bracket/${slug}`)));
  if (!profs && !ach && !pvp && !summary) {
    cacheLife("minutes");
    return null;
  }
  const toProf = (list: Prof[] | undefined, primary: boolean): Profession[] =>
    (list ?? []).flatMap((p) => {
      const tiers = p.tiers ?? [];
      const max = Math.max(0, ...tiers.map((x) => x.max_skill_points ?? 0));
      const best = tiers.reduce<Tier | null>((acc, x) => (!acc || (x.skill_points ?? 0) > (acc.skill_points ?? 0) ? x : acc), null);
      return p.profession?.name ? [{ name: p.profession.name, skill: best?.skill_points ?? 0, max, primary }] : [];
    });
  cacheLife("hours");
  return {
    professions: [...toProf(profs?.primaries, true), ...toProf(profs?.secondaries, false)],
    achievementPoints: typeof ach?.total_points === "number" ? ach.total_points : null,
    recentAchievements: (ach?.recent_events ?? []).flatMap((e) => (e.achievement?.name ? [{ name: e.achievement.name, at: e.timestamp ?? 0 }] : [])).slice(0, 6),
    honorLevel: pvp?.honor_level ?? null,
    honorableKills: pvp?.honorable_kills ?? null,
    pvp: brackets.flatMap((b, i): PvpBracket[] => {
      const k = parseBracket(slugs[i]);
      return b?.rating && k ? [{ label: slugs[i], kind: k.kind, spec: k.spec, rating: b.rating, played: b.season_match_statistics?.played ?? 0, won: b.season_match_statistics?.won ?? 0 }] : [];
    }),
    guild: summary?.guild?.name && summary.guild.realm?.slug ? { name: summary.guild.name, realmSlug: summary.guild.realm.slug } : null,
  };
}

export type GuildMember = { name: string; level: number; rank: number; realmSlug: string; cls: string | null; raceId: number | null };
/** Blizzard class ids, as English names (the ones the class icons are keyed by). */
const CLASS_BY_ID: Record<number, string> = { 1: "Warrior", 2: "Paladin", 3: "Hunter", 4: "Rogue", 5: "Priest", 6: "Death Knight", 7: "Shaman", 8: "Mage", 9: "Warlock", 10: "Monk", 11: "Druid", 12: "Demon Hunter", 13: "Evoker" };

/** Race names by id in a language (static game data, cached for days). Empty when Blizzard does not answer. */
export async function getRaceNames(locale = "fr_FR"): Promise<Record<number, string>> {
  "use cache";
  try {
    const idx = await staticGet<{ races?: Ref[] }>("playable-race/index", locale);
    const out: Record<number, string> = {};
    for (const r of idx?.races ?? []) if (r.id && r.name) out[r.id] = r.name;
    if (Object.keys(out).length > 20) cacheLife("days");
    else cacheLife("seconds");
    return out;
  } catch {
    cacheLife("seconds");
    return {};
  }
}
export type Guild = { name: string; realm: string; faction: string; members: number; achievementPoints: number | null; roster: GuildMember[] };

/** A guild and its roster (retail, public). Null when unknown or unreachable. */
export async function getGuild(region: string, realm: string, name: string, locale = "fr_FR"): Promise<Guild | null> {
  "use cache";
  const t = await token();
  if (!t) return null;
  const slug = name.toLowerCase().trim().replace(/['’]/g, "").replace(/\s+/g, "-");
  const base = `https://${region}.api.blizzard.com/data/wow/guild/${encodeURIComponent(realm)}/${encodeURIComponent(slug)}`;
  const q = `namespace=profile-${region}&locale=${locale}`;
  try {
    type Named = { name?: string };
    const [g, r] = await Promise.all([
      wfetch(`${base}?${q}`, { headers: { Authorization: `Bearer ${t}` } }).then((x) => (x.ok ? (x.json() as Promise<{ name?: string; realm?: Named; faction?: Named; member_count?: number; achievement_points?: number }>) : null)),
      wfetch(`${base}/roster?${q}`, { headers: { Authorization: `Bearer ${t}` } }).then((x) => (x.ok ? (x.json() as Promise<{ members?: { character?: { name?: string; level?: number; realm?: { slug?: string }; playable_class?: { id?: number }; playable_race?: { id?: number } }; rank?: number }[] }>) : null)),
    ]);
    if (!g?.name) {
      cacheLife("minutes");
      return null;
    }
    cacheLife("hours");
    return {
      name: g.name,
      realm: g.realm?.name ?? realm,
      faction: g.faction?.name ?? "",
      members: g.member_count ?? r?.members?.length ?? 0,
      achievementPoints: g.achievement_points ?? null,
      roster: (r?.members ?? []).flatMap((m) => (m.character?.name ? [{ name: m.character.name, level: m.character.level ?? 0, rank: m.rank ?? 99, realmSlug: m.character.realm?.slug ?? realm, cls: CLASS_BY_ID[m.character.playable_class?.id ?? 0] ?? null, raceId: m.character.playable_race?.id ?? null }] : [])).sort((a, b) => a.rank - b.rank || b.level - a.level),
    };
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type ForeverGuildMember = { name: string; slug: string; level: number; rank: number; cls: string | null; raceId: number | null; faction: string };
export type ForeverGuild = { name: string; faction: string; members: number; achievementPoints: number | null; roster: ForeverGuildMember[] };

/**
 * A WoW Forever guild and its roster (public, namespace profile-forever). Guilds have no realm there: the slug is the name. Each member comes with
 * class, race, faction and rank, and a slug that opens the character's sheet. Null when unknown or unreachable.
 */
/** Slugs a guild name may have at Blizzard: lower case, spaces to dashes, accents and apostrophes kept or dropped. */
export function foreverGuildSlugs(name: string): string[] {
  const base = name.toLowerCase().trim().replace(/['’]/g, "").replace(/\s+/g, "-");
  const plain = base.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const kept = name.toLowerCase().trim().replace(/\s+/g, "-");
  return [...new Set([base, plain, kept])].filter(Boolean);
}

export async function getForeverGuild(region: string, name: string, locale = "fr_FR"): Promise<ForeverGuild | null> {
  "use cache";
  const t = await token();
  if (!t) return null;
  const slugs = foreverGuildSlugs(name);
  const q = `namespace=profile-forever-${region}&locale=${locale}`;
  try {
    let base = "";
    // Spelling is forgiving: with or without accents, apostrophes and dashes.
    for (const slug of slugs) {
      const b = `https://${region}.api.blizzard.com/data/wow/guild/${encodeURIComponent(slug)}`;
      const ok = await wfetch(`${b}?${q}`, { headers: { Authorization: `Bearer ${t}` } }).then((x) => x.ok).catch(() => false);
      if (ok) {
        base = b;
        break;
      }
    }
    if (!base) {
      cacheLife("minutes");
      return null;
    }
    type Raw = { name?: string; faction?: { name?: string }; member_count?: number; achievement_points?: number };
    type Roster = { members?: { character?: { name?: string; slug?: string; level?: number; playable_class?: { id?: number }; playable_race?: { id?: number }; faction?: { type?: string } }; rank?: number }[] };
    const [g, r] = await Promise.all([
      wfetch(`${base}?${q}`, { headers: { Authorization: `Bearer ${t}` } }).then((x) => (x.ok ? (x.json() as Promise<Raw>) : null)),
      wfetch(`${base}/roster?${q}`, { headers: { Authorization: `Bearer ${t}` } }).then((x) => (x.ok ? (x.json() as Promise<Roster>) : null)),
    ]);
    if (!g?.name) {
      cacheLife("minutes");
      return null;
    }
    cacheLife("hours");
    return {
      name: g.name,
      faction: g.faction?.name ?? "",
      members: g.member_count ?? r?.members?.length ?? 0,
      achievementPoints: g.achievement_points ?? null,
      roster: (r?.members ?? [])
        .flatMap((m) => (m.character?.name && m.character.slug ? [{ name: m.character.name, slug: m.character.slug, level: m.character.level ?? 0, rank: m.rank ?? 99, cls: CLASS_BY_ID[m.character.playable_class?.id ?? 0] ?? null, raceId: m.character.playable_race?.id ?? null, faction: m.character.faction?.type ?? "" }] : []))
        .sort((a, b) => a.rank - b.rank || b.level - a.level),
    };
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type PvpEntry = { rank: number; name: string; realmSlug: string; faction: string; rating: number; played: number; won: number; cls?: string; spec?: string };
export const PVP_BRACKETS = ["2v2", "3v3", "shuffle", "blitz", "rbg"] as const;
export type PvpBracketId = (typeof PVP_BRACKETS)[number];
/** Solo Shuffle and Blitz have one ladder per specialization (class and spec come with the entry); the others are one ladder. */
export const isSpecBracket = (b: PvpBracketId) => b === "shuffle" || b === "blitz";

type RawBoard = { entries?: { character?: { name?: string; realm?: { slug?: string } }; faction?: { type?: string }; rank?: number; rating?: number; season_match_statistics?: { played?: number; won?: number } }[] };
const toEntries = (lb: RawBoard, spec?: { cls: string; spec: string }): PvpEntry[] =>
  (lb.entries ?? []).flatMap((e) =>
    e.character?.name && e.character.realm?.slug ? [{ rank: e.rank ?? 0, name: e.character.name, realmSlug: e.character.realm.slug, faction: e.faction?.type ?? "", rating: e.rating ?? 0, played: e.season_match_statistics?.played ?? 0, won: e.season_match_statistics?.won ?? 0, ...spec }] : [],
  );

/**
 * Top of the current PvP season for a bracket (dynamic game data), best first, at most `limit` entries (the sample the tier lists read).
 * 2v2, 3v3 and rated battlegrounds: one ladder, class not in the feed. Shuffle and Blitz: the ladders of every spec merged by rating,
 * with class and spec. Null when unreachable.
 */
/** The last ladder read for each bracket: served when a later read fails, so one bad minute never empties the PvP pages. Per server process. */
const lastLadder = new Map<string, { season: number; entries: PvpEntry[]; at: number }>();

export async function getPvpLeaderboard(bracket: PvpBracketId, region = "eu", locale = "fr_FR", limit = 100): Promise<{ season: number; entries: PvpEntry[]; at: number } | null> {
  "use cache: remote";
  const memo = `${bracket}|${region}`;
  const t = await token();
  if (!t) return null;
  const get = async <T>(path: string): Promise<T | null> => {
    const r = await wfetch(`https://${region}.api.blizzard.com/data/wow/${path}?namespace=dynamic-${region}&locale=${locale}`, { headers: { Authorization: `Bearer ${t}` } });
    return r.ok ? ((await r.json()) as T) : null;
  };
  try {
    const idx = await get<{ current_season?: { id?: number } }>("pvp-season/index");
    const id = idx?.current_season?.id;
    if (!id) throw new Error("Blizzard PvP season unreadable");
    let entries: PvpEntry[];
    if (isSpecBracket(bracket)) {
      const list = await get<{ leaderboards?: { key?: { href?: string } }[] }>(`pvp-season/${id}/pvp-leaderboard/index`);
      const slugs = (list?.leaderboards ?? []).flatMap((l) => {
        const slug = l.key?.href?.split("/pvp-leaderboard/")[1]?.split("?")[0] ?? "";
        const spec = slug.startsWith(`${bracket}-`) ? specFromSlug(slug.slice(bracket.length + 1)) : null;
        return spec ? [{ slug, spec }] : [];
      });
      if (slugs.length === 0) throw new Error(`Blizzard has no ${bracket} ladder`);
      const boards = await Promise.all(slugs.map(async ({ slug, spec }) => toEntries((await get<RawBoard>(`pvp-season/${id}/pvp-leaderboard/${slug}`)) ?? {}, spec).slice(0, 150)));
      entries = boards.flat().sort((a, b) => b.rating - a.rating).map((e, i) => ({ ...e, rank: i + 1 }));
    } else {
      const lb = await get<RawBoard>(`pvp-season/${id}/pvp-leaderboard/${bracket}`);
      if (!lb) throw new Error("Blizzard PvP leaderboard unreadable");
      entries = toEntries(lb);
    }
    if (entries.length === 0) throw new Error(`Blizzard ${bracket} ladder is empty`);
    const done = { season: id, entries: entries.slice(0, limit), at: Date.now() };
    lastLadder.set(`${memo}|${limit}`, done);
    cacheLife("hours");
    return done;
  } catch (e) {
    console.error(e);
    // A failure is kept for seconds only, and the last good ladder (if this process has one) stands in.
    cacheLife({ stale: 0, revalidate: 20, expire: 60 });
    return lastLadder.get(`${memo}|${limit}`) ?? null;
  }
}

export type Loadout = { slot: string; enchant: string | null; gems: string[] }[];
export type PlayerLoadout = { gear: Loadout; talents: { id: number; name: string }[] };

/**
 * What a player wears and plays right now: enchant and gems of each equipped item (names) and the talents of the active loadout.
 * Two calls (equipment, specializations). Retail. Null when the character is unreadable. Cached for hours.
 */
export async function getPlayerLoadout(region: string, realmSlug: string, name: string, locale = "fr_FR"): Promise<PlayerLoadout | null> {
  "use cache";
  const t = await token();
  if (!t) return null;
  const base = `https://${region}.api.blizzard.com/profile/wow/character/${encodeURIComponent(realmSlug)}/${encodeURIComponent(name.toLowerCase())}`;
  const get = async <T>(sub: string): Promise<T | null> => {
    try {
      const r = await wfetch(`${base}/${sub}?namespace=profile-${region}&locale=${locale}`, { headers: { Authorization: `Bearer ${t}` } });
      return r.ok ? ((await r.json()) as T) : null;
    } catch {
      return null;
    }
  };
  type Named = { name?: string; type?: string };
  const [eq, sp] = await Promise.all([
    get<{ equipped_items?: { slot?: Named; enchantments?: { display_string?: string }[]; sockets?: { item?: Named }[] }[] }>("equipment"),
    get<{ specializations?: { loadouts?: { is_active?: boolean; selected_class_talents?: RawTalent[]; selected_spec_talents?: RawTalent[] }[] }[]; active_specialization?: Named }>("specializations"),
  ]);
  if (!eq?.equipped_items) {
    cacheLife("minutes");
    return null;
  }
  type RawTalent = { tooltip?: { talent?: { id?: number; name?: string } } };
  const active = sp?.specializations?.find((s) => (s as { specialization?: Named }).specialization?.name === sp.active_specialization?.name) ?? sp?.specializations?.[0];
  const l = active?.loadouts?.find((x) => x.is_active) ?? active?.loadouts?.[0];
  cacheLife("hours");
  return {
    gear: eq.equipped_items.map((i) => ({ slot: i.slot?.type ?? "", enchant: cleanGameText(i.enchantments?.[0]?.display_string ?? "") || null, gems: (i.sockets ?? []).flatMap((s) => (s.item?.name ? [s.item.name] : [])) })),
    talents: [...(l?.selected_class_talents ?? []), ...(l?.selected_spec_talents ?? [])].flatMap((x) => (x.tooltip?.talent?.id && x.tooltip.talent.name ? [{ id: x.tooltip.talent.id, name: x.tooltip.talent.name }] : [])),
  };
}

/**
 * The names of a set of items in one language, kept as ONE cache entry for the whole set (a spec's build) instead of one per item.
 * Ids that cannot be read are simply missing from the answer. Empty without a key.
 */
export async function getItemNames(ids: number[], locale = "fr_FR"): Promise<Record<number, string>> {
  "use cache";
  const out: Record<number, string> = {};
  if (!hasBlizzardKey()) {
    cacheLife("minutes");
    return out;
  }
  for (let i = 0; i < ids.length; i += 8)
    await Promise.all(
      ids.slice(i, i + 8).map(async (id) => {
        try {
          const it = await staticGet<{ name?: string }>(`item/${id}`, locale);
          if (it?.name) out[id] = it.name;
        } catch (e) {
          console.error(e);
        }
      }),
    );
  cacheLife({ stale: 3600, revalidate: 259200, expire: 604800 });
  return out;
}

export type ItemOrigin = { kind: "dungeon" | "raid"; instanceId: number; instance: string; boss: string };

/**
 * Where an item of the current expansion drops: the boss and the dungeon or raid, read from the journal entries the loot pages already cache
 * (one read per instance, nothing new is written for this). Null when the item is not in the current journal (PvP, crafted, older content).
 */
export async function getItemOrigin(id: number, locale = "fr_FR"): Promise<ItemOrigin | null> {
  const exp = await getCurrentExpansion(locale);
  if (!exp) return null;
  const all = [...exp.dungeons.map((i) => ({ ...i, kind: "dungeon" as const })), ...exp.raids.map((i) => ({ ...i, kind: "raid" as const }))];
  const loot = await Promise.all(all.map((i) => getInstanceLoot(i.id, locale)));
  for (let k = 0; k < all.length; k++) {
    const boss = loot[k]?.bosses.find((b) => b.items.some((x) => x.id === id));
    if (boss) return { kind: all[k].kind, instanceId: all[k].id, instance: loot[k]!.name || all[k].name, boss: boss.name };
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// WoW Forever auction houses (namespace dynamic-forever, not documented by Blizzard: found by trial, may change).
// The shapes below were read from the Blizzard forum thread "WoW: Forever API: what works so far"; every read is
// defensive and answers null / empty when Blizzard answers otherwise.
// ---------------------------------------------------------------------------------------------------------------

export type ForeverRuleset = { id: number; name: string };
export type ForeverHouse = { id: number; name: string };
export type ForeverAuctionIndex = { rulesets: ForeverRuleset[]; houses: ForeverHouse[] };
export type ForeverPrice = { id: number; min: number; median: number; qty: number; listings: number };

async function dyn<T>(region: string, path: string, locale: string): Promise<T | null> {
  const t = await token();
  if (!t) return null;
  const res = await wfetch(`https://${region}.api.blizzard.com/data/wow/${path}${path.includes("?") ? "&" : "?"}namespace=dynamic-forever-${region}&locale=${locale}`, { headers: { Authorization: `Bearer ${t}` } });
  if (!res.ok) return null;
  // An auction house answer can weigh tens of MB once unzipped: refuse the huge ones before parsing (the heap is shared with the whole site).
  if (Number(res.headers.get("content-length") ?? 0) > MAX_DYN_BYTES) {
    await res.body?.cancel();
    throw new Error("Blizzard Forever answer too large");
  }
  return (await res.json()) as T;
}
const MAX_DYN_BYTES = 12 * 1024 * 1024;

/** Rulesets (the replacement of realms) and the auction houses of the first one. Houses: ids found in the answer, else the known range (110-125). */
export async function getForeverAuctionIndex(region: string, locale = "fr_FR", ruleset?: number): Promise<ForeverAuctionIndex | null> {
  "use cache: remote";
  try {
    const idx = await dyn<unknown>(region, "ruleset/index", locale);
    const rulesets: ForeverRuleset[] = [];
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") {
        const o = v as { id?: unknown; name?: unknown };
        if (typeof o.id === "number" && typeof o.name === "string" && !rulesets.some((r) => r.id === o.id)) rulesets.push({ id: o.id, name: o.name });
        Object.values(o).forEach(walk);
      }
    };
    walk(idx);
    if (rulesets.length === 0) {
      for (const m of JSON.stringify(idx ?? {}).matchAll(/ruleset\/(\d+)/g)) if (!rulesets.some((r) => r.id === Number(m[1]))) rulesets.push({ id: Number(m[1]), name: `Ruleset ${m[1]}` });
    }
    if (rulesets.length === 0) throw new Error("Blizzard Forever rulesets unreadable");
    const rs = ruleset && rulesets.some((r) => r.id === ruleset) ? ruleset : rulesets[0].id;
    const list = await dyn<unknown>(region, `ruleset/${rs}/auctions/`, locale);
    // The list is { auctions: [{ key, name, id }] }; the names are "Alliance Auction House", "Horde…", "Blackwater…" (five of each).
    const named = ((list as { auctions?: { id?: number; name?: unknown }[] } | null)?.auctions ?? []).flatMap((h) => (typeof h.id === "number" ? [{ id: h.id, name: typeof h.name === "string" ? h.name : "" }] : []));
    const ids = [...new Set([...JSON.stringify(list ?? {}).matchAll(/auctions\/(\d+)/g)].map((m) => Number(m[1])))];
    const houses: ForeverHouse[] = named.length ? named : (ids.length ? ids : [110, 111, 113, 114, 116, 117, 119, 120, 121, 123, 124, 125]).map((id) => ({ id, name: "" }));
    cacheLife("hours");
    return { rulesets, houses };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** Prices of one auction house, per item: lowest unit price (copper), median, quantity and number of listings. Commodities and auctions together. */
export function getForeverPrices(region: string, ruleset: number, house: number): Promise<ForeverPrice[] | null> {
  // Kept in this process (4 houses at most, one hour, ONE download at a time for the whole site), NOT in the "use cache" store: a house is a
  // list of thousands of items, and ~50 of them (houses x rulesets x regions) would flush the small cache and download tens of MB each time.
  const key = `${region}/${ruleset}/${house}`;
  const hit = AH.get(key);
  if (hit) {
    AH.delete(key);
    AH.set(key, hit);
    return hit;
  }
  const run = AH_QUEUE.then(() => loadPricesKept(region, ruleset, house));
  AH_QUEUE = run.then(() => undefined, () => undefined);
  AH.set(key, run);
  while (AH.size > 4) AH.delete(AH.keys().next().value as string);
  const forget = () => AH.get(key) === run && AH.delete(key);
  // A failed or empty answer is not kept (ask again at the next visit); a good one for an hour.
  run.then((list) => (list && list.length ? void setTimeout(forget, 60 * 60 * 1000).unref() : forget()), forget);
  return run;
}
const AH = new Map<string, Promise<ForeverPrice[] | null>>();
let AH_QUEUE: Promise<void> = Promise.resolve();

/** When (ms since epoch) the prices of a house were read from Blizzard, as far as this process knows. */
const AH_AT = new Map<string, number>();
export const getForeverPricesAt = (region: string, house: number): number | null => AH_AT.get(`${region}/${house}`) ?? null;
const REFRESHING = new Set<string>();
const REFRESH_TRY = new Map<string, number>();

/**
 * The prices of a house, from the database whenever it holds a copy, even an old one: it is shown at once with its time
 * (see getForeverPricesAt) and, when over an hour old, a download from Blizzard replaces it in the background. Only the very first
 * visitor of a house never read before waits for the download. Rows are stored as plain arrays [id, min, median, qty, listings].
 */
async function loadPricesKept(region: string, ruleset: number, house: number): Promise<ForeverPrice[] | null> {
  const name = `wow-forever-ah/${region}/${house}`;
  const key = `${region}/${house}`;
  const db = await getDb().catch(() => null);
  const download = async () => {
    const list = await loadForeverPrices(region, ruleset, house);
    if (list && list.length > 0) {
      AH_AT.set(key, Date.now());
      if (db) await saveSnapshot(db, name, list.map((r) => [r.id, r.min, r.median, r.qty, r.listings])).catch((e) => console.error(e));
    }
    return list;
  };
  if (db) {
    try {
      const rows = await db.query<{ data: number[][]; fresh: boolean; at: string }>(`SELECT data, saved_at > now() - interval '55 minutes' AS fresh, saved_at AS at FROM api_snapshot WHERE name = $1`, [name]);
      const row = rows[0];
      if (row && Array.isArray(row.data) && row.data.length > 0) {
        AH_AT.set(key, new Date(row.at).getTime());
        // A refresh that failed is not tried again for 10 minutes (else every visit would start a 12 MB download that fails the same way).
        if (!row.fresh && !REFRESHING.has(key) && Date.now() - (REFRESH_TRY.get(key) ?? 0) > 10 * 60_000) {
          REFRESHING.add(key);
          REFRESH_TRY.set(key, Date.now());
          after(async () => {
            try {
              // Through the same queue as the visitors' downloads: still one download at a time for the whole site.
              const run = AH_QUEUE.then(download);
              AH_QUEUE = run.then(() => undefined, () => undefined);
              const list = await run;
              if (list && list.length > 0) AH.delete(`${region}/${ruleset}/${house}`); // the next visit reads the new copy
            } catch (e) {
              console.error(e);
            } finally {
              REFRESHING.delete(key);
            }
          });
        }
        return row.data.map(([id, min, median, qty, listings]) => ({ id, min, median, qty, listings }));
      }
    } catch (e) {
      console.error(e);
    }
  }
  return download();
}
async function loadForeverPrices(region: string, ruleset: number, house: number, locale = "fr_FR"): Promise<ForeverPrice[] | null> {
  try {
    const [c, a] = await Promise.all([dyn<unknown>(region, `ruleset/${ruleset}/auctions/${house}/commodities`, locale).catch(() => null), dyn<unknown>(region, `ruleset/${ruleset}/auctions/${house}`, locale).catch(() => null)]);
    if (!c && !a) throw new Error("Blizzard Forever auctions unreadable");
    const byItem = new Map<number, { prices: number[]; qty: number }>();
    for (const src of [c, a] as ({ auctions?: unknown } | null)[]) {
      for (const x of (src?.auctions as { item?: { id?: number }; quantity?: number; unit_price?: number; buyout?: number; bid?: number }[] | undefined) ?? []) {
        const id = x.item?.id;
        const qty = x.quantity ?? 1;
        const unit = x.unit_price ?? (x.buyout ? Math.round(x.buyout / qty) : x.bid ? Math.round(x.bid / qty) : 0);
        if (!id || !unit) continue;
        const e = byItem.get(id) ?? { prices: [], qty: 0 };
        e.prices.push(unit);
        e.qty += qty;
        byItem.set(id, e);
      }
    }
    if (byItem.size === 0) return [];
    return [...byItem.entries()].map(([id, e]) => {
      const s = [...e.prices].sort((p, q) => p - q);
      return { id, min: s[0], median: s[Math.floor(s.length / 2)], qty: e.qty, listings: s.length };
    });
  } catch (e) {
    console.error(e);
    return null;
  }
}


/** Ids of the items whose name contains `name` (retail item search: Forever's own search is broken). At most 40, empty when nothing matches or Blizzard does not answer. */
export async function searchItemIds(name: string, locale = "fr_FR", region = "eu"): Promise<number[]> {
  "use cache";
  const t = await token();
  const q = name.trim().slice(0, 60);
  if (!t || q.length < 2) return [];
  try {
    const res = await wfetch(`https://${region}.api.blizzard.com/data/wow/search/item?namespace=static-${region}&name.${locale}=${encodeURIComponent(q)}&orderby=id&_pageSize=40`, { headers: { Authorization: `Bearer ${t}` } });
    if (!res.ok) return [];
    const j = (await res.json()) as { results?: { data?: { id?: number } }[] };
    cacheLife("days");
    return (j.results ?? []).flatMap((r) => (typeof r.data?.id === "number" ? [r.data.id] : []));
  } catch {
    cacheLife("minutes");
    return [];
  }
}
