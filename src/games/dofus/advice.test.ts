import { describe, expect, it } from "vitest";
import classes from "./data/classes.json";
import { ADVICE, TIP_KINDS } from "./advice";

describe("class advice", () => {
  it("is only attached to real classes, with a kind, a text and a full source", () => {
    const slugs = new Set((classes as { s: string }[]).map((c) => c.s));
    for (const [slug, tips] of Object.entries(ADVICE)) {
      expect(slugs.has(slug)).toBe(true);
      for (const t of tips) {
        expect(TIP_KINDS).toContain(t.kind);
        expect(t.text.fr.trim().length).toBeGreaterThan(10);
        expect(t.source.video).toMatch(/^[\w-]{11}$/);
        expect(t.source.creator.trim()).not.toBe("");
        if (t.kind === "matchup") expect(slugs.has(t.vs ?? "")).toBe(true);
      }
    }
  });
});
