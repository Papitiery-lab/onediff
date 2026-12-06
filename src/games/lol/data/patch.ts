import { cacheLife } from "next/cache";
import { DDRAGON, type RawItem } from "./ddragon";
import { diffChampion, flattenBin, slotOf, type Direction, type SpellValues, type ValueChange } from "./patch-diff";
import { toLines } from "./text";

const CDRAGON = "https://raw.communitydragon.org";
const UA = { "User-Agent": "1DIFF (site non commercial)" };

async function json<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store", headers: UA });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Runs `fn` on every item, a few at a time, to stay gentle with the servers. */
async function pool<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

export type Patch = { name: string; version: string };

/** Last patches, newest first: { name: "16.23", version: "16.23.1" }. */
export async function getPatches(count = 12): Promise<Patch[]> {
  "use cache: remote";
  cacheLife("hours");
  const versions = (await json<string[]>(`${DDRAGON}/api/versions.json`)) ?? [];
  const seen = new Set<string>();
  const out: Patch[] = [];
  for (const v of versions) {
    if (!/^\d+\.\d+\.\d+$/.test(v)) continue;
    const name = v.split(".").slice(0, 2).join(".");
    if (seen.has(name)) continue;
    seen.add(name);
    out.push({ name, version: v });
    if (out.length > count) break;
  }
  return out;
}

const STAT_LABELS: Record<string, string> = {
  hp: "Points de vie",
  hpperlevel: "PV par niveau",
  mp: "Ressource",
  mpperlevel: "Ressource par niveau",
  movespeed: "Vitesse de déplacement",
  armor: "Armure",
  armorperlevel: "Armure par niveau",
  spellblock: "Résistance magique",
  spellblockperlevel: "Résistance magique par niveau",
  attackrange: "Portée d'attaque",
  hpregen: "Régénération des PV",
  hpregenperlevel: "Régénération des PV par niveau",
  mpregen: "Régénération de la ressource",
  attackdamage: "Dégâts d'attaque",
  attackdamageperlevel: "Dégâts d'attaque par niveau",
  attackspeed: "Vitesse d'attaque",
  attackspeedperlevel: "Vitesse d'attaque par niveau",
};

type RawChamp = { id: string; key: string; name: string; image: { full: string }; stats: Record<string, number> };
type RawFull = RawChamp & {
  spells: { id: string; name: string; maxrank: number; image: { full: string } }[];
  passive: { name: string; image: { full: string } };
};

export type SpellChanges = { slot: string; name: string; icon?: string; changes: ValueChange[] };
export type ChampionChanges = {
  id: string;
  name: string;
  icon: string;
  isNew: boolean;
  effect: Direction | "mixed";
  stats: ValueChange[];
  spells: SpellChanges[];
};
export type ItemChanges = { id: string; name: string; icon: string; price?: [number, number]; removed: string[]; added: string[] };
export type PatchChanges = { patch: string; previous: string; champions: ChampionChanges[]; items: ItemChanges[] };

const numFr = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 3 });

function overall(changes: ValueChange[]): ChampionChanges["effect"] {
  const up = changes.some((c) => c.effect === "up");
  const down = changes.some((c) => c.effect === "down");
  return up && down ? "mixed" : up ? "up" : down ? "down" : "neutral";
}

