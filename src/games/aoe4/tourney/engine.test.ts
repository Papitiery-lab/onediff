import { describe, expect, it } from "vitest";
import { canEdit, compute, groupsOf, seedOrder, validScore, type Board, type Config, type Results } from "./engine";

/** Plays every ready match until none is left: the lower entrant number (the better seed) wins 2-0. */
function playAll(config: Config, n: number, results: Results = {}, upset: (id: string) => boolean = () => false): { board: Board; results: Results } {
  for (let guard = 0; guard < 500; guard++) {
    const board = compute(config, n, results);
    const next = board.matches.find((m) => m.status === "ready");
    if (!next) return { board, results };
    const better = next.entrants[0]! < next.entrants[1]! ? 0 : 1;
    const side = upset(next.id) ? 1 - better : better;
    results = { ...results, [next.id]: side === 0 ? [2, 0] : [0, 2] };
  }
  throw new Error("never ends");
}
const ids = (b: Board, status?: string) => b.matches.filter((m) => !status || m.status === status).map((m) => m.id);

describe("tournament formats", () => {
  it("seeds a bracket so the best two meet last", () => {
    expect(seedOrder(8)).toEqual([0, 7, 3, 4, 1, 6, 2, 5]);
  });

  it("single elimination: byes for the top seeds, and the first seed wins when seeds hold", () => {
    const start = compute({ kind: "single" }, 6, {});
    expect(start.matches.filter((m) => m.status === "bye").map((m) => m.winner)).toEqual([0, 1]);
    expect(ids(start, "ready")).toEqual(["W1-2", "W1-4"]);
    const { board } = playAll({ kind: "single", thirdPlace: true }, 8);
    expect(board.champion).toBe(0);
    expect(board.matches.find((m) => m.id === "WT")!.entrants.sort()).toEqual([2, 3]);
    expect(board.matches.find((m) => m.id === board.finalId)!.entrants.sort()).toEqual([0, 1]);
  });

  it("double elimination: a loser comes back through the losers bracket to the grand final", () => {
    // The first seed loses its first match, then wins everything.
    const { board } = playAll({ kind: "double" }, 8, {}, (id) => id === "W1-1");
    const final = board.matches.find((m) => m.id === "F1-1")!;
    expect(final.status).toBe("done");
    expect(final.entrants).toContain(0);
    expect(board.champion).toBe(0);
    // 8 entrants: 7 winners matches, 6 losers matches, 1 grand final.
    expect(board.matches.length).toBe(14);
    expect(board.matches.every((m) => m.status === "done")).toBe(true);
  });

  it("double elimination with byes ends too", () => {
    for (const n of [4, 5, 6, 7, 9, 13]) {
      const { board } = playAll({ kind: "double" }, n);
      expect(board.champion, `n=${n}`).toBe(0);
      expect(board.matches.some((m) => m.status === "wait" || m.status === "ready"), `n=${n}`).toBe(false);
    }
  });

  it("round robin: everyone meets everyone once", () => {
    const { board } = playAll({ kind: "roundrobin" }, 5);
    expect(board.matches.length).toBe(10);
    expect(new Set(board.matches.map((m) => m.entrants.join("-"))).size).toBe(10);
    expect(board.tables[0].rows.map((r) => r.wins)).toEqual([4, 3, 2, 1, 0]);
    expect(board.champion).toBe(0);
  });

  it("groups then bracket: snake groups, the two best go through, A1 meets B2", () => {
    expect(groupsOf(8, 2)).toEqual([[0, 3, 4, 7], [1, 2, 5, 6]]);
    const start = compute({ kind: "groups", groups: 2 }, 8, {});
    expect(start.matches.filter((m) => m.stage === "G").length).toBe(12);
    expect(start.matches.filter((m) => m.id.startsWith("P")).every((m) => m.status === "wait")).toBe(true);
    const { board } = playAll({ kind: "groups", groups: 2, thirdPlace: true }, 8);
    expect(board.tables.map((t) => t.rows.slice(0, 2).map((r) => r.e))).toEqual([[0, 3], [1, 2]]);
    const semis = board.matches.filter((m) => m.id.startsWith("P1-")).map((m) => [...m.entrants].sort());
    expect(semis).toEqual([[0, 2], [1, 3]]);
    expect(board.champion).toBe(0);
  });

  it("swiss: rounds drawn one after the other, no rematch, a bye for an odd field", () => {
    const start = compute({ kind: "swiss" }, 8, {});
    expect(start.rounds).toBe(3);
    expect(start.matches.map((m) => m.entrants)).toEqual([[0, 4], [1, 5], [2, 6], [3, 7]]);
    const { board } = playAll({ kind: "swiss" }, 8);
    expect(board.matches.length).toBe(12);
    expect(new Set(board.matches.map((m) => [...m.entrants].sort().join("-"))).size).toBe(12);
    expect(board.champion).toBe(0);
    expect(board.tables[0].rows[0].wins).toBe(3);
    const odd = playAll({ kind: "swiss" }, 7).board;
    const byes = odd.matches.filter((m) => m.status === "bye").map((m) => m.winner);
    expect(byes.length).toBe(3);
    expect(new Set(byes).size).toBe(3);
  });

  it("locks a score once a later match rests on it", () => {
    let results: Results = { "W1-1": [2, 1], "W1-2": [0, 2] };
    let board = compute({ kind: "single" }, 4, results);
    expect(canEdit(board, "W1-1")).toBe(true);
    results = { ...results, "W2-1": [2, 0] };
    board = compute({ kind: "single" }, 4, results);
    expect(canEdit(board, "W1-1")).toBe(false);
    expect(canEdit(board, "W2-1")).toBe(true);
    // A corrected score moves the right entrant on.
    const fixed = compute({ kind: "single" }, 4, { "W1-1": [1, 2], "W1-2": [0, 2] });
    expect(fixed.matches.find((m) => m.id === "W2-1")!.entrants).toEqual([3, 2]);
  });

  it("accepts only scores a series can end on", () => {
    expect(validScore([2, 1], 3)).toBe(true);
    expect(validScore([3, 0], 5)).toBe(true);
    expect(validScore([1, 1], 3)).toBe(false);
    expect(validScore([3, 1], 3)).toBe(false);
    expect(validScore([1, 0], 3)).toBe(false);
  });
});
