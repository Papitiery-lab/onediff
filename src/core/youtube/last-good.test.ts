import { describe, expect, it } from "vitest";
import { withLastGood } from "./channel-feed";

const v = (id: string, published?: string) => ({ id, title: id, channel: "A", published });

describe("a channel YouTube refuses for a while", () => {
  it("keeps its last known videos, and the dates already read", () => {
    const memory = new Map();
    expect(withLastGood("a", [], memory)).toEqual([]);
    expect(withLastGood("a", [v("x", "2026-12-20T00:00:00Z")], memory)).toHaveLength(1);
    // The feed fails: the list stays.
    expect(withLastGood("a", [], memory).map((x) => x.id)).toEqual(["x"]);
    // The page answers without dates: the known date is kept, the new video has none yet.
    expect(withLastGood("a", [v("y"), v("x")], memory)).toEqual([v("y"), v("x", "2026-12-20T00:00:00Z")]);
    expect(withLastGood("b", [], memory)).toEqual([]);
  });
});