/** Everything that changed in `patchName` compared to the patch before it. */
export async function getPatchChanges(patchName: string): Promise<PatchChanges | null> {
  "use cache: remote";
  cacheLife("max");
  const patches = await getPatches(40);
  const i = patches.findIndex((p) => p.name === patchName);
  if (i < 0 || !patches[i + 1]) return null;
  const cur = patches[i];
  const prev = patches[i + 1];
  const data = (v: string, file: string) => `${DDRAGON}/cdn/${v}/data/fr_FR/${file}`;

  const [champsNow, champsBefore, itemsNow, itemsBefore] = await Promise.all([
    json<{ data: Record<string, RawChamp> }>(data(cur.version, "champion.json")),
    json<{ data: Record<string, RawChamp> }>(data(prev.version, "champion.json")),
    json<{ data: Record<string, RawItem> }>(data(cur.version, "item.json")),
    json<{ data: Record<string, RawItem> }>(data(prev.version, "item.json")),
  ]);
  if (!champsNow || !champsBefore) return null;

  const bin = (patch: string, id: string) =>
    json<Record<string, unknown>>(`${CDRAGON}/${patch}/game/data/characters/${id.toLowerCase()}/${id.toLowerCase()}.bin.json`);

  const ids = Object.keys(champsNow.data);
  const raw = await pool(ids, 12, async (id) => {
    const now = champsNow.data[id];
    const before = champsBefore.data[id];
    if (!before) return { id, isNew: true, values: [] as [SpellValues, SpellValues] | [] };
    const [a, b] = await Promise.all([bin(prev.name, id), bin(cur.name, id)]);
    const stats: ValueChange[] = Object.entries(now.stats)
      .filter(([k, v]) => STAT_LABELS[k] && before.stats[k] !== undefined && before.stats[k] !== v)
      .map(([k, v]) => ({
        spellKey: "stats",
        name: k,
        label: STAT_LABELS[k],
        before: numFr(before.stats[k]),
        after: numFr(v),
        effect: v > before.stats[k] ? "up" : "down",
      }));
    return { id, isNew: false, stats, values: a && b ? ([flattenBin(a), flattenBin(b)] as [SpellValues, SpellValues]) : [] };
  });

  const champions: ChampionChanges[] = [];
  for (const r of raw) {
    const c = champsNow.data[r.id];
    const icon = `${DDRAGON}/cdn/${cur.version}/img/champion/${c.image.full}`;
    if (r.isNew) {
      champions.push({ id: c.id, name: c.name, icon, isNew: true, effect: "neutral", stats: [], spells: [] });
      continue;
    }
    const stats = "stats" in r ? (r.stats ?? []) : [];
    if (!r.values.length && !stats.length) continue;
    // Spell names and ranks come from Data Dragon, fetched only for champions that changed.
    let spellChanges: ValueChange[] = [];
    let full: RawFull | undefined;
    if (r.values.length) {
      const [before, after] = r.values;
      const probe = diffChampion(before, after, () => 5);
      if (probe.length) {
        full = (await json<{ data: Record<string, RawFull> }>(data(cur.version, `champion/${c.id}.json`)))?.data?.[c.id];
        const slots = (full?.spells ?? []).map((s, k) => ({ id: s.id, slot: "QWER"[k], maxrank: s.maxrank }));
        spellChanges = diffChampion(before, after, (key) => {
          const slot = slotOf(key, slots);
          return slots.find((s) => s.slot === slot)?.maxrank ?? 5;
        }).map((ch) => ({ ...ch, spellKey: slotOf(ch.spellKey, slots) ?? ch.spellKey }));
      }
    }
    if (!spellChanges.length && !stats.length) continue;
    const bySlot = new Map<string, ValueChange[]>();
    for (const ch of spellChanges) bySlot.set(ch.spellKey, [...(bySlot.get(ch.spellKey) ?? []), ch]);
    const order = ["P", "Q", "W", "E", "R"];
    const spells: SpellChanges[] = [...bySlot.entries()]
      .sort(([a], [b]) => (order.indexOf(a) + 1 || 9) - (order.indexOf(b) + 1 || 9))
      .map(([slot, changes]) => {
        const k = "QWER".indexOf(slot);
        const s = k >= 0 ? full?.spells[k] : undefined;
        const name = slot === "P" ? full?.passive.name : s?.name;
        const icon =
          slot === "P" && full
            ? `${DDRAGON}/cdn/${cur.version}/img/passive/${full.passive.image.full}`
            : s
              ? `${DDRAGON}/cdn/${cur.version}/img/spell/${s.image.full}`
              : undefined;
        return { slot: order.includes(slot) ? slot : "", name: name ?? slot, icon, changes };
      });
    champions.push({ id: c.id, name: c.name, icon, isNew: false, effect: overall([...stats, ...spellChanges]), stats, spells });
  }
  champions.sort((a, b) => a.name.localeCompare(b.name, "fr"));

  const items: ItemChanges[] = [];
  for (const [id, it] of Object.entries(itemsNow?.data ?? {})) {
    const old = itemsBefore?.data?.[id];
    if (!old || !/^\d{4}$/.test(id) || !it.maps?.["11"] || !it.gold.purchasable) continue;
    const a = toLines(old.description);
    const b = toLines(it.description);
    const removed = a.filter((l) => !b.includes(l));
    const added = b.filter((l) => !a.includes(l));
    const price: [number, number] | undefined = old.gold.total !== it.gold.total ? [old.gold.total, it.gold.total] : undefined;
    if (!price && !removed.length && !added.length) continue;
    items.push({ id, name: it.name, icon: `${DDRAGON}/cdn/${cur.version}/img/item/${it.image.full}`, price, removed, added });
  }
  items.sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return { patch: cur.name, previous: prev.name, champions, items };
}
