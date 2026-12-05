import type { ToolUnit } from "./units";

/**
 * Production calculator: what a production plan (units, number of buildings) costs per
 * minute, and how many villagers it takes to pay for it.
 */

export type Resource = "food" | "wood" | "gold" | "stone" | "oliveoil";
export const RESOURCES: Resource[] = ["food", "wood", "gold", "stone", "oliveoil"];
export const RESOURCE_LABEL: Record<Resource, string> = {
  food: "Nourriture",
  wood: "Bois",
  gold: "Or",
  stone: "Pierre",
  oliveoil: "Huile d'olive",
};

/**
 * Default gather rates, resources per villager per minute. Rough averages before upgrades
 * (around 0.65 per second), to change on the page: they depend on the resource, the
 * distance to the drop-off and the upgrades.
 */
export const DEFAULT_RATES: Record<Resource, number> = { food: 40, wood: 40, gold: 40, stone: 40, oliveoil: 40 };

export type PlanLine = { unit: ToolUnit; buildings: number };
export type PlanRow = { unit: ToolUnit; buildings: number; perMinute: number; cost: Record<Resource, number> };
export type Plan = {
  rows: PlanRow[];
  /** Resources spent per minute when every building produces non-stop. */
  perMinute: Record<Resource, number>;
  /** Villagers needed on each resource, rounded up. */
  villagers: Record<Resource, number>;
  totalVillagers: number;
  /** Population added per minute. */
  popPerMinute: number;
};

const zero = (): Record<Resource, number> => ({ food: 0, wood: 0, gold: 0, stone: 0, oliveoil: 0 });

/** `speedBonus` > 0 shortens production time (0.2 = 20 % faster, as some civ bonuses do). */
export function plan(lines: PlanLine[], rates: Record<Resource, number> = DEFAULT_RATES, speedBonus = 0): Plan {
  const perMinute = zero();
  let popPerMinute = 0;
  const rows: PlanRow[] = [];
  for (const { unit, buildings } of lines) {
    if (buildings <= 0 || unit.costs.time <= 0) continue;
    const time = unit.costs.time / (1 + speedBonus);
    const n = (60 / time) * buildings;
    const cost = zero();
    for (const r of RESOURCES) {
      cost[r] = unit.costs[r] * n;
      perMinute[r] += cost[r];
    }
    popPerMinute += unit.costs.popcap * n;
    rows.push({ unit, buildings, perMinute: n, cost });
  }
  const villagers = zero();
  for (const r of RESOURCES) villagers[r] = perMinute[r] > 0 ? Math.ceil(perMinute[r] / Math.max(1, rates[r])) : 0;
  return { rows, perMinute, villagers, totalVillagers: RESOURCES.reduce((s, r) => s + villagers[r], 0), popPerMinute };
}
