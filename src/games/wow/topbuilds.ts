/**
 * "What the best players of a spec wear and pick", read from Raider.io character profiles (public, no key).
 * Everything here is pure (no network) so it is tested on simulated profiles: the live shape of Raider.io's
 * `gear` and `talents` fields could not be checked from the cloud, so the reader is tolerant and skips what it does not know.
 */

import { averageSecondary, type SecondaryAvg, type SecondaryStat } from "./secondary";

type Obj = Record<string, unknown>;
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const obj = (v: unknown): Obj | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : null);

export type BuildItem = { id: number; name: string; ilvl: number; enchant: number | null; gems: number[]; icon?: string | null; gemInfo?: Info[]; enchantInfo?: Info | null; set?: string | null; craft?: boolean; embellished?: boolean };
export type Info = { id: number; name: string; icon: string | null };
export type TalentEntry = { name: string; icon: string | null; spellId?: number | null; desc?: string | null };
export type TalentPick = { id: number; x: number; y: number; sub: number; kind?: "class" | "spec" | "hero"; entry: number; entries: TalentEntry[] };
export type TopBuild = {
  name: string;
  realm: string;
  region: string;
  cls: string;
  spec: string;
  ilvl: number | null;
  race?: string | null;
  /** Talent import string (what the game's "import loadout" takes). */
  code: string | null;
  /** Talent names when Raider.io gives them. */
  talents: string[];
  /** The picked talent nodes with their place in the tree (Raider.io loadout). */
  nodes?: TalentPick[];
  /** Equipment by slot key ("head", "finger1", "trinket2"…). */
  items: Record<string, BuildItem>;
  /** PvP talents of the active loadout (Blizzard only). */
  pvp?: Info[];
  /** Crit, haste, mastery and versatility as worn (Blizzard only). */
  secondary?: SecondaryStat[] | null;
};

/** Raider.io's slot keys, in display order. Rings and trinkets are counted together (see SLOT_GROUP). */
export const BUILD_SLOTS = ["head", "neck", "shoulder", "back", "chest", "wrist", "hands", "waist", "legs", "feet", "finger1", "finger2", "trinket1", "trinket2", "mainhand", "offhand"] as const;
export const SLOT_GROUP: Record<string, string> = { finger1: "finger", finger2: "finger", trinket1: "trinket", trinket2: "trinket" };
const group = (slot: string) => SLOT_GROUP[slot] ?? slot;

/** One Raider.io profile (fields gear and talents) as a build. Null when it has no name or no gear at all. */
export function toTopBuild(raw: unknown): TopBuild | null {
  const r = obj(raw);
  const name = r && str(r.name);
  if (!r || !name) return null;
  const gear = obj(r.gear);
  const rawItems = obj(gear?.items) ?? {};
  const items: Record<string, BuildItem> = {};
  for (const [slot, v] of Object.entries(rawItems)) {
    const it = obj(v);
    const id = it && num(it.item_id);
    if (!it || !id) continue;
    const gems = Array.isArray(it.gems) ? it.gems.flatMap((g) => (typeof g === "number" ? [g] : [])) : [];
    const info = (v: unknown): Info[] => (Array.isArray(v) ? v : []).flatMap((x) => { const o = obj(x); const i = o && num(o.id); return o && i ? [{ id: i, name: str(o.name) ?? `#${i}`, icon: str(o.icon) }] : []; });
    const ench = info(it.enchants_detail)[0] ?? null;
    items[slot.toLowerCase()] = { id, name: str(it.name) ?? `#${id}`, ilvl: num(it.item_level) ?? 0, enchant: num(it.enchant), gems, icon: str(it.icon), gemInfo: info(it.gems_detail), enchantInfo: ench };
  }
  if (Object.keys(items).length === 0) return null;
  const tl = obj(r.talentLoadout) ?? obj(r.talents_loadout) ?? obj(r.talents);
  const code = str(tl?.loadout_text) ?? str(r.talents_string);
  const nodes = Array.isArray(tl?.loadout) ? (tl!.loadout as unknown[]) : [];
  const picks: TalentPick[] = nodes.flatMap((n) => {
    const o = obj(n);
    const node = obj(o?.node);
    const id = node && num(node.id);
    const x = node && num(node.posX);
    const y = node && num(node.posY);
    if (!node || !id || x == null || y == null || !Array.isArray(node.entries)) return [];
    const entries = (node.entries as unknown[]).map((e) => {
      const sp = obj(obj(e)?.spell);
      return { name: str(sp?.name) ?? "?", icon: str(sp?.icon) };
    });
    return [{ id, x, y, sub: num(node.subTreeId) ?? 0, entry: num(o?.entryIndex) ?? 0, entries }];
  });
  const talents = nodes.flatMap((n) => {
    const o = obj(n);
    const entry = obj(o?.entry);
    const entries = obj(o?.node)?.entries;
    const idx = num(o?.entryIndex) ?? 0;
    const real = Array.isArray(entries) ? obj(entries[idx] ?? entries[0]) : null;
    const spell = obj(entry?.spell) ?? obj(real?.spell);
    const label = str(spell?.name) ?? str(entry?.name);
    return label ? [label] : [];
  });
  return { name, realm: str(r.realm) ?? "", region: str(r.region) ?? "", cls: str(r.class) ?? "", spec: str(r.active_spec_name) ?? "", ilvl: num(gear?.item_level_equipped), race: str(r.race), code, talents, nodes: picks, items };
}

