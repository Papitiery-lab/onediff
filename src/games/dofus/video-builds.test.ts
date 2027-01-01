import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import { canExo, computeBuild, decodeBuild, encodeBuild, fitsSlot, type SlotId } from "./model";
import { examplesFor, firstBuild, GIVEN, videoGears } from "./components/fight-builds";
import { buildName } from "./gallery";
import { randomFoe } from "./poutch/setup";
import { MOST_PER_CLASS, SHOWN, toBuild, upToDate, VIDEO_BUILDS, VIDEO_GEARS } from "./video-builds";
import { hasStatIcon } from "./components/stat-icon";

const each = VIDEO_BUILDS.map((v) => [v.id, v] as const);

describe("Builds seen in videos", () => {
  it("shows three at most per class, the latest first", () => {
    const n = new Map<string, number>();
    for (const v of VIDEO_BUILDS) n.set(v.cls, (n.get(v.cls) ?? 0) + 1);
    expect(Math.max(...n.values())).toBeLessThanOrEqual(MOST_PER_CLASS);
    expect(VIDEO_BUILDS.map((v) => v.at)).toEqual(VIDEO_BUILDS.map((v) => v.at).sort().reverse());
    for (const c of n.keys()) expect(CATALOG.classBySlug.has(c)).toBe(true);
  });

  it.each(each)("%s fills its sixteen places with items that exist and fit", (_, v) => {
    const taken = [...Object.keys(v.slots), ...Object.keys(v.loose ?? {})] as SlotId[];
    expect(new Set(taken).size).toBe(taken.length);
    // A two-handed style leaves the shield out, a pet and a mount share one place.
    expect(taken.length).toBe(16);
    for (const [slot, id] of Object.entries(v.slots) as [SlotId, number][]) {
      const item = CATALOG.itemById.get(id);
      expect(item, `${slot} ${id}`).toBeDefined();
      expect(fitsSlot(item!, slot), `${slot} ${item!.n}`).toBe(true);
      expect(SHOWN).toContain(slot);
    }
    for (const [slot, id] of v.swap ?? []) expect(fitsSlot(CATALOG.itemById.get(id)!, slot)).toBe(true);
    for (const slot of v.guess ?? []) expect(v.slots[slot]).toBeDefined();
    for (const [slot, exo] of Object.entries(v.exo ?? {}) as [SlotId, "ap"][]) expect(canExo(CATALOG.itemById.get(v.slots[slot]!), exo), `${slot} ${exo}`).toBe(true);
  });

  it.each(each)("%s is worn in game and opens in La Forge as it is", (_, v) => {
    const b = toBuild(v, "Iop", "x", "fr", "2026-12-30T00:00:00.000Z");
    const back = decodeBuild(encodeBuild(b), "x")!;
    expect(back.slots).toEqual(b.slots);
    expect(back.exo).toEqual(b.exo);
    expect(back.draco).toEqual(b.draco);
    expect(computeBuild(b, CATALOG.itemById, CATALOG.setById, CATALOG.classBySlug.get(v.cls)).warnings).toEqual([]);
  });

  it("writes both languages and only known figures", () => {
    for (const v of VIDEO_BUILDS) {
      for (const [fr, en] of [v.t, v.d, ...v.tips]) for (const s of [fr, en]) { expect(s.length).toBeGreaterThan(3); expect(s).not.toMatch(/[{}[\]]/); }
      for (const k of Object.keys(v.said)) expect(hasStatIcon(k === "hp" ? "vit" : k), k).toBe(true);
      expect(v.yt).toMatch(/^[\w-]{11}$/);
    }
  });

  it("asks to check a build once the game has moved on", () => {
    const now = VIDEO_BUILDS.find((v) => v.cur)!;
    expect(upToDate(now, "3.8.4.9")).toBe(true);
    expect(upToDate(now, "3.9.0.1")).toBe(false);
    expect(upToDate(VIDEO_BUILDS.find((v) => !v.cur)!, "3.8.4.9")).toBe(false);
  });

  it("dresses the fights first, then our examples up to three in all", () => {
    for (const c of CATALOG.classes) {
      const seen = videoGears(c.s);
      expect(firstBuild(c.s, CATALOG)).toBe(seen[0]?.id ?? examplesFor(c.s, CATALOG)[0].id);
      expect(seen.length + examplesFor(c.s, CATALOG).length).toBe(3);
    }
    expect(new Set(GIVEN.map((b) => b.id)).size).toBe(GIVEN.length);
    expect(buildName(VIDEO_GEARS[0], "en")).toContain("Water, close range");
  });

  it("gives a random opponent a gear seen in a video when its class has one", () => {
    expect(randomFoe(GIVEN, ["iop"], 200, "", () => 0.99).buildId).toMatch(/^v-iop/);
    // No video for the Cra, nor at level 100: ours.
    expect(randomFoe(GIVEN, ["cra"], 200, "", () => 0).buildId).toMatch(/^o-/);
    expect(randomFoe(GIVEN, ["iop"], 100, "", () => 0).buildId).not.toMatch(/^v-/);
  });
});
