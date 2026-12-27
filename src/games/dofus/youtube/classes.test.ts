import { describe, expect, it } from "vitest";
import { NOT_DOFUS, classesOf } from "./classes";

describe("classesOf", () => {
  it("reads the class from the title", () => {
    expect(classesOf({ title: "Dans la tête du TOP 1 SACRIEUR 1v1 🩸 avec Fufu | Dofus" })).toEqual(["sacrieur"]);
    expect(classesOf({ title: "TOP LADDER 1v1 SACRIEUR vs IOP" }).sort()).toEqual(["iop", "sacrieur"]);
    expect(classesOf({ title: "Dans la tête du TOP 1 CRÂ 1v1 🏹 avec Barry" })).toEqual(["cra"]);
    expect(classesOf({ title: "Xélor et Éliotrope en 3v3" }).sort()).toEqual(["eliotrope", "xelor"]);
  });
  it("leaves a video without a clear class without class", () => {
    expect(classesOf({ title: "Tier list PvP Dofus 3 !" })).toEqual([]);
    expect(classesOf({ title: "Le crabe géant du Koli" })).toEqual([]);
  });
  it("drops the other games", () => {
    expect(NOT_DOFUS.test("Sacrieur Wakfu PvP")).toBe(true);
    expect(NOT_DOFUS.test("Sacrieur Dofus Touch")).toBe(true);
    expect(NOT_DOFUS.test("Sacrieur Dofus Rétro")).toBe(true);
    expect(NOT_DOFUS.test("Sacrieur Dofus 3 PvP")).toBe(false);
  });
});
