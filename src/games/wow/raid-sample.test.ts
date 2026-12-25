import { describe, expect, it } from "vitest";
import type { RankedPlayer } from "./builds";
import { distinctPlayers, raidSample } from "./raid-sample";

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
