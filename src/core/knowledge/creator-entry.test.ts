import { describe, expect, it } from "vitest";
import { firstLine } from "./creator-entry";

describe("firstLine", () => {
  it("keeps the first sentence", () => {
    expect(firstLine("Lance le sort. Puis attends.")).toBe("Lance le sort.");
  });
  it("keeps a text without a full stop whole when it is short", () => {
    expect(firstLine("Toujours garder le CD")).toBe("Toujours garder le CD");
  });
  it("cuts a very long first sentence at 140 characters", () => {
    const long = "a".repeat(300);
    expect(firstLine(long).length).toBeLessThanOrEqual(140);
    expect(firstLine(long).endsWith("…")).toBe(true);
  });
});
