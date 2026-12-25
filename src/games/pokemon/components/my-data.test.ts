import { describe, expect, it } from "vitest";
import { mergeById, mergeGone, mergeLists } from "./my-data";

describe("mergeById", () => {
  it("keeps what is only on one side, newest copy wins, newest first", () => {
    const phone = [{ id: "a", at: "2026-12-25T10:00:00Z", name: "phone" }, { id: "b", at: "2026-12-25T09:00:00Z", name: "only phone" }];
    const account = [{ id: "a", at: "2026-12-25T11:00:00Z", name: "account" }, { id: "c", at: "2026-12-24T09:00:00Z", name: "only account" }];
    const m = mergeById(phone, account);
    expect(m.map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(m[0].name).toBe("account");
  });
  it("caps the list", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ id: `id${i}`, at: `2026-12-25T10:0${i}:00Z` }));
    expect(mergeById(many, [], 3)).toHaveLength(3);
  });
});

describe("deletions", () => {
  const e = (id: string, at: string) => ({ id, at });
  it("keeps a deleted entry deleted when another device still has it", () => {
    const phone = [e("a", "2026-12-25T10:00:00Z")];
    const gone = [{ id: "a", at: "2026-12-25T12:00:00Z" }];
    expect(mergeLists([], phone, gone)).toEqual([]);
  });
  it("brings an entry back if it was changed after the deletion", () => {
    const edited = [e("a", "2026-12-25T13:00:00Z")];
    expect(mergeLists(edited, [], [{ id: "a", at: "2026-12-25T12:00:00Z" }])).toHaveLength(1);
  });
  it("keeps the latest deletion per id and forgets the old ones", () => {
    const now = Date.parse("2026-12-25T12:00:00Z");
    const m = mergeGone([{ id: "a", at: "2026-12-20T00:00:00Z" }], [{ id: "a", at: "2026-12-24T00:00:00Z" }, { id: "b", at: "2026-01-01T00:00:00Z" }], now);
    expect(m).toEqual([{ id: "a", at: "2026-12-24T00:00:00Z" }]);
  });
});
