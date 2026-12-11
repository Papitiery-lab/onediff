import { describe, expect, it } from "vitest";
import { findPlayer } from "./player";

const tour = (id: string, date: string) => ({ id, name: `T${id}`, date, format: "M-D", players: 32 });
const line = (player: string, name: string, w: number, l: number) => ({ player, name, placing: 3, wins: w, losses: l, ties: 0, mons: ["Garchomp"] });

describe("findPlayer", () => {
  const tours = [
    { tour: tour("a", "2026-12-08T10:00:00Z"), lines: [line("braxtonbo2025", "Braxton", 5, 3), line("x", "X", 1, 1)] },
    { tour: tour("b", "2026-12-10T10:00:00Z"), lines: [line("other", "Brax Ton", 6, 2)] },
    { tour: tour("c", "2026-12-09T10:00:00Z"), lines: [line("zzz", "Z", 0, 4)] },
  ];
  it("finds a player by username or display name, newest first, and sums the record", () => {
    const s = findPlayer("Braxton", tours)!;
    expect(s.results.map((r) => r.id)).toEqual(["b", "a"]);
    expect(s.wins).toBe(11);
    expect(s.losses).toBe(5);
    expect(s.winRate).toBeCloseTo(68.75, 2);
  });
  it("matches without caring for case, spaces and punctuation", () => {
    expect(findPlayer("BraxtonBo-2025", tours)?.results).toHaveLength(1);
  });
  it("is null for an unknown or empty name", () => {
    expect(findPlayer("nobody", tours)).toBeNull();
    expect(findPlayer(" ", tours)).toBeNull();
  });
});
