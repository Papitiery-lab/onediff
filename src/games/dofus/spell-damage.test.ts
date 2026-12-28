import { describe, expect, it } from "vitest";
import spells from "./data/spells.json";
import { damageOf } from "./spell-damage";

const find = (name: string, cls: number) => (spells as { i: number; n: string; c: number; v?: number }[]).find((s) => s.n === name && s.c === cls && s.v == null)!;

describe("spell damage", () => {
  it("covers every spell", () => expect((spells as unknown[]).every((s) => damageOf((s as { i: number }).i) !== null)).toBe(true));
  it("reads the Sacrieur's life steals and damage as seen in the game data", () => {
    const sac = (spells as { n: string; c: number }[]).find((s) => s.n === "Hémorragie")!.c;
    const top = (n: string) => damageOf(find(n, sac).i)!.ranks.at(-1)!.hits[0];
    expect(top("Hémorragie")).toMatchObject({ kind: "steal", el: "a", min: 22, max: 26 });
    expect(top("Assaut")).toMatchObject({ kind: "damage", el: "a", min: 14, max: 17 });
    expect(top("Supplice")).toMatchObject({ kind: "steal", el: "e", min: 22, max: 26 });
  });
  it("never gives a number to a spell it flags undecoded", () => {
    for (const s of spells as { i: number }[]) {
      const d = damageOf(s.i)!;
      if (d.status === "undecoded" || d.status === "none") expect(d.ranks.every((r) => r.hits.length === 0)).toBe(true);
    }
  });
  it("only gives elements the spell's own text names (independent control)", () => {
    const words = { w: /\beau\b/i, e: /\bterre\b/i, a: /\bair\b/i, f: /\bfeu\b/i, n: /neutre/i, b: /meilleur élément|meilleurs et pires éléments/i, z: /pires? éléments?/i };
    for (const s of spells as unknown as { i: number; d: string[] }[]) for (const r of damageOf(s.i)!.ranks) for (const h of r.hits) expect(s.d[0]).toMatch(words[h.el]);
  });
  it("does not add the damage of a state to the direct hit (Monnaie Sonnante, Péril)", () => {
    for (const [name, min, max] of [["Monnaie Sonnante", 29, 33], ["Péril", 43, 47]] as const) {
      const d = damageOf((spells as { i: number; n: string }[]).find((s) => s.n === name)!.i)!;
      expect(d.status).toBe("partial");
      expect(d.ranks.at(-1)!.hits.map((h) => [h.min, h.max])).toEqual([[min, max]]);
    }
  });
  it("keeps min <= max", () => {
    for (const s of spells as { i: number }[]) for (const r of damageOf(s.i)!.ranks) for (const h of [...r.hits, ...r.crit]) expect(h.min).toBeLessThanOrEqual(h.max);
  });
});
