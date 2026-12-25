import { describe, expect, it } from "vitest";
import { mergeById } from "./my-data";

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
