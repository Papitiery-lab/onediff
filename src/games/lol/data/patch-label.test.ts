import { describe, expect, it } from "vitest";
import { patchLabel } from "./ddragon";

describe("patchLabel", () => {
  it("shows the number players use (season 2026 = 26.x), whatever Data Dragon says", () => {
    expect(patchLabel("16.24")).toBe("26.24");
    expect(patchLabel("26.24")).toBe("26.24");
    expect(patchLabel("16.1")).toBe("26.1");
  });
});
