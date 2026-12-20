import { describe, expect, it } from "vitest";
import { foreverFullName } from "./forever-surname";

describe("foreverFullName", () => {
  it("adds the surname found in the slug", () => {
    expect(foreverFullName("Algea", "algea-vivelune")).toBe("Algea Vivelune");
  });
  it("keeps the name when the slug has no surname", () => {
    expect(foreverFullName("Algea", "algea")).toBe("Algea");
  });
});
