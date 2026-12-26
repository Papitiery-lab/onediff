import { describe, expect, it } from "vitest";
import { NOTES } from "./notes";

describe("release notes", () => {
  it("are newest first, with unique dates", () => {
    const dates = NOTES.map((n) => n.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(new Set(dates).size).toBe(dates.length);
  });
  it("are written in French and English everywhere", () => {
    for (const n of NOTES) {
      for (const t of [n.title, n.summary, ...n.groups.flatMap((g) => [g.title, ...g.items])]) {
        expect(t.fr.trim().length).toBeGreaterThan(0);
        expect(t.en.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
