import { describe, expect, it } from "vitest";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { peakVillagers } from "./preview";

const p = (finished: number[], destroyed: number[]) =>
  ({ buildOrder: [{ id: "v", icon: "icons/races/common/units/villager", type: "Unit", finished, constructed: [], destroyed }] }) as unknown as SummaryPlayer;

describe("peakVillagers", () => {
  it("counts the most villagers alive at once", () => {
    expect(peakVillagers(p([0, 0, 20, 40, 60], [30, 50]))).toBe(3);
    expect(peakVillagers(p([], []))).toBe(0);
  });
});
