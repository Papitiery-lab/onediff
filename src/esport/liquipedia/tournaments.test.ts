import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseDates, parseTournaments, splitTournaments, type Tournament } from "./tournaments";

const html = readFileSync(new URL("./fixture-tournaments.html", import.meta.url), "utf8");

describe("parseDates", () => {
  it("reads the date formats of the listing", () => {
    expect(parseDates("Dec 10–20, 2026")).toEqual(["2026-12-10", "2026-12-20"]);
    expect(parseDates("Nov 16 – Dec 14, 2026")).toEqual(["2026-11-16", "2026-12-14"]);
    expect(parseDates("Sep 25, 2025 – Dec 31, 2026")).toEqual(["2025-09-25", "2026-12-31"]);
    expect(parseDates("Jan 06, 2027")).toEqual(["2027-01-06", "2027-01-06"]);
    expect(parseDates("TBA")).toEqual([null, null]);
  });
});

describe("parseTournaments", () => {
  const list = parseTournaments(html);
  it("reads each row", () => {
    expect(list).toHaveLength(3);
    expect(list[0]).toMatchObject({
      name: "Homestead Cup 2",
      url: "https://liquipedia.net/ageofempires/Homestead_Cup/2",
      tier: "A-Tier",
      start: "2027-06-22",
      end: "2027-06-27",
      prize: "$15,000",
      location: "Niš (Serbia)",
      participants: null,
      winner: null,
      runnerUp: null,
    });
  });
  it("keeps the winner of a finished event", () => {
    expect(list[2].winner).toBeTruthy();
    expect(list[2].runnerUp).toBeTruthy();
  });
});

describe("splitTournaments", () => {
  const t = (name: string, start: string, end: string, winner: string | null = null, tier = "B-Tier"): Tournament => ({
    name, url: name, tier, dates: "", start, end, prize: null, location: null, participants: null, winner, runnerUp: null,
  });
  it("sorts ongoing, upcoming and finished", () => {
    const s = splitTournaments(
      [t("old", "2026-01-01", "2026-01-02", "X"), t("now", "2026-12-01", "2026-12-09", null, "S-Tier"), t("later", "2027-01-01", "2027-01-05"), t("soon", "2026-12-10", "2026-12-11"), t("now", "2026-12-01", "2026-12-09")],
      "2026-12-05",
    );
    expect(s.ongoing.map((x) => x.name)).toEqual(["now"]);
    expect(s.upcoming.map((x) => x.name)).toEqual(["soon", "later"]);
    expect(s.finished.map((x) => x.name)).toEqual(["old"]);
  });
});
