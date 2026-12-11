import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
import { battle } from "./army-battle";
import type { ToolUnit } from "./units";

const base = (o: Partial<ToolUnit>): ToolUnit => ({
  id: "x-2", baseId: "x", name: "X", age: 2, civs: ["fr"], classes: ["land_military", "infantry", "melee"],
  hitpoints: 100, armor: { melee: 0, ranged: 0 }, weapons: [], speed: 1.25,
  costs: { food: 60, wood: 20, gold: 0, stone: 0, oliveoil: 0, total: 80, time: 15, popcap: 1 },
  producedBy: ["barracks"], icon: "", combat: true, ...o,
});
const spear = base({
  id: "spearman-2", baseId: "spearman", hitpoints: 80, speed: 1.2,
  weapons: [{ type: "melee", damage: 7, speed: 1.875, range: 0.3, modifiers: [] }],
});
const archer = base({
  id: "archer-2", baseId: "archer", classes: ["land_military", "infantry", "ranged"], hitpoints: 70, speed: 1.1,
  weapons: [{ type: "ranged", damage: 6, speed: 1.6, range: 6, modifiers: [] }],
});

const army = (unit: ToolUnit, count: number, stance: "attackMove" | "kite" | "charge" = "attackMove") => ({ groups: [{ unit, count }], forge: 0, stance });

describe("army battle", () => {
  it("a bigger army of the same unit wins and the result is deterministic", () => {
    const r = battle(army(spear, 20), army(spear, 10), { distance: 10 });
    expect(r.winner).toBe("a");
    expect(r.survivors.a[0]).toBeGreaterThan(0);
    expect(r.survivors.b[0]).toBe(0);
    expect(r.lost.b).toBe(10 * 80);
    expect(battle(army(spear, 20), army(spear, 10), { distance: 10 }).duration).toBe(r.duration);
  });
  it("a longer start distance delays the fight", () => {
    const near = battle(army(spear, 10), army(spear, 10), { distance: 4 });
    const far = battle(army(spear, 10), army(spear, 10), { distance: 40 });
    expect(far.duration).toBeGreaterThan(near.duration + 10);
  });
  it("archers shoot during the approach, so distance helps them", () => {
    const near = battle(army(archer, 10), army(spear, 10), { distance: 4 });
    const far = battle(army(archer, 10), army(spear, 10), { distance: 30 });
    expect(far.survivors.a[0]).toBeGreaterThanOrEqual(near.survivors.a[0]);
  });
  it("handles several groups and reports survivors per group", () => {
    const a = { groups: [{ unit: spear, count: 8 }, { unit: archer, count: 8 }], forge: 0, stance: "attackMove" as const };
    const r = battle(a, army(spear, 8), { distance: 10 });
    expect(r.survivors.a).toHaveLength(2);
    expect(r.units.filter((u) => u.side === "a")).toHaveLength(16);
    expect(r.frames.length).toBeGreaterThan(2);
  });
  it("runs a large battle quickly", () => {
    const t = Date.now();
    battle(army(spear, 150), army(archer, 150, "kite"), { distance: 25 });
    expect(Date.now() - t).toBeLessThan(5000);
  });
});
