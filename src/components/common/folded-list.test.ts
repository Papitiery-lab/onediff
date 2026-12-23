import { describe, expect, it } from "vitest";
import { splitFolded } from "./folded-list";

describe("splitFolded", () => {
  it("never loses an item", () => {
    const list = Array.from({ length: 519 }, (_, i) => i);
    const [a, b] = splitFolded(list, 30);
    expect(a.length).toBe(30);
    expect(a.length + b.length).toBe(519);
    expect([...a, ...b]).toEqual(list);
  });
  it("keeps a short list whole", () => {
    expect(splitFolded([1, 2], 30)).toEqual([[1, 2], []]);
  });
});
