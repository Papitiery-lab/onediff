import { describe, expect, it } from "vitest";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { villagerTimeline } from "./villagers";

const unit = (icon: string, finished: number[]) => ({ type: "Unit", icon, finished, constructed: [], destroyed: [] });
const player = (items: ReturnType<typeof unit>[]) =>
  ({ buildOrder: [{ type: "Building", icon: "icons/races/common/buildings/town_centre_capitol", finished: [], constructed: [0], destroyed: [] }, ...items] }) as unknown as SummaryPlayer;
const every = (step: number, n: number, from = step) => Array.from({ length: n }, (_, i) => from + i * step);

describe("villager production", () => {
  it("counts nothing missing for a town center that never stops", () => {
    expect(villagerTimeline(player([unit("icons/races/common/units/villager", every(20, 40))]), 900).missing).toBe(0);
  });

  it("counts a Jin mounted villager at its 35 s, so non-stop production misses nothing", () => {
    const t = villagerTimeline(player([unit("icons/races/jin/units/mounted_villager", every(35, 30))]), 1100);
    expect(t.missing).toBe(0);
    expect(t.stops).toEqual([]);
  });

  it("still sees the villagers missing after a long stop", () => {
    const t = villagerTimeline(player([unit("icons/races/common/units/villager", [...every(20, 10), ...every(20, 10, 500)])]), 700);
    expect(t.missing).toBeGreaterThanOrEqual(14);
    expect(t.stops.length).toBe(1);
  });
});
