import { cacheLife } from "next/cache";
import { wfetch } from "./http";
import { token, isSpecBracket, type PvpBracketId } from "@/games/wow/blizzard";
import { getPvpSpecUsage } from "@/games/wow/pvp";
import { cleanGameText } from "@/games/wow/game-text";
import { toSecondary, type SecondaryStat } from "@/games/wow/secondary";
import { buildStats, type BuildItem, type BuildStats, type Info, type TalentPick, type TopBuild } from "@/games/wow/topbuilds";

/**
 * "What the best players of a spec wear and pick", per PvP ladder, read from Blizzard (character equipment and
 * specializations of the best players of the spec). Everything that parses is pure and tested on simulated profiles;
 * the fetching is one cache entry per ladder and spec (see getPvpSpecBuild).
 */

export type Lang = "fr" | "en";
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const LOCALE = { en: "en_GB", fr: "fr_FR" } as const;

/** A Blizzard text read without a locale is an object keyed by locale: pick the language, fall back to English. Pure. */
export function loc(v: unknown, lang: Lang): string | null {
  if (typeof v === "string") return v || null;
  const o = obj(v);
  if (!o) return null;
  const x = o[LOCALE[lang]] ?? o.en_US ?? o.en_GB;
  return typeof x === "string" && x ? x : null;
}

