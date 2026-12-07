import { describe, expect, it } from "vitest";
import { isPlatformId, parseRiotId, platform, PLATFORMS } from "./platforms";

describe("platforms", () => {
  it("has Steam and Battle.net (verified), Xbox and Riot ID (by hand) working today", () => {
    expect(PLATFORMS.filter((p) => p.status !== "soon").map((p) => [p.id, p.status, p.games])).toEqual([
      ["steam", "active", ["aoe4"]],
      ["xbox", "manual", ["aoe4"]],
      ["riot", "manual", ["lol", "tft"]],
      ["battlenet", "active", ["sc2", "wow"]],
    ]);
  });

  it("keeps Riot ID for LoL and TFT only", () => {
    expect(platform("riot")?.games).toEqual(["lol", "tft"]);
  });

  it("recognizes platform ids", () => {
    expect(isPlatformId("xbox")).toBe(true);
    expect(isPlatformId("psn")).toBe(false);
    expect(isPlatformId(null)).toBe(false);
  });

  it("reads a Riot ID", () => {
    expect(parseRiotId("  Papitiery#EUW ")).toEqual({ name: "Papitiery", tag: "EUW", id: "Papitiery#EUW" });
    expect(parseRiotId("Éclair du Nord#1234")?.id).toBe("Éclair du Nord#1234");
    expect(parseRiotId("Papitiery")).toBeNull();
    expect(parseRiotId("ab#EUW")).toBeNull();
    expect(parseRiotId("Papitiery#E")).toBeNull();
    expect(parseRiotId("a#b#EUW")).toBeNull();
  });
});
