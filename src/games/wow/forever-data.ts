import { cacheLife } from "next/cache";

// WoW Forever game data: namespace static-forever-{region} of Blizzard's API (undocumented, opened in November 2026; quests, professions,
// recipes, items and classes answer, dungeons, creatures and spells do not). Same client credentials as the rest of the module.
// Shapes follow the Retail documentation and are read defensively: a missing field is left out, never invented.

async function token(): Promise<string | null> {
  "use cache: remote";
  const id = process.env.BLIZZARD_CLIENT_ID;
  const secret = process.env.BLIZZARD_CLIENT_SECRET;
  if (!id || !secret) return null;
  try {
    const res = await fetch("https://oauth.battle.net/token", {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) throw new Error(`Blizzard token ${res.status}`);
    const j = (await res.json()) as { access_token?: string };
    cacheLife({ stale: 60, revalidate: 3 * 3600, expire: 6 * 3600 });
    return j.access_token ?? null;
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

async function get<T>(path: string, locale: string, region = "eu"): Promise<T | null> {
  const t = await token();
  if (!t) return null;
  const res = await fetch(`https://${region}.api.blizzard.com/data/wow/${path}?namespace=static-forever-${region}&locale=${locale}`, { headers: { Authorization: `Bearer ${t}` } });
  return res.ok ? ((await res.json()) as T) : null;
}

type Ref = { id?: number; name?: string; title?: string };
export type Named = { id: number; name: string };
const named = (v: Ref[] | undefined): Named[] => (v ?? []).flatMap((r) => (r.id && (r.name || r.title) ? [{ id: r.id, name: (r.name ?? r.title)! }] : []));

export type Area = Named;
/** The quest areas of the game (zones and dungeons that have quests), by name. Null when unreachable. */
export async function getQuestAreas(locale = "fr_FR"): Promise<Area[] | null> {
  "use cache: remote";
  try {
    const d = await get<{ areas?: Ref[] }>("quest/index", locale);
    const list = named(d?.areas);
    if (list.length === 0) throw new Error("Forever quest index empty");
    cacheLife("days");
    return list.sort((a, b) => a.name.localeCompare(b.name, locale.slice(0, 2)));
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type QuestLine = { id: number; name: string; level: number | null; minLevel: number | null; xp: number | null; copper: number | null; side: string | null };
export type Quest = QuestLine & {
  area: Named | null;
  description: string;
  rewardItems: { id: number; name: string; quantity: number; choice: boolean }[];
  reputations: string[];
  maxLevel: number | null;
};

type RawQuest = {
  id?: number;
  title?: string;
  name?: string;
  area?: Ref;
  description?: string;
  requirements?: { min_character_level?: number; max_character_level?: number; faction?: { name?: string; type?: string } };
  rewards?: {
    experience?: number;
    money?: { value?: number; units?: { gold?: number; silver?: number; copper?: number } };
    items?: { choice_of?: { item?: Ref; quantity?: number }[]; rewards?: { item?: Ref; quantity?: number }[] };
    reputations?: { reward?: Ref; value?: number }[];
  };
};

const copper = (m: NonNullable<RawQuest["rewards"]>["money"]): number | null => (m?.value ?? (m?.units ? (m.units.gold ?? 0) * 10000 + (m.units.silver ?? 0) * 100 + (m.units.copper ?? 0) : null)) || null;

/** One quest with its level, XP, money, reward items and reputation. Null when unknown or unreachable. */
export async function getQuest(id: number, locale = "fr_FR"): Promise<Quest | null> {
  "use cache: remote";
  try {
    const q = await get<RawQuest>(`quest/${id}`, locale);
    const name = q?.title ?? q?.name;
    if (!q?.id || !name) throw new Error(`Forever quest ${id} unreadable`);
    cacheLife("days");
    const r = q.rewards;
    const item = (x: { item?: Ref; quantity?: number }, choice: boolean) => (x.item?.id ? [{ id: x.item.id, name: x.item.name ?? `#${x.item.id}`, quantity: x.quantity ?? 1, choice }] : []);
    return {
      id: q.id,
      name,
      level: q.requirements?.min_character_level ?? null,
      minLevel: q.requirements?.min_character_level ?? null,
      maxLevel: q.requirements?.max_character_level ?? null,
      xp: r?.experience ?? null,
      copper: copper(r?.money),
      side: q.requirements?.faction?.name ?? null,
      area: q.area?.id && q.area.name ? { id: q.area.id, name: q.area.name } : null,
      description: q.description ?? "",
      rewardItems: [...(r?.items?.rewards ?? []).flatMap((x) => item(x, false)), ...(r?.items?.choice_of ?? []).flatMap((x) => item(x, true))],
      reputations: (r?.reputations ?? []).flatMap((x) => (x.reward?.name ? [`${x.reward.name}${x.value ? ` +${x.value}` : ""}`] : [])),
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** The quests of an area with level and XP (details of up to 80 quests are read, then sorted by level). Null when unreachable. */
export async function getAreaQuests(id: number, locale = "fr_FR"): Promise<{ name: string; quests: QuestLine[]; total: number } | null> {
  "use cache: remote";
  try {
    const d = await get<{ id?: number; area?: string; name?: string; quests?: Ref[] }>(`quest/area/${id}`, locale);
    if (!d) throw new Error(`Forever quest area ${id} unreadable`);
    const all = named(d.quests);
    const detailed = await Promise.all(all.slice(0, 80).map(async (q): Promise<QuestLine> => {
      const x = await getQuest(q.id, locale);
      return x ?? { id: q.id, name: q.name, level: null, minLevel: null, xp: null, copper: null, side: null };
    }));
    cacheLife("days");
    const quests = [...detailed, ...all.slice(80).map((q): QuestLine => ({ id: q.id, name: q.name, level: null, minLevel: null, xp: null, copper: null, side: null }))];
    return { name: d.area ?? d.name ?? "", quests: quests.sort((a, b) => (a.level ?? 999) - (b.level ?? 999) || a.name.localeCompare(b.name)), total: all.length };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type Profession = { id: number; name: string };
/** The professions of the game, without Blizzard's test entries. Null when unreachable. */
export async function getProfessions(locale = "fr_FR"): Promise<Profession[] | null> {
  "use cache: remote";
  try {
    const d = await get<{ professions?: Ref[] }>("profession/index", locale);
    const list = named(d?.professions).filter((p) => !/^\[?test/i.test(p.name));
    if (list.length === 0) throw new Error("Forever profession index empty");
    cacheLife("days");
    return list;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type SkillTier = { id: number; name: string; categories: { name: string; recipes: Named[] }[] };
export type ProfessionDetail = { id: number; name: string; description: string; tiers: SkillTier[] };

/** A profession with its skill tiers and, in each, its recipes by category. Null when unreachable. */
export async function getProfession(id: number, locale = "fr_FR"): Promise<ProfessionDetail | null> {
  "use cache: remote";
  try {
    const p = await get<{ id?: number; name?: string; description?: string; skill_tiers?: Ref[] }>(`profession/${id}`, locale);
    if (!p?.id || !p.name) throw new Error(`Forever profession ${id} unreadable`);
    const tiers = await Promise.all(
      named(p.skill_tiers).map(async (t): Promise<SkillTier> => {
        const d = await get<{ categories?: { name?: string; recipes?: Ref[] }[] }>(`profession/${id}/skill-tier/${t.id}`, locale);
        return { id: t.id, name: t.name, categories: (d?.categories ?? []).map((c) => ({ name: c.name ?? "", recipes: named(c.recipes) })).filter((c) => c.recipes.length > 0) };
      }),
    );
    cacheLife("days");
    return { id: p.id, name: p.name, description: p.description ?? "", tiers: tiers.filter((t) => t.categories.length > 0) };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type Recipe = { id: number; name: string; description: string; reagents: { id: number; name: string; quantity: number }[]; crafted: Named | null; icon: string | null };

/** One recipe with its reagents and what it makes. Null when unknown or unreachable. */
export async function getRecipe(id: number, locale = "fr_FR"): Promise<Recipe | null> {
  "use cache: remote";
  try {
    const [r, m] = await Promise.all([
      get<{ id?: number; name?: string; description?: string; reagents?: { reagent?: Ref; quantity?: number }[]; crafted_item?: Ref }>(`recipe/${id}`, locale),
      get<{ assets?: { key?: string; value?: string }[] }>(`media/recipe/${id}`, locale).catch(() => null),
    ]);
    if (!r?.id || !r.name) throw new Error(`Forever recipe ${id} unreadable`);
    cacheLife("days");
    return {
      id: r.id,
      name: r.name,
      description: r.description ?? "",
      reagents: (r.reagents ?? []).flatMap((x) => (x.reagent?.id ? [{ id: x.reagent.id, name: x.reagent.name ?? `#${x.reagent.id}`, quantity: x.quantity ?? 1 }] : [])),
      crafted: r.crafted_item?.id ? { id: r.crafted_item.id, name: r.crafted_item.name ?? `#${r.crafted_item.id}` } : null,
      icon: m?.assets?.find((a) => a.key === "icon")?.value ?? null,
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export const hasForeverKey = () => Boolean(process.env.BLIZZARD_CLIENT_ID && process.env.BLIZZARD_CLIENT_SECRET);

/** 12345 copper as "1 g 23 s 45 c", the way the game writes money. */
export function money(c: number): string {
  const g = Math.floor(c / 10000);
  const s = Math.floor((c % 10000) / 100);
  const k = c % 100;
  return [g && `${g} g`, s && `${s} s`, (k || (!g && !s)) && `${k} c`].filter(Boolean).join(" ");
}
