import { describe, expect, it } from "vitest";
import { startedSeasons } from "./season";

// The shape and order Raider.io answered on 25/12/2026: the coming season comes first and is already flagged as a main season.
const raw = [
  { slug: "season-mn-3", is_main_season: true, starts: { eu: "2027-02-24T04:00:00Z" } },
  { slug: "season-mn-2", is_main_season: true, starts: { eu: "2026-08-19T04:00:00Z" } },
  { slug: "season-mn-1", is_main_season: true, starts: { eu: "2026-03-25T04:00:00Z" } },
  { slug: "season-mn-1-break-the-meta", is_main_season: false, starts: { eu: "2026-07-14T15:00:00Z" } },
];
const at = (d: string) => startedSeasons(raw, Date.parse(d)).map((s) => s.slug);

describe("startedSeasons", () => {
  it("leaves out a season that is announced but not started", () => {
    expect(at("2026-12-25T16:00:00Z")[0]).toBe("season-mn-2");
    expect(at("2026-12-25T16:00:00Z")).not.toContain("season-mn-3");
  });
  it("moves on by itself the day the next season starts", () => {
    expect(at("2027-02-24T03:59:00Z")[0]).toBe("season-mn-2");
    expect(at("2027-02-24T04:00:00Z")[0]).toBe("season-mn-3");
  });
  it("puts main seasons before side events, even more recent ones, and whatever the order received", () => {
    expect(at("2026-07-15T00:00:00Z")).toEqual(["season-mn-1", "season-mn-1-break-the-meta"]);
    expect(startedSeasons([...raw].reverse(), Date.parse("2026-12-25T16:00:00Z"))[0].slug).toBe("season-mn-2");
  });
  it("is empty before the first season (the previous expansion is then used) and keeps a season without dates", () => {
    expect(at("2026-01-01T00:00:00Z")).toEqual([]);
    expect(startedSeasons([{ slug: "x", is_main_season: true }], 0)).toHaveLength(1);
  });
});
