import { describe, expect, it } from "vitest";
import { generalTips } from "./index";
import { LEVELS, PATHS, pathTips } from "./paths";

describe("paths by level", () => {
  it("only names general tips that exist, never twice in the whole set of paths", () => {
    const known = new Set(generalTips().map((t) => t.id));
    const ids = LEVELS.flatMap((l) => PATHS[l].flatMap((s) => s.tips));
    expect(ids.filter((id) => !known.has(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("gives every step at least 5 tips", () => {
    for (const l of LEVELS) for (const s of PATHS[l]) expect(pathTips(l)[s.id].length).toBeGreaterThanOrEqual(5);
  });
});
