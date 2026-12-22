import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_MAPS, gameMap, mapThumb } from "./all-maps";
import { mapImage } from "./map-images";
import { mapKind, mapName } from "./maps";

describe("all AoE IV maps", () => {
  it("lists the game's 70 maps once, each thumbnail on disk", () => {
    expect(ALL_MAPS).toHaveLength(70);
    expect(new Set(ALL_MAPS.map((m) => m.slug)).size).toBe(70);
    expect(new Set(ALL_MAPS.map((m) => m.id)).size).toBe(70);
    for (const m of ALL_MAPS.filter((x) => x.thumb)) expect(existsSync(join(process.cwd(), "public/aoe4/maps", `${m.slug}.webp`)), m.slug).toBe(true);
  });
  it("gives each map the same type (land, hybrid, water) as its map sheet", () => {
    for (const m of ALL_MAPS) expect(mapKind(m.en, m.id), m.slug).toBe(m.kind);
  });
  it("keeps Martin's types (22/12) and takes Méga aléatoire out of the choices", () => {
    const n = (k: string) => ALL_MAPS.filter((m) => !m.retired && m.kind === k).length;
    expect([n("land"), n("hybrid"), n("water")]).toEqual([38, 23, 8]);
    expect(gameMap("megarandom")?.retired).toBe(true);
  });
  it("finds a map by slug, name or id, and names it in French as the game does", () => {
    expect(gameMap(2129132)?.fr).toBe("À flanc de falaise");
    expect(gameMap("King of the Hill")?.slug).toBe("king-of-the-hill");
    expect(mapName("Hill and Dale", "fr")).toBe("Colline et vallée");
    expect(mapThumb("gorge")).toBe("/aoe4/maps/gorge.webp");
    // Hidden in the captures: the wiki icon stays.
    expect(mapImage("hill-and-dale")).toMatch(/^https:\/\/static\.wikia/);
    expect(mapImage("ascension")).toBe("/aoe4/maps/ascension.webp");
  });
});