/** "Enchanted: Enchant Helm - Empowered Blessing of Speed |A:…|a" -> "Empowered Blessing of Speed". Pure. */
export function cleanEnchant(s: string): string {
  let t = cleanGameText(s);
  const colon = t.indexOf(":");
  if (colon >= 0 && colon < 24) t = t.slice(colon + 1).trim();
  const parts = t.split(/\s[-–—]\s/);
  t = parts[parts.length - 1].trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const SLOT_KEY: Record<string, string> = { HEAD: "head", NECK: "neck", SHOULDER: "shoulder", BACK: "back", CHEST: "chest", WRIST: "wrist", HANDS: "hands", WAIST: "waist", LEGS: "legs", FEET: "feet", FINGER_1: "finger1", FINGER_2: "finger2", TRINKET_1: "trinket1", TRINKET_2: "trinket2", MAIN_HAND: "mainhand", OFF_HAND: "offhand" };

/** The equipped items of a character (Blizzard "equipment" JSON read without a locale) as build items, in one language. Pure. */
export function toItems(equipment: unknown, lang: Lang): Record<string, BuildItem> {
  const out: Record<string, BuildItem> = {};
  for (const raw of arr(obj(equipment)?.equipped_items)) {
    const it = obj(raw);
    const key = SLOT_KEY[String(obj(it?.slot)?.type)];
    const id = num(obj(it?.item)?.id);
    if (!it || !key || !id) continue;
    const ench = obj(arr(it.enchantments)[0]);
    const enchText = ench ? loc(ench.display_string, lang) : null;
    const eid = ench ? num(ench.enchantment_id) : null;
    const gems = arr(it.sockets).flatMap((s) => {
      const g = obj(obj(s)?.item);
      const gid = num(g?.id);
      return g && gid ? [{ id: gid, name: loc(g.name, lang) ?? `#${gid}` }] : [];
    });
    const setName = loc(obj(obj(it.set)?.item_set)?.name, lang);
    const limit = typeof it.limit_category === "string" ? it.limit_category : "";
    out[key] = {
      id,
      name: loc(it.name, lang) ?? `#${id}`,
      ilvl: num(obj(it.level)?.value) ?? 0,
      enchant: eid,
      gems: gems.map((g) => g.id),
      gemInfo: gems.map((g) => ({ id: g.id, name: g.name, icon: null })),
      enchantInfo: eid && enchText ? { id: eid, name: cleanEnchant(enchText), icon: null } : null,
      set: setName,
      craft: it.modified_crafting_stat != null && arr(it.modified_crafting_stat).length > 0,
      embellished: /embellished/i.test(limit),
    };
  }
  return out;
}

type Sel = { node: number; talentId: number | null; spellId: number | null; name: Record<Lang, string> | null; desc: Record<Lang, string> | null };
export type Loadout = { specId: number | null; specName: string | null; heroTree: number | null; code: string | null; class: Sel[]; spec: Sel[]; hero: Sel[]; pvp: { id: number; spellId: number | null; name: Record<Lang, string> }[] };

const names = (v: unknown): Record<Lang, string> | null => {
  const en = loc(v, "en");
  return en ? { en, fr: loc(v, "fr") ?? en } : null;
};
const sels = (v: unknown): Sel[] =>
  arr(v).flatMap((x) => {
    const o = obj(x);
    const node = num(o?.id);
    if (!o || !node) return [];
    const tip = obj(o.tooltip);
    const talent = obj(tip?.talent);
    return [{ node, talentId: num(talent?.id), spellId: num(obj(obj(tip?.spell_tooltip)?.spell)?.id), name: names(talent?.name), desc: names(obj(tip?.spell_tooltip)?.description) }];
  });

/** The active loadout of the character's active spec (Blizzard "specializations" JSON, no locale). Null when there is none. Pure. */
export function toLoadout(specs: unknown): Loadout | null {
  const root = obj(specs);
  const active = obj(root?.active_specialization);
  const list = arr(root?.specializations).map(obj);
  const sp = list.find((s) => num(obj(s?.specialization)?.id) === num(active?.id)) ?? list[0];
  if (!sp) return null;
  const l = obj(arr(sp.loadouts).map(obj).find((x) => x?.is_active)) ?? obj(arr(sp.loadouts)[0]);
  if (!l) return null;
  const pvp = arr(sp.pvp_talent_slots).flatMap((s) => {
    const t = obj(obj(obj(s)?.selected)?.talent);
    const id = num(t?.id);
    const nm = names(t?.name);
    return id && nm ? [{ id, spellId: num(obj(obj(obj(obj(s)?.selected)?.spell_tooltip)?.spell)?.id), name: nm }] : [];
  });
  return {
    specId: num(obj(sp.specialization)?.id),
    specName: loc(obj(sp.specialization)?.name, "en"),
    heroTree: num(obj(root?.active_hero_talent_tree)?.id),
    code: typeof l.talent_loadout_code === "string" ? l.talent_loadout_code : null,
    class: sels(l.selected_class_talents),
    spec: sels(l.selected_spec_talents),
    hero: sels(l.selected_hero_talents),
    pvp,
  };
}

/** Where every talent node of a spec sits (class, spec and the three hero trees). Position units are those of the talent tree component. */
export type Layout = Map<number, { x: number; y: number; sub: number }>;

/** One player as a build in one language, with talent entries listed per node (shared across the players by buildEntries). Pure. */
export function toPvpBuild(p: { name: string; realm: string; cls: string; spec: string; race: string | null; equipment: unknown; loadout: Loadout; entries: Map<number, string[]>; secondary?: SecondaryStat[] | null }, lang: Lang, layout: Layout, icons: Map<number, string>): TopBuild | null {
  const items = toItems(p.equipment, lang);
  if (Object.keys(items).length === 0) return null;
  const nodes: TalentPick[] = [];
  const all: { s: Sel; sub: number; kind: "class" | "spec" | "hero" }[] = [...p.loadout.class.map((s) => ({ s, sub: 0, kind: "class" as const })), ...p.loadout.spec.map((s) => ({ s, sub: 0, kind: "spec" as const })), ...p.loadout.hero.map((s) => ({ s, sub: p.loadout.heroTree ?? 1, kind: "hero" as const }))];
  for (const { s, sub, kind } of all) {
    const pos = layout.get(s.node);
    if (!pos) continue;
    const key = s.talentId ?? 0;
    const list = p.entries.get(s.node) ?? [];
    const idx = Math.max(0, list.indexOf(String(key)));
    nodes.push({
      id: s.node,
      x: pos.x,
      y: pos.y,
      sub: pos.sub || sub,
      kind,
      entry: idx,
      entries: list.map((k) => ({ name: nameOf.get(`${s.node}|${k}|${lang}`) ?? "—", icon: icons.get(spellOf.get(`${s.node}|${k}`) ?? 0) ?? null, spellId: spellOf.get(`${s.node}|${k}`) ?? null, desc: descOf.get(`${s.node}|${k}|${lang}`) ?? null })),
    });
  }
  const ilvls = Object.values(items).map((i) => i.ilvl).filter((x) => x > 0);
  return {
    name: p.name,
    realm: p.realm,
    region: "eu",
    cls: p.cls,
    spec: p.spec,
    ilvl: ilvls.length ? Math.round(ilvls.reduce((a, b) => a + b, 0) / ilvls.length) : null,
    race: p.race,
    code: p.loadout.code,
    talents: all.flatMap(({ s }) => (s.name ? [s.name[lang]] : [])),
    nodes,
    items,
    pvp: p.loadout.pvp.map((x) => ({ id: x.id, name: x.name[lang], icon: icons.get(x.spellId ?? 0) ?? null })),
    secondary: p.secondary,
  };
}

// Lookup tables filled while reading players, keyed by node|talent(|lang) (module level, rebuilt by every cached read).
const nameOf = new Map<string, string>();
const spellOf = new Map<string, number>();
const descOf = new Map<string, string>();

/** Registers the talents a set of players took on each node, in a stable order (by talent id), so entry indexes agree across players. Pure besides the lookup tables. */
export function buildEntries(loadouts: Loadout[]): Map<number, string[]> {
  const byNode = new Map<number, Map<number, Sel>>();
  for (const l of loadouts)
    for (const s of [...l.class, ...l.spec, ...l.hero]) {
      const m = byNode.get(s.node) ?? new Map<number, Sel>();
      m.set(s.talentId ?? 0, s);
      byNode.set(s.node, m);
    }
  const out = new Map<number, string[]>();
  for (const [node, m] of byNode) {
    const keys = [...m.keys()].sort((a, b) => a - b);
    out.set(node, keys.map(String));
    for (const k of keys) {
      const s = m.get(k)!;
      for (const lang of ["fr", "en"] as const) {
        nameOf.set(`${node}|${k}|${lang}`, s.name?.[lang] ?? "—");
        if (s.desc?.[lang]) descOf.set(`${node}|${k}|${lang}`, s.desc[lang].replace(/\r?\n+/g, " ").slice(0, 400));
      }
      if (s.spellId) spellOf.set(`${node}|${k}`, s.spellId);
    }
  }
  return out;
}

export type PvpBuild = { players: number; season: number; /** When it was read (ms). */ at: number; stats: Record<Lang, BuildStats> };

async function bget<T>(url: string, t: string): Promise<T | null> {
  try {
    const r = await wfetch(url, { headers: { Authorization: `Bearer ${t}` } });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

async function pool<T, R>(xs: T[], size: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < xs.length; i += size) out.push(...(await Promise.all(xs.slice(i, i + size).map(f))));
  return out;
}

/** Node positions of a spec's talent trees (static game data, one cached read per spec for days). Null when unreadable. */
export async function getLayout(specId: number): Promise<[number, { x: number; y: number; sub: number }][] | null> {
  "use cache: remote";
  const t = await token();
  if (!t) return null;
  try {
    const index = await bget<{ spec_talent_trees?: { key?: { href?: string } }[] }>("https://eu.api.blizzard.com/data/wow/talent-tree/index?namespace=static-eu", t);
    const href = index?.spec_talent_trees?.map((x) => x.key?.href ?? "").find((h) => new RegExp(`/playable-specialization/${specId}(?:\\?|$)`).test(h));
    const m = href?.match(/talent-tree\/(\d+)\/playable-specialization\/(\d+)/);
    if (!m) throw new Error(`Blizzard talent tree: spec ${specId} not found`);
    const tree = await bget<{ class_talent_nodes?: unknown[]; spec_talent_nodes?: unknown[]; hero_talent_trees?: { id?: number; hero_talent_nodes?: unknown[] }[] }>(`https://eu.api.blizzard.com/data/wow/talent-tree/${m[1]}/playable-specialization/${m[2]}?namespace=static-eu`, t);
    if (!tree) throw new Error("Blizzard talent tree unreadable");
    const out: [number, { x: number; y: number; sub: number }][] = [];
    const add = (nodes: unknown[] | undefined, sub: number) => {
      for (const n of nodes ?? []) {
        const o = obj(n);
        const id = num(o?.id);
        const x = num(o?.raw_position_x);
        const y = num(o?.raw_position_y);
        if (id && x != null && y != null) out.push([id, { x, y, sub }]);
      }
    };
    add(tree.class_talent_nodes, 0);
    add(tree.spec_talent_nodes, 0);
    for (const h of tree.hero_talent_trees ?? []) add(h.hero_talent_nodes, h.id ?? 1);
    cacheLife("days");
    return out;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

const slugPart = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
export const PVP_BUILD_SAMPLE = 30;

/**
 * The best players of one spec on one ladder and what they wear and pick. ONE cache entry per ladder and spec (24 h), both languages inside.
 * Players: the spec's own Shuffle or Blitz ladder, or the players the tier list already found for that spec on 2v2, 3v3 and RBG.
 * Per player 4 reads (equipment, specializations, summary, statistics); at the end about 100 media reads for the icons shown. Null when unreadable.
 */
export async function getPvpSpecBuild(bracket: PvpBracketId, cls: string, spec: string): Promise<PvpBuild | null> {
  "use cache: remote";
  const t = await token();
  if (!t) return null;
  try {
    let who: { name: string; realmSlug: string }[];
    let season = 0;
    if (isSpecBracket(bracket)) {
      const idx = await bget<{ current_season?: { id?: number } }>("https://eu.api.blizzard.com/data/wow/pvp-season/index?namespace=dynamic-eu", t);
      season = idx?.current_season?.id ?? 0;
      const lb = season ? await bget<{ entries?: { character?: { name?: string; realm?: { slug?: string } } }[] }>(`https://eu.api.blizzard.com/data/wow/pvp-season/${season}/pvp-leaderboard/${bracket}-${slugPart(cls)}-${slugPart(spec)}?namespace=dynamic-eu`, t) : null;
      who = (lb?.entries ?? []).flatMap((e) => (e.character?.name && e.character.realm?.slug ? [{ name: e.character.name, realmSlug: e.character.realm.slug }] : [])).slice(0, PVP_BUILD_SAMPLE + 10);
    } else {
      const usage = await getPvpSpecUsage(bracket);
      who = (usage?.specs.find((s) => s.cls === cls && s.spec === spec)?.players ?? []).slice(0, PVP_BUILD_SAMPLE + 10);
    }
    if (who.length < 3) throw new Error(`no ${bracket} players for ${spec} ${cls}`);
    const { players, stats, complete } = await readSpecBuild(t, who, cls, spec);
    // Icons missing: tried again soon, not kept for a day.
    if (complete) cacheLife({ stale: 3600, revalidate: 24 * 3600, expire: 48 * 3600 });
    else cacheLife({ stale: 0, revalidate: 120, expire: 600 });
    return { players, season, stats, at: Date.now() };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/**
 * Reads the profiles of a list of players of one spec (equipment, talents, race) from Blizzard and aggregates them, in both languages,
 * with the icons of what is shown. Not cached by itself: the caller keeps ONE cache entry for the result. Throws when too few can be read.
 */
export async function readSpecBuild(t: string, who: { name: string; realmSlug: string; region?: string }[], cls: string, spec: string, region = "eu"): Promise<{ players: number; stats: Record<Lang, BuildStats>; complete: boolean }> {
    if (who.length < 3) throw new Error(`no players for ${spec} ${cls}`);
    // Many good players are found in another spec than the one looked for: read on until the sample is full, and no further.
    const readOne = async (w: (typeof who)[number]) => {
      const at = w.region ?? region;
      const base = `https://${at}.api.blizzard.com/profile/wow/character/${encodeURIComponent(w.realmSlug)}/${encodeURIComponent(w.name.toLowerCase())}`;
      const [equipment, specs, summary, statistics] = await Promise.all([bget<unknown>(`${base}/equipment?namespace=profile-${at}`, t), bget<unknown>(`${base}/specializations?namespace=profile-${at}`, t), bget<Obj>(`${base}?namespace=profile-${at}&locale=en_GB`, t), bget<unknown>(`${base}/statistics?namespace=profile-${at}`, t)]);
      const loadout = toLoadout(specs);
      const same = loadout?.specName?.toLowerCase() === spec.toLowerCase() && String(obj(summary?.character_class)?.name ?? cls).toLowerCase() === cls.toLowerCase();
      return equipment && loadout && same ? { w, equipment, loadout, race: loc(obj(summary?.race)?.name, "en"), secondary: toSecondary(statistics) } : null;
    };
    const ok: NonNullable<Awaited<ReturnType<typeof readOne>>>[] = [];
    for (let i = 0; i < who.length && ok.length < PVP_BUILD_SAMPLE; i += 10) ok.push(...(await Promise.all(who.slice(i, i + 10).map(readOne))).flatMap((x) => (x ? [x] : [])));
    ok.splice(PVP_BUILD_SAMPLE);
    if (ok.length < 3) throw new Error(`too few readable ${spec} ${cls} players`);
    const specId = ok.find((x) => x.loadout.specId)?.loadout.specId;
    const layoutRaw = specId ? await getLayout(specId) : null;
    if (!layoutRaw) throw new Error("talent layout unreadable");
    const layout: Layout = new Map(layoutRaw);
    const entries = buildEntries(ok.map((x) => x.loadout));
    // Icons of the talents (spells) that were picked, in one pass, 10 at a time.
    const spells = [...new Set(ok.flatMap((x) => [...x.loadout.class, ...x.loadout.spec, ...x.loadout.hero].map((q) => q.spellId ?? 0).concat(x.loadout.pvp.map((q) => q.spellId ?? 0))))].filter(Boolean);
    const icons = new Map<number, string>();
    const readIcons = async (kind: "spell" | "item", ids: number[], into: Map<number, string>) => {
      // A pass, then two more for the ones Blizzard did not answer (a refused call used to leave an empty square for a whole day).
      let todo = ids.filter((id) => !into.has(id));
      for (let pass = 0; pass < 3 && todo.length > 0; pass++) {
        await pool(todo, pass === 0 ? 10 : 4, async (id) => {
          const m = await bget<{ assets?: { key?: string; file_data_id?: number }[] }>(`https://${region}.api.blizzard.com/data/wow/media/${kind}/${id}?namespace=static-${region}`, t);
          const f = m?.assets?.find((a) => a.key === "icon")?.file_data_id;
          if (f) into.set(id, String(f));
        });
        todo = ids.filter((id) => !into.has(id));
      }
      return todo.length;
    };
    const spellMissing = await readIcons("spell", spells, icons);
    const stats = {} as Record<Lang, BuildStats>;
    for (const lang of ["en", "fr"] as const) {
      const builds = ok.flatMap((x) => {
        const b = toPvpBuild({ name: x.w.name, realm: x.w.realmSlug, cls, spec, race: x.race, equipment: x.equipment, loadout: x.loadout, entries, secondary: x.secondary }, lang, layout, icons);
        return b ? [b] : [];
      });
      stats[lang] = buildStats(builds, { codes: 2, talents: 0, items: 3, gems: 5 });
    }
    // Icons of the items and gems shown (top of each slot only).
    const ids = [...new Set([...stats.en.items.flatMap((g) => g.items.map((i) => i.id)), ...stats.en.gems.map((g) => g.id)])];
    const itemIcon = new Map<number, string>();
    const itemMissing = await readIcons("item", ids, itemIcon);
    for (const lang of ["en", "fr"] as const) {
      for (const g of stats[lang].items) for (const i of g.items) i.icon = itemIcon.get(i.id) ?? null;
      for (const g of stats[lang].gems) g.icon = itemIcon.get(g.id) ?? null;
    }
    return { players: ok.length, stats, complete: spellMissing + itemMissing === 0 };
}
export type { Info };
