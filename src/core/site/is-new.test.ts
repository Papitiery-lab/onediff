import { describe, expect, it } from "vitest";
import { AOE4_NAV } from "@/games/aoe4/nav";
import { WOW_FOREVER_NAV, WOW_NAV } from "@/games/wow/nav";
import { isNew, taggable } from "./is-new";

const at = (d: string) => Date.parse(`${d}T12:00:00Z`);

describe("isNew", () => {
  it("is true for fewer than 14 days and false after", () => {
    expect(isNew("2026-12-23", at("2026-12-23"))).toBe(true);
    expect(isNew("2026-12-23", at("2027-01-05"))).toBe(true);
    expect(isNew("2026-12-23", at("2027-01-06"))).toBe(false);
  });
  it("is false without a date, in the future or with a bad date", () => {
    expect(isNew(undefined, at("2026-12-23"))).toBe(false);
    expect(isNew("2027-02-01", at("2026-12-23"))).toBe(false);
    expect(isNew("nope", at("2026-12-23"))).toBe(false);
  });
  it("keeps three tags at most, the most recent", () => {
    const set = taggable([{ since: "2026-12-01" }, { since: "2026-12-20" }, { since: "2026-12-22" }, { since: "2026-12-21" }, {}]);
    expect([...set].map((i) => i.since).sort()).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
  });
  it("housekeeping: no `since` older than 60 days in a menu", () => {
    const limit = Date.now() - 60 * 86_400_000;
    for (const nav of [AOE4_NAV, WOW_NAV, WOW_FOREVER_NAV])
      for (const t of nav.tabs) for (const x of [t, ...(t.links ?? [])]) if (x.since) expect(Date.parse(x.since)).toBeGreaterThan(limit);
  });
});
