import { describe, expect, it } from "vitest";
import { rolesOf, topicsOf } from "./topics";

describe("video topics", () => {
  it("spots tier lists, guides, patches and pro play in English and French titles", () => {
    expect(topicsOf("Season 16 Tier List: the best junglers")).toContain("tierlist");
    expect(topicsOf("Tier list de la méta du patch 16.23")).toEqual(expect.arrayContaining(["tierlist", "patch"]));
    expect(topicsOf("How to climb from Silver: wave management guide")).toContain("guide");
    expect(topicsOf("T1 vs Gen.G | Worlds 2026 Finals Highlights")).toContain("esport");
    expect(topicsOf("Patch 16.23 notes: big nerfs")).toContain("patch");
    expect(topicsOf("Je joue avec mes potes")).toEqual([]);
  });

  it("spots the role a guide is about", () => {
    expect(rolesOf("Jungle guide: pathing for Elite Jungle")).toEqual(["jungle"]);
    expect(rolesOf("Le Top 10 des champions")).toEqual([]);
    expect(rolesOf("Mid lane vs Top lane matchups")).toEqual(["top", "mid"]);
    expect(rolesOf("Les meilleurs supports du patch")).toEqual(["support"]);
  });
});
