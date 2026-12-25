/** Builds of the best players of a spec, from Warcraft Logs rankings: what they pick most. Pure, no network. */

export type RankedTalent = { id: number; name: string; points: number };
export type RankedItem = { id: number; name: string; itemLevel: number };
export type RankedPlayer = {
  name: string;
  server: string;
  region: string;
  amount: number;
  talents: RankedTalent[];
  /** Index = equipment slot (see SLOTS). */
  gear: (RankedItem | null)[];
};

/** Slot order of Warcraft Logs' gear lists. */
export const SLOTS = ["head", "neck", "shoulder", "shirt", "chest", "waist", "legs", "feet", "wrist", "hands", "finger1", "finger2", "trinket1", "trinket2", "back", "mainHand", "offHand", "tabard"] as const;
export type Slot = (typeof SLOTS)[number];
/** Slots worth showing (no shirt or tabard). */
export const SHOWN: Slot[] = SLOTS.filter((s) => s !== "shirt" && s !== "tabard");

type Obj = Record<string, unknown>;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/**
 * The `rankings` rows of Warcraft Logs' characterRankings JSON. It answers a refusal with HTTP 200 and an object without that list
 * (`{ "error": "..." }`): that is a failure, not "nobody is ranked", so it throws instead of being kept as an empty list for hours. Pure.
 */
export function rankingRows(json: unknown): unknown[] {
  const o = json as { rankings?: unknown; error?: unknown } | null | undefined;
  if (Array.isArray(o?.rankings)) return o.rankings;
  throw new Error(`Warcraft Logs rankings refused: ${typeof o?.error === "string" ? o.error : JSON.stringify(json ?? null).slice(0, 200)}`);
}

/** The `rankings` array of Warcraft Logs' characterRankings JSON, cleaned. Tolerant: anything missing is skipped. */
export function toPlayers(json: unknown): RankedPlayer[] {
  const rows = (json as { rankings?: unknown })?.rankings;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: Obj): RankedPlayer[] => {
    const name = typeof r.name === "string" ? r.name : null;
    if (!name) return [];
    const server = (r.server as Obj) ?? {};
    const talents = Array.isArray(r.talents)
      ? (r.talents as Obj[]).flatMap((t) => (typeof t.name === "string" ? [{ id: num(t.id), name: t.name, points: num(t.points) || 1 }] : []))
      : [];
    const gear = Array.isArray(r.gear) ? (r.gear as (Obj | null)[]).map((g) => (g && typeof g.name === "string" ? { id: num(g.id), name: g.name, itemLevel: num(g.itemLevel) } : null)) : [];
    return [{ name, server: typeof server.name === "string" ? server.name : "", region: typeof server.region === "string" ? server.region : "", amount: num(r.amount), talents, gear }];
  });
}

export type Popular<T> = T & { count: number; share: number };

/** The most chosen talents among the players, with the share of players who picked each one. */
export function popularTalents(players: RankedPlayer[], limit = 30): Popular<RankedTalent>[] {
  const withTalents = players.filter((p) => p.talents.length > 0);
  const n = withTalents.length;
  const count = new Map<string, Popular<RankedTalent>>();
  for (const p of withTalents)
    for (const t of p.talents) {
      const k = String(t.id || t.name);
      const cur = count.get(k) ?? { ...t, count: 0, share: 0 };
      cur.count += 1;
      count.set(k, cur);
    }
  return [...count.values()]
    .map((t) => ({ ...t, share: n ? t.count / n : 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** For each slot, the most worn items among the players (top three). */
export function popularGear(players: RankedPlayer[]): { slot: Slot; items: Popular<RankedItem>[] }[] {
  const n = players.filter((p) => p.gear.length > 0).length;
  return SHOWN.flatMap((slot) => {
    const i = SLOTS.indexOf(slot);
    const count = new Map<string, Popular<RankedItem>>();
    for (const p of players) {
      const g = p.gear[i];
      if (!g) continue;
      const k = String(g.id || g.name);
      const cur = count.get(k) ?? { ...g, count: 0, share: 0 };
      cur.count += 1;
      cur.itemLevel = Math.max(cur.itemLevel, g.itemLevel);
      count.set(k, cur);
    }
    const items = [...count.values()]
      .map((x) => ({ ...x, share: n ? x.count / n : 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
    return items.length ? [{ slot, items }] : [];
  });
}
