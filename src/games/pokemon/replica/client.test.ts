import { describe, expect, it } from "vitest";
import { isCurrent } from "./client";

describe("replica regulation", () => {
  it("keeps only the current regulation", () => {
    expect(isCurrent("M-D")).toBe(true);
    expect(isCurrent("Regulation Set M-D")).toBe(true);
    expect(isCurrent("M-C")).toBe(false);
    expect(isCurrent("")).toBe(false);
  });
});
