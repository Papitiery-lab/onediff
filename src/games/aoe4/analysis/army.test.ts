import { describe, expect, it } from "vitest";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { setupThenStrike } from "./army";

const unit = (icon: string, finished: number[]) => ({ type: "Unit", icon: `icons/races/common/units/${icon}`, finished, destroyed: [] });
const player = (...items: ReturnType<typeof unit>[]) => ({ buildOrder: items }) as unknown as SummaryPlayer;
const times = (n: number, from: number, to: number) => [...Array(n)].map((_, i) => from + ((to - from) * i) / Math.max(1, n - 1));

describe("sets up, then strikes", () => {
  it("is a light army at 7:00 then a real one at 10:00", () => {
    expect(setupThenStrike(player(unit("villager", times(40, 0, 590)), unit("knight_2", [...times(4, 300, 400), ...times(12, 430, 590)])))).toBe(true);
  });
  it("is not a rush, and not a game without an army at 10:00", () => {
    expect(setupThenStrike(player(unit("spearman_1", times(12, 120, 400)), unit("archer_2", times(10, 430, 590))))).toBe(false);
    expect(setupThenStrike(player(unit("villager", times(60, 0, 590)), unit("knight_2", times(5, 300, 590))))).toBe(false);
    // Units trained after 10:00 come too late.
    expect(setupThenStrike(player(unit("knight_2", [...times(4, 300, 400), ...times(20, 610, 800)])))).toBe(false);
  });
});
