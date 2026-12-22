import { describe, expect, it } from "vitest";
import { mapKindOf } from "./pro-meta-data";

describe("mapKindOf", () => {
  it("knows hybrid maps from the sheets, the extra list and the words in the name", () => {
    expect(mapKindOf("Baltic")).toBe("water"); // Martin (22/12) files Baltic under water
    expect(mapKindOf("The Danube River")).toBe("hybrid");
    expect(mapKindOf("Boulder Bay")).toBe("hybrid");
    expect(mapKindOf("Crystal Lake")).toBe("hybrid");
    expect(mapKindOf("Archipelago")).toBe("water");
    expect(mapKindOf("Dry Arabia")).toBe("land");
    expect(mapKindOf(null)).toBe("land");
  });
});
