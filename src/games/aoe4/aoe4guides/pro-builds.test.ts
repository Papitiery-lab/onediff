import { describe, expect, it } from "vitest";
import { proBuildRank } from "./pro-builds";

describe("proBuildRank", () => {
  it("brings the builds of Valdi, Swaggy and Beastyqt first", () => {
    expect(proBuildRank({ creatorName: "Swaggy Professor", author: "Jitterbug", title: "x" })).toBe(0);
    expect(proBuildRank({ creatorName: "Valdemar", author: "x", title: "x" })).toBe(0);
    expect(proBuildRank({ creatorName: "BeastyqtSC2", author: "x", title: "x" })).toBe(0);
    expect(proBuildRank({ creatorName: "Mao Mao", author: "Mxswat", title: "Fast castle" })).toBe(1);
  });
});