export type TreeNode = { id: number; x: number; y: number; sub: number; kind?: "class" | "spec" | "hero"; entries: (TalentEntry & { count: number; share: number })[]; count: number; share: number };
export type Share<T> = T & { count: number; share: number };
/**
 * Splits the picked nodes into the class tree, the spec tree and the hero trees. Raider.io does not say which tree a node is in, only where it sits,
 * and the spec tree sits well to the right of the class tree: cut at the widest empty stretch of columns (two or more empty columns, a gap of three steps).
 * Without that cut both trees were drawn as one, far wider than the screen and full of holes. Nodes that carry their kind keep it. Pure.
 */
export function splitTrees(tree: TreeNode[], step = 600): { classNodes: TreeNode[]; specNodes: TreeNode[]; heroes: number[] } {
  const heroes = [...new Set(tree.filter((n) => n.sub > 0).map((n) => n.sub))];
  const base = tree.filter((n) => n.sub === 0 || n.kind === "class" || n.kind === "spec");
  if (base.some((n) => n.kind)) return { classNodes: base.filter((n) => n.kind === "class" || !n.kind), specNodes: base.filter((n) => n.kind === "spec"), heroes };
  const xs = [...new Set(base.map((n) => n.x))].sort((a, b) => a - b);
  let cut: number | null = null;
  let widest = step * 3 - 1;
  for (let i = 1; i < xs.length; i++) {
    const gap = xs[i] - xs[i - 1];
    if (gap > widest) {
      widest = gap;
      cut = xs[i];
    }
  }
  if (cut == null) return { classNodes: base, specNodes: [], heroes };
  return { classNodes: base.filter((n) => n.x < cut!), specNodes: base.filter((n) => n.x >= cut!), heroes };
}

export type BuildStats = {
  players: number;
  avgIlvl: number | null;
  /** The most played talent import strings. */
  codes: Share<{ code: string }>[];
  talents: Share<{ name: string }>[];
  /** Per slot group: the most worn items. */
  items: { slot: string; items: Share<{ id: number; name: string; ilvl: number; icon: string | null; set?: string | null; craft?: boolean; embellished?: boolean }>[] }[];
  /** The most picked PvP talents (Blizzard sources only). */
  pvp?: Share<{ id: number; name: string; icon: string | null }>[];
  /** The secondary stats, the most stacked first (Blizzard sources only). */
  secondary?: SecondaryAvg[];
  /** The most played races. */
  races: Share<{ name: string }>[];
  /** Every talent node picked by at least one player, with how many took each choice. */
  tree: TreeNode[];
  /** Per slot group: the most used enchant ids. */
  enchants: { slot: string; best: Share<{ id: number; name: string | null; icon: string | null }>[] }[];
  gems: Share<{ id: number; name: string | null; icon: string | null }>[];
};

