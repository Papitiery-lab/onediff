import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseSidebarTournaments } from "./sidebar";

const text = readFileSync(join(__dirname, "__fixtures__/sc2-sidebar-tournaments.wiki"), "utf8");

describe("Liquipedia sidebar tournaments", () => {
  const t = parseSidebarTournaments("starcraft2", text, new Date("2026-12-06T12:00:00Z"));

  it("reads the three sections", () => {
    expect(t.ongoing.map((x) => x.name)).toEqual(["SC4ALL II: StarCraft II"]);
    expect(t.upcoming).toHaveLength(4);
    expect(t.finished.length).toBeGreaterThan(5);
    expect(t.ongoing[0].url).toBe("https://liquipedia.net/starcraft2/SC4ALL:_StarCraft_II/2");
  });

  it("gives the dates their year", () => {
    const by = (n: string) => [...t.upcoming, ...t.finished, ...t.ongoing].find((x) => x.name === n)!;
    expect(by("SC4ALL II: StarCraft II")).toMatchObject({ start: "2026-12-05", end: "2026-12-06" });
    expect(by("WardiTV 2026")).toMatchObject({ start: "2026-12-15", end: "2027-01-31" });
    expect(by("HSC XXX")).toMatchObject({ start: "2027-04-08", end: "2027-04-11" });
    expect(by("HSC XXIX")).toMatchObject({ start: "2026-07-03", end: "2026-07-05" });
    // No end date: a one-day event.
    expect(by("Blizzard Classic Cup 2026")).toMatchObject({ start: "2026-09-13", end: "2026-09-13" });
  });

  it("sorts upcoming soonest first and finished latest first", () => {
    expect(t.upcoming[0].name).toBe("WardiTV 2026");
    expect(t.upcoming.at(-1)!.name).toBe("HSC XXX");
    expect(t.finished[0].name).toBe("Kung Fu Cup 2026 Grand Finals");
  });
});

describe("Liquipedia sidebar tournaments, TFT wiki", () => {
  it("reads an upcoming event and tolerates empty sections", () => {
    const tft = readFileSync(join(__dirname, "__fixtures__/tft-sidebar-tournaments.wiki"), "utf8");
    const t = parseSidebarTournaments("tft", tft, new Date("2026-12-07T12:00:00Z"));
    expect(t.ongoing).toEqual([]);
    expect(t.finished).toEqual([]);
    expect(t.upcoming[0]).toMatchObject({ name: "TFT Vegas Open 2026", start: "2026-12-11", end: "2026-12-13", url: "https://liquipedia.net/tft/TFT_Open_Series/TFT_Vegas_Open_2026" });
  });
});

describe("Liquipedia sidebar tournaments, World of Warcraft wiki", () => {
  it("reads finished events, one without an end date (page read 07/12 on /worldofwarcraft)", () => {
    const wow = [
      "*Upcoming",
      "",
      "*Ongoing",
      "",
      "*Completed",
      "** Arena_World_Championship/2026/MN/S1 | AWC 2026 - Season 1: Global Finals | icon=arena world championship | iconfile=File:A.png | icondarkfile=File:A.png | startdate=Sep 13",
      "** Mythic_Dungeon_International/Midnight/Season_1/Global_Finals | MDI MN - S1: Global Finals | icon=none | iconfile=File:M.png | icondarkfile=File:M.png | startdate=Sep 12 | enddate=Sep 13",
    ].join("\n");
    const t = parseSidebarTournaments("worldofwarcraft", wow, new Date("2026-12-07T12:00:00Z"));
    expect(t.upcoming).toEqual([]);
    expect(t.finished.map((x) => x.name)).toEqual(["AWC 2026 - Season 1: Global Finals", "MDI MN - S1: Global Finals"]);
    expect(t.finished[0].url).toBe("https://liquipedia.net/worldofwarcraft/Arena_World_Championship/2026/MN/S1");
  });
});
