import type { ToolUnit } from "./units";

// Pure helpers, kept apart from units.ts (server-only data fetching) so client components can import them.

/**
 * Units a civilization can field at an age: the strongest variation of each base unit
 * available by then (a spearman in Castle age is the veteran one).
 */
export function unitsFor(units: ToolUnit[], civ: string, age: number, { combatOnly = true } = {}): ToolUnit[] {
  const best = new Map<string, ToolUnit>();
  for (const u of units) {
    if (u.age > age || !u.civs.includes(civ) || (combatOnly && !u.combat)) continue;
    const seen = best.get(u.baseId);
    if (!seen || u.age > seen.age) best.set(u.baseId, u);
  }
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

/**
 * The unit of `options` closest to `target` (a unit of another civ or age): same base unit if
 * there is one, else the one sharing the most classes (a royal knight becomes a lancer for the
 * Chinese, a longbowman an archer).
 */
export function closestUnit(options: ToolUnit[], target: ToolUnit | undefined): ToolUnit | undefined {
  if (!target) return undefined;
  const same = options.find((u) => u.baseId === target.baseId);
  if (same) return same;
  const want = new Set(target.classes);
  const ranged = target.weapons.some((w) => w.type === "ranged");
  let best: ToolUnit | undefined;
  let bestScore = -1;
  for (const u of options) {
    const shared = u.classes.filter((c) => want.has(c)).length;
    const score = shared / (want.size + u.classes.length - shared) + (u.weapons.some((w) => w.type === "ranged") === ranged ? 0.5 : 0);
    if (score > bestScore) [best, bestScore] = [u, score];
  }
  return best;
}
