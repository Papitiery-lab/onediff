/** Two builds side by side: which places differ and which stats change. Pure, so the tests use the same code. */
import { applyRune, canDraco, canForge, canRune, type Draco, type Forged, type Hand, type Rune } from "./mage";
import { EXO_KEYS, PVP_STATS, SLOT_IDS, STAT_GROUPS, canExo, type Build, type Exo, type Item, type SlotId } from "./model";

/** Places that hold the same kind of item: the order inside them means nothing in the game. */
const POOLS: SlotId[][] = [["ring1", "ring2"], ["d1", "d2", "d3", "d4", "d5", "d6"]];
const BEAST: SlotId[] = ["pet", "mount"];

export type Worn = { slot: SlotId; item: Item; exo?: Exo; rune?: Rune; draco?: Draco; forged?: Forged; hand?: Hand };
export type GearRow = { slot: SlotId; a?: Worn; b?: Worn; same: boolean };

/** The two builds place by place. An item worn by both faces itself, even when it is on the other ring or relic place. */
export function gearRows(a: Build, b: Build, byId: Map<number, Item>): GearRow[] {
  const worn = (x: Build, slot: SlotId): Worn | undefined => {
    const item = x.slots[slot] == null ? undefined : byId.get(x.slots[slot] as number);
    if (!item) return undefined;
    const exo = x.exo?.[slot] && canExo(item, x.exo[slot]!) ? x.exo[slot] : undefined;
    const rune = !exo && x.rune?.[slot] && canRune(item, item.f, x.rune[slot]!) ? x.rune[slot] : undefined;
    const draco = x.draco?.[slot] && canDraco(item, rune ? applyRune(item.f, rune) : item.f, x.draco[slot]!) ? x.draco[slot] : undefined;
    const forged = slot === "weapon" && canForge(item.f) ? x.forged : undefined;
    const hand = x.hand?.[slot];
    return { slot, item, ...(hand ? { hand } : {}), ...(exo ? { exo } : {}), ...(rune ? { rune } : {}), ...(draco ? { draco } : {}), ...(forged ? { forged } : {}) };
  };
  const row = (slot: SlotId, l?: Worn, r?: Worn): GearRow => ({ slot, a: l, b: r, same: l?.item.i === r?.item.i && l?.exo === r?.exo && l?.rune === r?.rune && l?.draco === r?.draco && JSON.stringify(l?.hand ?? null) === JSON.stringify(r?.hand ?? null) && l?.forged?.to === r?.forged?.to && l?.forged?.rate === r?.forged?.rate });
  const rows: GearRow[] = [];
  for (const slot of SLOT_IDS) {
    const pool = POOLS.find((p) => p.includes(slot));
    if (pool) {
      if (pool[0] !== slot) continue;
      const left = pool.flatMap((s) => worn(a, s) ?? []);
      const right = pool.flatMap((s) => worn(b, s) ?? []);
      const pairs: [Worn | undefined, Worn | undefined][] = [];
      for (const l of [...left]) {
        const i = right.findIndex((r) => r.item.i === l.item.i);
        if (i >= 0) { pairs.push([l, right.splice(i, 1)[0]]); left.splice(left.indexOf(l), 1); }
      }
      for (let i = 0; i < Math.max(left.length, right.length); i++) pairs.push([left[i], right[i]]);
      pairs.forEach(([l, r], i) => rows.push(row(pool[i], l, r)));
    } else if (slot === "mount") continue;
    else if (slot === "pet") {
      const beast = (x: Build) => BEAST.map((s) => worn(x, s)).find(Boolean);
      rows.push(row("pet", beast(a), beast(b)));
    } else rows.push(row(slot, worn(a, slot), worn(b, slot)));
  }
  return rows.filter((r) => r.a || r.b);
}

/** Where each exotic bonus sits in a build, null when the build does not have it. */
export const exoOn = (x: Build, byId: Map<number, Item>): Record<Exo, Item | null> =>
  Object.fromEntries(EXO_KEYS.map((k) => {
    const slot = SLOT_IDS.find((s) => x.exo?.[s] === k && canExo(byId.get(x.slots[s] ?? -1), k));
    return [k, slot ? (byId.get(x.slots[slot] as number) ?? null) : null];
  })) as Record<Exo, Item | null>;

export type StatRow = { key: string; a: number; b: number };
/** Every stat at least one build has, and those that decide a fight against players, in the groups of the sheet. */
export const statRows = (a: Record<string, number>, b: Record<string, number>) =>
  STAT_GROUPS.map((g) => ({ id: g.id, rows: g.keys.map((key): StatRow => ({ key, a: a[key] ?? 0, b: b[key] ?? 0 })).filter((r) => r.a !== 0 || r.b !== 0 || PVP_STATS.includes(r.key)) })).filter((g) => g.rows.length > 0);
