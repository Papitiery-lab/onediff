/**
 * Numbers changed by the latest AoE IV patch that data.aoe4world has not published yet.
 *
 * data.aoe4world can lag a patch by days or weeks. Each line below comes from the official
 * patch notes (link in PATCH) and is applied to the raw data.aoe4world files, so the
 * encyclopedia, the tools and the analysis all read the same corrected numbers. A line
 * that data.aoe4world already matches changes nothing; once it publishes the patch, the
 * whole list can be deleted.
 */

export const PATCH = { version: "17.1.12388", date: "2026-12-01", notes: "https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/" };

type Costs = Partial<Record<"food" | "wood" | "gold" | "stone" | "time" | "popcap", number>>;
export type Fix = {
  /** data.aoe4world item id ("mounted-villager"). */
  id: string;
  /** Only these variations ("raider-elephant-3"); all of them when left out. */
  variation?: string;
  /** Only these civilizations (data.aoe4world codes), for items shared by several. */
  civs?: string[];
  costs?: Costs;
  hitpoints?: number;
  /** Weapon id → damage. */
  damage?: Record<string, number>;
  armor?: Partial<Record<"melee" | "ranged", number>>;
};

export const FIXES: Fix[] = [
  // Chinese, Zhu Xi's Legacy
  { id: "grenadier", variation: "grenadier-4", civs: ["ch", "zx"], damage: { grenade: 13 } },
  // French: data.aoe4world reads 19 s, but the town center works 15 % faster in ages I-II
  // (20 / 1.15 = 17.4 s, measured on real games, 14/12); the per-age table is on the villager page.
  { id: "villager", civs: ["fr"], costs: { time: 17 } },
  // Japanese, Sengoku Daimyo
  { id: "atakebune", hitpoints: 700 },
  // Jin Dynasty
  { id: "mounted-villager", costs: { food: 70 } },
  // Mongols
  { id: "steppe-lancers", costs: { food: 100, gold: 250 } },
  { id: "steppe-lancers-improved", costs: { stone: 350 } },
  // Malians
  { id: "pit-mine", hitpoints: 1750 },
  // Ottomans
  { id: "mehter", hitpoints: 180, costs: { gold: 60, time: 25 } },
  // Scots
  { id: "highland-cattle", costs: { food: 70 } },
  { id: "kirkman", variation: "kirkman-2", costs: { food: 50, gold: 100 } },
  { id: "basket-hilted-broadswords", costs: { food: 150, gold: 350 } },
  // Sengoku Daimyo (the first estate of each clan)
  { id: "hojo-clan-daimyo-estate", costs: { wood: 100, stone: 100 } },
  { id: "oda-clan-daimyo-estate", costs: { wood: 100, stone: 100 } },
  { id: "takeda-clan-daimyo-estate", costs: { wood: 100, stone: 100 } },
  { id: "ikko-ikki-monk", costs: { time: 25 } },
  { id: "mountain-top-training", costs: { gold: 150 } },
  { id: "kampo-medicine", costs: { gold: 150 } },
  // Tughlaq Dynasty
  { id: "raider-elephant", variation: "raider-elephant-2", hitpoints: 225, damage: { tusks: 16 } },
  { id: "raider-elephant", variation: "raider-elephant-3", hitpoints: 275, damage: { tusks: 21 } },
  { id: "raider-elephant", variation: "raider-elephant-4", hitpoints: 380, damage: { tusks: 26 } },
  { id: "healer-elephant", costs: { food: 120 } },
  { id: "ballista-elephant", variation: "ballista-elephant-3", costs: { popcap: 3 }, armor: { melee: 4 } },
  { id: "ballista-elephant", variation: "ballista-elephant-4", costs: { popcap: 3 }, armor: { melee: 5 } },
  // Vikings
  { id: "bondi", costs: { food: 85, wood: 15 } },
  { id: "hirdman", variation: "hirdman-2", armor: { melee: 3 } },
  { id: "shield-maiden", armor: { ranged: 3 } },
  { id: "sunstones", costs: { gold: 125 } },
];

type Raw = Record<string, unknown> & {
  id: string;
  civs?: string[];
  variations?: (Record<string, unknown> & { id: string; civs?: string[] })[];
  shared?: Record<string, Record<string, unknown>>;
};
type Weapon = { id: string; damage?: number };
type Armor = { type: string; value: number };

const RESOURCES = ["food", "wood", "gold", "stone", "oliveoil", "silver", "vizier"];

/**
 * The fixed fields of one variation. `full` is what the variation reads once its file format is
 * expanded (all-unified: the variation itself; all-optimized: item, then shared, then variation),
 * so the result can be written on the variation, which wins in both formats.
 */
function fixed(full: Record<string, unknown>, fix: Fix): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (fix.costs) {
    const costs: Record<string, number> = { ...((full.costs as Record<string, number>) ?? {}), ...(fix.costs as Record<string, number>) };
    costs.total = RESOURCES.reduce((s, r) => s + (costs[r] ?? 0), 0);
    out.costs = costs;
  }
  if (fix.hitpoints !== undefined) out.hitpoints = fix.hitpoints;
  if (fix.damage) {
    const dmg = fix.damage;
    out.weapons = ((full.weapons as Weapon[]) ?? []).map((w) => (dmg[w.id] !== undefined ? { ...w, damage: dmg[w.id] } : w));
  }
  if (fix.armor) {
    const armor = [...((full.armor as Armor[]) ?? [])];
    for (const [type, value] of Object.entries(fix.armor)) {
      const i = armor.findIndex((a) => a.type === type);
      if (i >= 0) armor[i] = { ...armor[i], value: value! };
      else armor.push({ type, value: value! });
    }
    out.armor = armor;
  }
  return out;
}

const applies = (fix: Fix, variation: { id: string; civs?: string[] }, item: Raw) =>
  (!fix.variation || fix.variation === variation.id) &&
  (!fix.civs || (variation.civs ?? item.civs ?? []).some((c) => fix.civs!.includes(c)));

/** The data.aoe4world items (all-unified or all-optimized), with the latest patch applied. */
export function applyPatchFixes<T>(items: T[], fixes: Fix[] = FIXES): T[] {
  const byId = new Map<string, Fix[]>();
  for (const f of fixes) byId.set(f.id, [...(byId.get(f.id) ?? []), f]);
  return items.map((it) => {
    const item = it as unknown as Raw;
    const mine = byId.get(item.id);
    if (!mine) return it;
    const { variations, shared, ...base } = item;
    if (!variations?.length) {
      let out: Raw = { ...item };
      for (const f of mine) if (applies(f, item, item)) out = { ...out, ...fixed(out, f) };
      return out as unknown as T;
    }
    const next = variations.map((v) => {
      let out = { ...v };
      for (const f of mine) {
        if (!applies(f, v, item)) continue;
        out = { ...out, ...fixed({ ...base, ...(shared?.[v.id] ?? {}), ...out }, f) };
      }
      return out;
    });
    // Item-level fields (all-optimized keeps one copy there) follow the first variation, for
    // readers that never look into the variations.
    const top: Raw = { ...item, variations: next };
    const first = mine.filter((f) => !f.variation && !f.civs);
    for (const f of first) Object.assign(top, fixed(top, f));
    return top as unknown as T;
  });
}
