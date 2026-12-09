/**
 * Consumables of the best players of a spec, read from Warcraft Logs "combatantinfo" events (the auras a player has when a fight starts:
 * flask, food, augment rune, weapon oil). Pure, no network. The live shape of Warcraft Logs could not be checked from the cloud (the
 * proxy there overrides the bearer token), so the reader is tolerant and skips what it does not know. Potions used during the fight are not auras
 * at the pull and are not counted.
 */
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

export const CONSUMABLE_KINDS = ["flask", "food", "rune", "oil"] as const;
export type ConsumableKind = (typeof CONSUMABLE_KINDS)[number];

/** Which kind of consumable an aura is, from its (English or French) name. Null for anything else. Pure. */
export function consumableKind(name: string): ConsumableKind | null {
  const n = name.toLowerCase();
  if (/flask|phial|flacon|fiole/.test(n)) return "flask";
  if (/well fed|bien nourri|^hearty|feast|festin/.test(n)) return "food";
  if (/augment|rune|renforcement/.test(n)) return "rune";
  if (/\boil\b|whetstone|weightstone|sharpening|huile|pierre à aiguiser/.test(n)) return "oil";
  return null;
}

export type Aura = { id: number; name: string; icon: string | null };
export type PlayerAuras = { name: string; auras: Aura[] };

/** The report's combatant info events, joined to the players' names through the actor list. Tolerant. Pure. */
export function toPlayerAuras(report: unknown): PlayerAuras[] {
  const r = obj(report);
  const actors = new Map<number, string>();
  for (const a of Array.isArray(obj(r?.masterData)?.actors) ? (obj(r?.masterData)!.actors as unknown[]) : []) {
    const o = obj(a);
    const id = num(o?.id);
    const name = str(o?.name);
    if (id != null && name) actors.set(id, name);
  }
  const events = obj(r?.events)?.data;
  return (Array.isArray(events) ? events : []).flatMap((e) => {
    const o = obj(e);
    const name = actors.get(num(o?.sourceID) ?? -1);
    if (!o || !name || !Array.isArray(o.auras)) return [];
    const auras = (o.auras as unknown[]).flatMap((a) => {
      const x = obj(a);
      const id = num(x?.ability);
      const nm = str(x?.name);
      return x && id != null && nm ? [{ id, name: nm, icon: str(x.icon)?.replace(/\.(jpg|png)$/i, "") ?? null }] : [];
    });
    return [{ name, auras }];
  });
}

export type ConsumableShare = Aura & { count: number; share: number };
export type Consumables = { players: number; kinds: { kind: ConsumableKind; items: ConsumableShare[] }[] };

/** Per kind, the most used consumables among the players (a player counts once per consumable). Pure. */
export function aggregateConsumables(players: PlayerAuras[], limit = 3): Consumables {
  const n = players.length;
  const by = new Map<ConsumableKind, Map<number, ConsumableShare>>();
  for (const p of players) {
    const seen = new Set<number>();
    for (const a of p.auras) {
      const kind = consumableKind(a.name);
      if (!kind || seen.has(a.id)) continue;
      seen.add(a.id);
      const m = by.get(kind) ?? new Map<number, ConsumableShare>();
      const cur = m.get(a.id) ?? { ...a, count: 0, share: 0 };
      cur.count += 1;
      m.set(a.id, cur);
      by.set(kind, m);
    }
  }
  return {
    players: n,
    kinds: CONSUMABLE_KINDS.flatMap((kind) => {
      const m = by.get(kind);
      if (!m) return [];
      return [{ kind, items: [...m.values()].map((x) => ({ ...x, share: n ? x.count / n : 0 })).sort((a, b) => b.count - a.count).slice(0, limit) }];
    }),
  };
}
