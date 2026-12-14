import { describe, expect, it } from "vitest";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { villagerSecondsByAge, villagerTimeline } from "./villagers";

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

describe("villager production by civilization", () => {
  const civPlayer = (civilization: string, items: object[], actions: Record<string, number[]> = {}) =>
    ({ ...player(items as never), civilization, actions }) as unknown as SummaryPlayer;

  it("expects French town centers to train 15 % faster in the Dark Age", () => {
    // One villager every 20 s is the pace of other civilizations, but too slow for the French.
    const slow = villagerTimeline(civPlayer("french", [unit("icons/races/common/units/villager", every(20, 30))]), 700);
    const fast = villagerTimeline(civPlayer("french", [unit("icons/races/common/units/villager", every(17.4, 34))]), 700);
    expect(slow.missing).toBeGreaterThanOrEqual(3);
    expect(fast.missing).toBe(0);
  });

  it("lets Chinese villagers come 33 % faster after the Song dynasty", () => {
    const vills = [...every(20, 15), ...every(15, 20, 315)];
    const song = { type: "Unknown", icon: "icons/races/chinese/song", finished: [300], constructed: [], destroyed: [] };
    expect(villagerTimeline(civPlayer("chinese", [unit("icons/races/common/units/villager", vills), song]), 620).missing).toBe(0);
    // Without the Song dynasty, the same 20 s pace after 5:00 is normal, and 15 s is ahead of it.
    const late = villagerTimeline(civPlayer("chinese", [unit("icons/races/common/units/villager", every(20, 30)), song]), 620);
    expect(late.missing).toBeGreaterThanOrEqual(3);
  });

  it("counts Golden Horde pairs every 37 s and Vikings every 22 s as non-stop", () => {
    const pairs = every(37, 20).flatMap((t) => [t, t]);
    expect(villagerTimeline(civPlayer("golden_horde", [unit("icons/races/common/units/villager", pairs)]), 760).missing).toBe(0);
    expect(villagerTimeline(civPlayer("vikings", [unit("icons/races/common/units/villager", every(22, 30))]), 700).missing).toBe(0);
  });

  it("gives the encyclopedia the real seconds per villager by age", () => {
    expect(villagerSecondsByAge("french")).toEqual({ ages: [17.4, 17.4, 16.7, 16], note: "french" });
    expect(villagerSecondsByAge("jeanne_darc")).toEqual({ ages: [20, 20, 20, 20], note: null });
    expect(villagerSecondsByAge("vikings").ages[0]).toBe(22);
    expect(villagerSecondsByAge("golden_horde").note).toBe("pairs");
  });
});
