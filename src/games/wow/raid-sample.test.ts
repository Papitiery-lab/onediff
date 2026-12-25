import { describe, expect, it } from "vitest";
import type { RankedPlayer } from "./builds";
import { defaultZone, distinctPlayers, raidSample, realZones } from "./raid-sample";

const p = (name: string, server = "Hyjal", region = "EU"): RankedPlayer => ({ name, server, region, amount: 1, talents: [], gear: [] });

describe("raidSample", () => {
  it("takes each boss in turn and each player once", () => {
    expect(raidSample([[p("A"), p("B")], [p("A"), p("C")], [p("D")]]).map((x) => x.name)).toEqual(["A", "D", "B", "C"]);
  });
  it("leaves out players without a public profile and turns realm names into slugs", () => {
    expect(raidSample([[p("X", "白银之手", "CN"), p("Y", "Twisting Nether", "US"), p("Z", "", "EU")]])).toEqual([{ name: "Y", realmSlug: "twisting-nether", region: "us" }]);
  });
  it("stops at the limit and stands an empty zone", () => {
    expect(raidSample([[p("A"), p("B"), p("C")]], 2)).toHaveLength(2);
    expect(raidSample([])).toEqual([]);
  });
  it("tells apart two players of the same name on two realms", () => {
    expect(distinctPlayers([p("A"), p("A", "Ysondre"), p("A")])).toHaveLength(2);
  });
});

describe("zones", () => {
  const z = (id: number, name: string, bosses: number) => ({ id, name, encounters: Array.from({ length: bosses }, (_, i) => i) });
  it("leaves out the whole-run and test zones, newest first", () => {
    const got = realZones([z(53, "The Venomous Abyss", 8), z(510, "The Venomous Abyss Complete Raid", 1), z(54, "The Unbinding of Kith'ix", 1), z(60, "The Worldcore (PTR)", 8), z(61, "Soon", 0)]);
    expect(got.map((x) => x.id)).toEqual([54, 53]);
    expect(defaultZone(got)?.id).toBe(53);
  });
  it("falls back to what there is", () => {
    expect(defaultZone([z(54, "One boss", 1)])?.id).toBe(54);
    expect(defaultZone([])).toBeUndefined();
  });
});
