import { describe, expect, it, vi } from "vitest";
import type { BuildOrder } from "./types";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const { normalizeBuild } = await import("./client");
const { referenceCheckpoints } = await import("../analysis/build-compare");

const base = { id: "x", title: "t", authorUid: "a", views: 0, score: 0 };

describe("normalizeBuild", () => {
  it("wraps an old build whose steps have no age sections (aoe4guides rFzvQhcpWLGIfxkA740u)", () => {
    const old = { ...base, steps: [{ time: "0:20", villagers: "6" }, { time: "1:00", villagers: "9" }] } as unknown as BuildOrder;
    const b = normalizeBuild(old);
    expect(b.steps).toHaveLength(1);
    expect(b.steps[0].steps.map((s) => s.time)).toEqual(["0:20", "1:00"]);
    expect(() => referenceCheckpoints(b)).not.toThrow();
  });

  it("keeps sectioned builds and drops empty steps", () => {
    const b = normalizeBuild({ ...base, steps: [{ type: "age", age: 1, steps: [{ time: "0:10" }, null] }] } as unknown as BuildOrder);
    expect(b.steps[0].steps).toEqual([{ time: "0:10" }]);
  });

  it("survives a build without steps", () => {
    expect(normalizeBuild({ ...base } as unknown as BuildOrder).steps).toEqual([]);
  });
});
