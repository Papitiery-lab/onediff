import { describe, expect, it } from "vitest";
import { newBuild, type Build } from "../model";
import { PASTED } from "../pasted";
import { backTo, changed } from "./keep";

const own = (id: string, more: Partial<Build> = {}): Build => ({ ...newBuild(id), name: id, cls: "iop", slots: { hat: 1 }, at: "old", ...more });
const with_ = (saved: Build[]) => ({ saved, id: "new", now: "now", name: "Build of the site" });

describe("a build changed during a fight", () => {
  it("updates a build the player saved", () => {
    const r = changed(own("a"), "iop", { spells: [3] }, with_([own("a")]));
    expect(r.how).toBe("saved");
    expect(r.build).toMatchObject({ id: "a", spells: [3], at: "now", slots: { hat: 1 } });
  });
  it("makes a copy of a build of the site, for the class being played", () => {
    const r = changed(own("site", { cls: "", source: "gallery" as never }), "feca", { spells: [3] }, with_([own("a")]));
    expect(r.how).toBe("copy");
    expect(r.build).toMatchObject({ id: "new", cls: "feca", name: "Build of the site", spells: [3] });
    expect(r.build.source).toBeUndefined();
  });
  it("never writes over a saved build worn by another class", () => {
    expect(changed(own("a"), "feca", { spells: [3] }, with_([own("a")]))).toMatchObject({ how: "copy", build: { id: "new", cls: "feca" } });
  });
  it("gives a saved build without a class the one being played", () => {
    expect(changed(own("a", { cls: "" }), "feca", { spells: [3] }, with_([own("a", { cls: "" })]))).toMatchObject({ how: "saved", build: { id: "a", cls: "feca" } });
  });
  it("changes a build being tried in place", () => {
    expect(changed(own(PASTED), "iop", { slots: { hat: 2 } }, with_([]))).toMatchObject({ how: "trial", build: { id: PASTED, slots: { hat: 2 } } });
  });
  it("tries without saving when nothing is worn, or when the list of builds is full", () => {
    expect(changed(null, "iop", { spells: [3] }, with_([]))).toMatchObject({ how: "trial", build: { id: PASTED, cls: "iop" } });
    const full = Array.from({ length: 60 }, (_, i) => own(`b${i}`));
    expect(changed(own("site"), "iop", { spells: [3] }, with_(full))).toMatchObject({ how: "trial", build: { id: PASTED } });
  });
  it("drops the spells of another class", () => {
    expect(changed(own("site", { spells: [9] }), "feca", { slots: { hat: 2 } }, with_([])).build.spells).toBeUndefined();
  });
});

describe("leaving the fight", () => {
  it("goes back to the build it was opened from, else to the home", () => {
    expect(backTo("?b=a%20b")).toBe("/dofus/la-forge?b=a%20b");
    expect(backTo("?b=essai")).toBe("/dofus/la-forge");
    expect(backTo("")).toBe("/dofus");
  });
});