const rank = <T extends { count: number }>(m: Map<string, T>, n: number, limit: number) =>
  [...m.values()].sort((a, b) => b.count - a.count).slice(0, limit).map((x) => ({ ...x, share: n ? x.count / n : 0 }));

/** What the players have in common. A player counts once per item, enchant, gem or talent. Shares are among the players read. */
export function buildStats(players: TopBuild[], limits = { codes: 3, talents: 30, items: 3, gems: 8 }): BuildStats {
  const n = players.length;
  const codes = new Map<string, { code: string; count: number }>();
  const talents = new Map<string, { name: string; count: number }>();
  const items = new Map<string, Map<string, { id: number; name: string; ilvl: number; icon: string | null; set?: string | null; craft?: boolean; embellished?: boolean; count: number }>>();
  const pvp = new Map<string, { id: number; name: string; icon: string | null; count: number }>();
  const enchants = new Map<string, Map<string, { id: number; name: string | null; icon: string | null; count: number }>>();
  const gems = new Map<string, { id: number; name: string | null; icon: string | null; count: number }>();
  const races = new Map<string, { name: string; count: number }>();
  const tree = new Map<number, { id: number; x: number; y: number; sub: number; kind?: "class" | "spec" | "hero"; entries: (TalentEntry & { count: number })[]; count: number }>();
  for (const p of players) {
    // A talent with several ranks can be listed once per point: the player still counts once (shares went up to 300 %).
    const seenNode = new Set<number>();
    const seenEntry = new Set<string>();
    for (const pk of p.nodes ?? []) {
      const cur = tree.get(pk.id) ?? { id: pk.id, x: pk.x, y: pk.y, sub: pk.sub, kind: pk.kind, entries: pk.entries.map((e) => ({ ...e, count: 0 })), count: 0 };
      if (!seenNode.has(pk.id)) cur.count += 1;
      if (cur.entries[pk.entry] && !seenEntry.has(`${pk.id}:${pk.entry}`)) cur.entries[pk.entry].count += 1;
      seenNode.add(pk.id);
      seenEntry.add(`${pk.id}:${pk.entry}`);
      tree.set(pk.id, cur);
    }
    for (const x of p.pvp ?? []) pvp.set(String(x.id), { id: x.id, name: x.name, icon: x.icon, count: (pvp.get(String(x.id))?.count ?? 0) + 1 });
    if (p.race) races.set(p.race, { name: p.race, count: (races.get(p.race)?.count ?? 0) + 1 });
    if (p.code) codes.set(p.code, { code: p.code, count: (codes.get(p.code)?.count ?? 0) + 1 });
    for (const t of new Set(p.talents)) talents.set(t, { name: t, count: (talents.get(t)?.count ?? 0) + 1 });
    const seenItem = new Set<string>();
    const seenEnchant = new Set<string>();
    const seenGem = new Set<number>();
    for (const [slot, it] of Object.entries(p.items)) {
      const g = group(slot);
      if (!seenItem.has(`${g}:${it.id}`)) {
        seenItem.add(`${g}:${it.id}`);
        const m = items.get(g) ?? new Map();
        const cur = m.get(String(it.id)) ?? { id: it.id, name: it.name, ilvl: 0, icon: it.icon ?? null, set: it.set ?? null, craft: !!it.craft, embellished: !!it.embellished, count: 0 };
        cur.count += 1;
        cur.ilvl = Math.max(cur.ilvl, it.ilvl);
        m.set(String(it.id), cur);
        items.set(g, m);
      }
      if (it.enchant && !seenEnchant.has(`${g}:${it.enchant}`)) {
        seenEnchant.add(`${g}:${it.enchant}`);
        const m = enchants.get(g) ?? new Map();
        m.set(String(it.enchant), { id: it.enchant, name: it.enchantInfo?.name ?? null, icon: it.enchantInfo?.icon ?? null, count: (m.get(String(it.enchant))?.count ?? 0) + 1 });
        enchants.set(g, m);
      }
      for (const gem of it.gems)
        if (!seenGem.has(gem)) {
          seenGem.add(gem);
          const gi = it.gemInfo?.find((x) => x.id === gem);
          gems.set(String(gem), { id: gem, name: gi?.name ?? null, icon: gi?.icon ?? null, count: (gems.get(String(gem))?.count ?? 0) + 1 });
        }
    }
  }
  const order = (s: string) => {
    const i = (BUILD_SLOTS as readonly string[]).findIndex((x) => group(x) === s);
    return i < 0 ? 99 : i;
  };
  const secondary = averageSecondary(players.flatMap((p) => (p.secondary ? [p.secondary] : [])));
  const ilvls = players.flatMap((p) => (p.ilvl ? [p.ilvl] : []));
  return {
    players: n,
    avgIlvl: ilvls.length ? Math.round((ilvls.reduce((a, b) => a + b, 0) / ilvls.length) * 10) / 10 : null,
    codes: rank(codes, n, limits.codes),
    talents: rank(talents, n, limits.talents),
    items: [...items.entries()].sort((a, b) => order(a[0]) - order(b[0])).map(([slot, m]) => ({ slot, items: rank(m, n, limits.items) })),
    enchants: [...enchants.entries()].sort((a, b) => order(a[0]) - order(b[0])).map(([slot, m]) => ({ slot, best: rank(m, n, 3) })),
    gems: rank(gems, n, limits.gems),
    races: rank(races, n, 5),
    ...(pvp.size ? { pvp: rank(pvp, n, 12) } : {}),
    ...(secondary.length ? { secondary } : {}),
    tree: [...tree.values()].map((t) => ({ ...t, share: n ? t.count / n : 0, entries: t.entries.map((e) => ({ ...e, share: n ? e.count / n : 0 })) })),
  };
}

