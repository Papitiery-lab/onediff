import { describe, expect, it } from "vitest";
import { cleanBuild } from "../gallery";
import { cleanSpells, decodeBuild, encodeBuild, newBuild } from "../model";
import { spellsOf } from "./spells";
import { choicesOf, pick, takenBy, takenIn } from "./variants";

const IOP = spellsOf(8);
const id = (name: string) => IOP.find((s) => s.name[0] === name)!.id;
const five = (o: Partial<Record<"neutral" | "earth" | "fire" | "water" | "air", number>>) => ({ neutral: 0, earth: 0, fire: 0, water: 0, air: 0, ...o });
const sheet = (chars: Parameters<typeof five>[0], level = 200) => ({ atk: { chars: five(chars), elementDamage: five({}), level } as never });
const names = (l: ReturnType<typeof takenBy>) => l.filter((s) => !s.common).map((s) => s.name[0]);

describe("spell variants", () => {
  it("gives every class one spell of each pair, and nothing is lost", () => {
    for (let c = 1; c <= 20; c++) {
      const own = spellsOf(c).filter((s) => !s.weapon);
      const choices = choicesOf(spellsOf(c));
      expect(choices.flat()).toHaveLength(own.length);
      expect(choices.every((x) => x.length === 2 || x.every((s) => s.lineage) || c > 18), `class ${c}`).toBe(true);
      expect(takenBy(spellsOf(c), null, "", sheet({ fire: 900 }))).toHaveLength(choices.length);
    }
  });
  it("follows the element of the build when nothing was chosen", () => {
    const earth = names(takenBy(IOP, null, "iop", sheet({ earth: 900 })));
    expect(earth).toEqual(expect.arrayContaining(["Pression", "Accumulation", "Pugilat", "Bond"]));
    expect(earth).not.toContain("Couperet");
    const fire = names(takenBy(IOP, null, "iop", sheet({ fire: 900 })));
    expect(fire).toContain("Couperet");
    expect(fire).not.toContain("Accumulation");
    // Nothing to tell them apart by the element: the first of the pair.
    expect(earth).toContain("Vitalité");
  });
  it("takes the spell of a pair that pushes for a gear made to push", () => {
    const push = (pushDamage: number) => ({ atk: { chars: five({ earth: 300 }), elementDamage: five({}), level: 200, pushDamage } as never });
    expect(names(takenBy(IOP, null, "iop", push(520)))).toContain("Violence");
    expect(names(takenBy(IOP, null, "iop", push(0)))).not.toContain("Violence");
  });
  it("takes what the player chose, for their class only", () => {
    const b = { cls: "iop", spells: [id("Fracture"), id("Duel")] };
    const l = names(takenBy(IOP, b, "iop", sheet({ earth: 900 })));
    expect(l).toEqual(expect.arrayContaining(["Fracture", "Duel", "Couperet", "Vitalité"]));
    for (const no of ["Pression", "Emprise", "Accumulation"]) expect(l).not.toContain(no);
    expect(names(takenBy(IOP, { ...b, cls: "cra" }, "iop", sheet({ earth: 900 })))).toContain("Pression");
  });
  it("gives a choice between the two spells of each common pair", () => {
    const all = (b: Parameters<typeof takenBy>[1], chars = {}) => takenBy(IOP, b, "iop", sheet(chars)).filter((s) => s.common).map((s) => s.name[0]);
    expect(all(null)).toHaveLength(13);
    expect(all(null)).toContain("Libération");
    expect(all(null)).not.toContain("Attraction");
    const choices = choicesOf(IOP);
    const picks = pick(choices, new Set(takenBy(IOP, null, "iop", sheet({})).map((s) => s.id)), id("Attraction"));
    expect(all({ cls: "iop", spells: picks })).toContain("Attraction");
    // And back: the first spell of the pair is told as well.
    const back = pick(choices, new Set(takenBy(IOP, { cls: "iop", spells: picks }, "iop", sheet({})).map((s) => s.id)), id("Libération"));
    expect(all({ cls: "iop", spells: back })).toContain("Libération");
    // A build saved before the common spells had a choice follows its gear, not the first of each pair.
    expect(all({ cls: "iop", spells: [id("Duel")] }, { fire: 900 })).toEqual(all(null, { fire: 900 }));
    expect(back.length).toBeLessThanOrEqual(40);
  });
  it("keeps the first spell until the variant is learned", () => {
    const c = choicesOf(IOP).find((x) => x[0].name[0] === "Pression")!;
    expect(takenIn(c, [id("Fracture")], [], 50).name[0]).toBe("Pression");
    expect(takenIn(c, [id("Fracture")], [], 200).name[0]).toBe("Fracture");
  });
  it("changes one choice and leaves the others", () => {
    const choices = choicesOf(IOP);
    const first = pick(choices, new Set([id("Pression"), id("Duel")]), id("Fracture"));
    expect(first.sort()).toEqual([id("Fracture"), id("Duel")].sort());
    expect(pick(choices, new Set(first), id("Emprise"))).toEqual([id("Fracture")]);
  });
  it("goes with a build in a link and in the gallery, and refuses anything else", () => {
    const b = { ...newBuild("a"), name: "A", cls: "iop", slots: { amulet: 5 }, spells: [id("Duel")] };
    expect(decodeBuild(encodeBuild(b), "b")?.spells).toEqual(b.spells);
    expect(decodeBuild(encodeBuild({ ...b, spells: [] }), "b")?.spells).toEqual([]);
    expect(decodeBuild(encodeBuild({ ...b, spells: undefined }), "b")).not.toHaveProperty("spells");
    expect(cleanBuild(b)?.spells).toEqual(b.spells);
    expect(cleanSpells(["x", -1, 2.5, 7, 7])).toEqual([7]);
    expect(cleanSpells("7")).toBeUndefined();
  });
});
