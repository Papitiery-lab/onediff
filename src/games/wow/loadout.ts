import type { PlayerLoadout } from "./blizzard";

export type Counted = { name: string; count: number; share: number };

const top = (m: Map<string, number>, n: number, limit: number): Counted[] =>
  [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([name, count]) => ({ name, count, share: n ? count / n : 0 }));

/**
 * What the best players of a spec have in common: the most used enchant of each slot, the most used gems and the most
 * chosen talents, each with the share of players. Pure, no network.
 */
export function popularLoadout(players: PlayerLoadout[], limits = { talents: 40, gems: 4 }) {
  const n = players.length;
  const enchants = new Map<string, Map<string, number>>();
  const gems = new Map<string, number>();
  const talents = new Map<string, number>();
  for (const p of players) {
    // Both rings and both trinkets count as one slot, and a player counts once per enchant and per gem.
    const mine = new Set<string>();
    const myGems = new Set<string>();
    for (const g of p.gear) {
      const slot = g.slot.replace(/_2$/, "_1");
      if (g.enchant) mine.add(`${slot}\u0000${g.enchant}`);
      for (const gem of g.gems) myGems.add(gem);
    }
    for (const k of mine) {
      const [slot, enchant] = k.split("\u0000");
      const m = enchants.get(slot) ?? new Map<string, number>();
      m.set(enchant, (m.get(enchant) ?? 0) + 1);
      enchants.set(slot, m);
    }
    for (const gem of myGems) gems.set(gem, (gems.get(gem) ?? 0) + 1);
    for (const t of new Set(p.talents.map((x) => x.name))) talents.set(t, (talents.get(t) ?? 0) + 1);
  }
  return {
    players: n,
    enchants: [...enchants.entries()].map(([slot, m]) => ({ slot, best: top(m, n, 2) })),
    gems: top(gems, n, limits.gems),
    talents: top(talents, n, limits.talents),
  };
}
