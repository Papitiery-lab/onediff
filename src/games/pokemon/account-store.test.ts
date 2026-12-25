import { describe, expect, it } from "vitest";
import { cleanEntries, cleanGone } from "./account-store";

const ok = () => true;
describe("account store", () => {
  it("keeps valid entries only and caps the list", () => {
    const list = [
      { id: "a1b2c3d4-e5f6", at: "2026-12-25T10:00:00Z", sets: [] },
      { id: "x", at: "" },
      { id: "bad id!", at: "" },
      { at: "" },
      null,
      { id: "okok", at: "2026-12-25T10:00:00Z" },
    ];
    expect(cleanEntries(list, 10, ok).map((e) => e.id)).toEqual(["a1b2c3d4-e5f6", "okok"]);
    expect(cleanEntries(list, 1, ok)).toHaveLength(1);
    expect(cleanEntries("nope", 5, ok)).toEqual([]);
  });
  it("drops entries the check refuses and the ones that are too big", () => {
    expect(cleanEntries([{ id: "abcd", at: "", sets: [1, 2, 3, 4, 5, 6, 7] }], 5, (e) => Array.isArray(e.sets) && e.sets.length <= 6)).toEqual([]);
    expect(cleanEntries([{ id: "abcd", at: "", pad: "x".repeat(70_000) }], 5, ok)).toEqual([]);
  });
});

describe("deletions in a request", () => {
  it("keeps valid ids with a date only", () => {
    const g = cleanGone([{ id: "abcd", at: "2026-12-25T10:00:00Z" }, { id: "abcd" }, { id: "no", at: "2026-12-25T10:00:00Z" }, { id: "efgh", at: "nope" }, null], 10);
    expect(g).toEqual([{ id: "abcd", at: "2026-12-25T10:00:00Z" }]);
    expect(cleanGone("x", 3)).toEqual([]);
  });
});
