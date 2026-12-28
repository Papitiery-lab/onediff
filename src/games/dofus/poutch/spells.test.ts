import { describe, expect, it } from "vitest";
import { isUsable, limitOf, spellsOf, type Cast } from "./spells";

const CLASSES = [...Array.from({ length: 18 }, (_, i) => i + 1), 20, 21];
const named = (cls: number, n: string) => spellsOf(cls).find((s) => s.name[0] === n)!;

describe("Poutch spells", () => {
  it("offers the 44 spells of each of the 20 classes (and the six lineage spells of the Bellaphone), plus the common spells", () => {
    for (const c of CLASSES) expect([c, spellsOf(c).filter((s) => !s.common).length]).toEqual([c, c === 21 ? 50 : 44]);
    expect(named(11, "Flamiche")).toMatchObject({ common: true });
  });
  it("reads the Sacrieur's Hémorragie and Assaut", () => {
    expect(named(11, "Hémorragie").hits[0]).toMatchObject({ kind: "steal", el: "a", min: 22, max: 26 });
    expect(named(11, "Hémorragie").perTarget).toBe(2);
    expect(named(11, "Assaut").moves).toMatchObject([{ kind: "swap", enemy: true, before: true }]);
  });
  it("gives the lineage spells to the Bellaphone alone, with their damage in the whole Bellaura", () => {
    const six = spellsOf(21).filter((s) => s.lineage);
    expect(six.map((s) => s.name[0]).sort()).toEqual(["Cité Engloutie", "Creuset Écarlate", "Pic des Tempêtes", "Piliers de la Terre", "Royaume des Ombres", "Tour d'Ivoire"]);
    expect(six.every((s) => s.ap === 4 && !s.common && s.summon === null)).toBe(true);
    expect(named(21, "Pic des Tempêtes")).toMatchObject({ flat: true, aura: true, hits: [{ el: "b", min: 41, max: 45, shape: 67, p1: 2 }] });
    expect(named(21, "Tour d'Ivoire").hits).toEqual([]);
    expect(spellsOf(11).some((s) => s.lineage)).toBe(false);
  });
  it("uses the best element for Flamiche, the worst for Flamèche", () => {
    expect([named(11, "Flamiche").hits[0].el, named(11, "Flamèche").hits[0].el]).toEqual(["b", "z"]);
  });
  it("never gives a hit or a bonus to a spell it cannot state, and has something to cast for every class", () => {
    for (const c of CLASSES) {
      const l = spellsOf(c);
      for (const s of l) if (!isUsable(s)) expect([s.name[0], s.hits.length + s.buffs.length + s.moves.length]).toEqual([s.name[0], 0]);
      expect(l.filter((s) => !s.common && s.hits.length).length).toBeGreaterThan(5);
    }
  });
});

describe("cast limits", () => {
  const cast = (id: number, turn: number, onTarget = true): Cast => ({ spell: id, turn, onTarget });
  it("stops at the limit per target before the limit per turn", () => {
    const h = named(11, "Hémorragie");
    const two = [cast(h.id, 1), cast(h.id, 1)];
    expect(limitOf(h, { ap: 12, turn: 1, casts: two, onTarget: true })).toBe("target");
    expect(limitOf(h, { ap: 12, turn: 1, casts: two, onTarget: false })).toBe(null);
    expect(limitOf(h, { ap: 12, turn: 1, casts: [...two, cast(h.id, 1, false)], onTarget: false })).toBe("turn");
    expect(limitOf(h, { ap: 12, turn: 2, casts: two, onTarget: true })).toBe(null);
    expect(limitOf(h, { ap: 2, turn: 1, casts: [], onTarget: true })).toBe("ap");
  });
  it("waits for the cooldown", () => {
    const p = named(11, "Punition");
    expect(limitOf(p, { ap: 12, turn: 3, casts: [cast(p.id, 1)], onTarget: true })).toBe("cooldown");
    expect(limitOf(p, { ap: 12, turn: 4, casts: [cast(p.id, 1)], onTarget: true })).toBe(null);
  });
});