export type Gap = { slot: string; kind: "item" | "enchant"; mine: string | null; best: string; share: number };

/** Where a player differs from what most of the best players do (only when a majority-ish 40 % does the same thing). Pure. */
export function compareToTop(mine: TopBuild, stats: BuildStats, minShare = 0.4): Gap[] {
  const out: Gap[] = [];
  for (const { slot, items } of stats.items) {
    const top = items[0];
    if (!top || top.share < minShare) continue;
    const worn = Object.entries(mine.items).filter(([s]) => group(s) === slot).map(([, it]) => it);
    if (worn.length > 0 && !worn.some((w) => w.id === top.id)) out.push({ slot, kind: "item", mine: worn[0].name, best: top.name, share: top.share });
  }
  for (const { slot, best } of stats.enchants) {
    const top = best[0];
    if (!top || top.share < minShare) continue;
    const worn = Object.entries(mine.items).filter(([s]) => group(s) === slot).map(([, it]) => it);
    if (worn.length > 0 && !worn.some((w) => w.enchant === top.id)) out.push({ slot, kind: "enchant", mine: worn[0].enchant ? (worn[0].enchantInfo?.name ?? `#${worn[0].enchant}`) : null, best: top.name ?? `#${top.id}`, share: top.share });
  }
  return out;
}

/**
 * Lays the best players' picks over a game talent tree: which nodes they took (by node id, else by talent name), how many of them,
 * and the ring of each node (orange: 70 % or more, purple: 30 % or more, grey: fewer or none). Pure.
 */
export function treeUsage(
  game: { id: number; names: string[] }[],
  picks: TreeNode[],
): { tones: Record<number, "on" | "mid" | "off">; usage: Record<number, { share: number; entries: { name: string; share: number }[] }> } {
  const byId = new Map(picks.map((p) => [p.id, p]));
  const lower = (x: string) => x.toLowerCase();
  const tones: Record<number, "on" | "mid" | "off"> = {};
  const usage: Record<number, { share: number; entries: { name: string; share: number }[] }> = {};
  for (const n of game) {
    const hit = byId.get(n.id) ?? picks.find((p) => p.entries.some((e) => n.names.some((x) => lower(x) === lower(e.name))));
    if (!hit) {
      tones[n.id] = "off";
      continue;
    }
    usage[n.id] = { share: hit.share, entries: hit.entries.map((e) => ({ name: e.name, share: e.share })) };
    tones[n.id] = hit.share >= 0.7 ? "on" : hit.share >= 0.3 ? "mid" : "off";
  }
  return { tones, usage };
}
