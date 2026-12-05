import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { buildTree, type RawData } from "./tech-tree";
import fixture from "./__fixtures__/tech-tree.json";

const raw = fixture as unknown as RawData;

describe("buildTree", () => {
  it("puts each unit under every building that makes it, at its first age", () => {
    const fr = buildTree(raw, "fr", { translate: false });
    const col = (id: string) => fr.columns.find((c) => c.building.id === id);
    expect(col("barracks")?.byAge[0].map((i) => i.id)).toContain("spearman");
    expect(col("stable")?.byAge[1].map((i) => i.id)).toEqual(expect.arrayContaining(["horseman", "royal-knight"]));
    expect(col("school-of-cavalry")?.landmark).toBe(true);
    expect(col("mill")?.byAge[1].map((i) => i.id)).toContain("horticulture");
  });
  it("keeps landmarks after the usual buildings and flags unique units", () => {
    const fr = buildTree(raw, "fr", { translate: false });
    const ids = fr.columns.map((c) => c.building.id);
    expect(ids.indexOf("school-of-cavalry")).toBeGreaterThan(ids.indexOf("stable"));
    const knight = fr.columns.flatMap((c) => c.byAge.flat()).find((i) => i.id === "royal-knight")!;
    expect(knight.unique).toBe(true);
    expect(knight.costs?.food).toBeGreaterThan(0);
    const spear = fr.columns.flatMap((c) => c.byAge.flat()).find((i) => i.id === "spearman")!;
    expect(spear.unique).toBe(false);
  });
  it("only shows what the civilization has", () => {
    const en = buildTree(raw, "en", { translate: false });
    const all = en.columns.flatMap((c) => c.byAge.flat()).map((i) => i.id);
    expect(all).toContain("longbowman");
    expect(all).not.toContain("royal-knight");
    expect(en.columns.some((c) => c.building.id === "school-of-cavalry")).toBe(false);
  });
});
