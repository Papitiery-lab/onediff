import { describe, expect, it } from "vitest";
import { isUsable, spellsOf } from "./spells";

describe("Poutch spells", () => {
  it("offers a class's spells with variants, plus the common spells", () => {
    const l = spellsOf(11);
    expect(l.filter((s) => !s.common)).toHaveLength(44);
    expect(l.some((s) => s.common && s.name[0] === "Flamiche")).toBe(true);
  });
  it("reads the Sacrieur's Hémorragie and Assaut", () => {
    const l = spellsOf(11);
    const h = l.find((s) => s.name[0] === "Hémorragie" && s.variantOf == null)!;
    expect(h.hits[0]).toMatchObject({ kind: "steal", el: "a", min: 22, max: 26 });
    expect(l.find((s) => s.name[0] === "Assaut")!.swap).toBe(true);
  });
  it("uses the best element for Flamiche and never simulates a spell it cannot read", () => {
    const f = spellsOf(11).find((s) => s.name[0] === "Flamiche")!;
    expect(f.hits[0].el).toBe("b");
    for (let c = 1; c <= 20; c++) for (const s of spellsOf(c)) if (s.status === "no") expect(isUsable(s)).toBe(false);
  });
  it("finds spells with a bonus on the caster in at least some classes", () => {
    const n = Array.from({ length: 20 }, (_, i) => spellsOf(i + 1)).flat().filter((s) => s.buffs.length > 0).length;
    expect(n).toBeGreaterThan(5);
  });
});
