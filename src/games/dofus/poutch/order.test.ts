import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog";
import { RIVALS } from "../rivals";
import { worthIn, type Fight } from "./order";
import { sheetOf } from "./sheet";
import { duelFamiliesOf, spellsOf } from "./spells";
import { inBar, takenBy } from "./variants";

const bar = (gear: string, fight: Fight) => {
  const b = RIVALS.find((x) => x.id === gear)!;
  const cls = CATALOG.classBySlug.get(b.cls)!.i;
  const sheet = sheetOf(b, CATALOG);
  const l = takenBy(spellsOf(cls), b, b.cls, sheet).filter((s) => !s.weapon);
  return l.sort(inBar(undefined, worthIn(cls, sheet, l, fight)));
};
const gearOf = (cls: string, el: string) => RIVALS.find((b) => b.cls === cls && b.mode?.el?.[0] === el)?.id ?? RIVALS.find((b) => b.cls === cls)!.id;

describe("the order of the spells", () => {
  it("puts first what strikes hardest with the gear worn", () => {
    const air = bar("r-1diff-cra-air", "solo").filter((s) => duelFamiliesOf(s)[0] === "hit");
    expect(air.slice(0, 3).every((s) => s.hits.some((h) => h.el === "a"))).toBe(true);
    const rank = (n: string) => air.findIndex((s) => s.name[0] === n);
    expect(rank("Marteau de Moon")).toBeLessThan(rank("Mantiscroc"));
  });
  it("brings heals and moves forward in a team, and damage on the Poutch", () => {
    const at = (fight: Fight, n: string) => bar(gearOf("eniripsa", "cha"), fight).findIndex((s) => s.name[0] === n);
    expect(at("team", "Mot de Reconstitution")).toBeLessThan(at("poutch", "Mot de Reconstitution"));
    expect(at("team", "Mot d'Envol")).toBeLessThan(at("poutch", "Mot d'Envol"));
  });
  it("loses no spell, and keeps first those a player chose", () => {
    for (const c of CATALOG.classes) {
      const b = RIVALS.find((x) => x.cls === c.s);
      if (!b) continue;
      const l = bar(b.id, "team");
      expect(new Set(l.map((s) => s.id)).size).toBe(takenBy(spellsOf(c.i), b, c.s, sheetOf(b, CATALOG)).filter((s) => !s.weapon).length);
      const last = l.at(-1)!;
      expect([...l].sort(inBar([last.id], new Map()))[0]).toBe(last);
    }
  });
  it("gives every spell at least one kind", () => {
    for (const c of CATALOG.classes) for (const s of spellsOf(c.i)) expect(duelFamiliesOf(s), s.name[0]).not.toEqual([]);
  });
});
