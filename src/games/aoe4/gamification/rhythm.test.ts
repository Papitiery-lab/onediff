import { describe, expect, it } from "vitest";
import { rhythmBadges } from "./rhythm";

const now = new Date("2026-12-05T12:00:00Z"); // Saturday
const by = (list: ReturnType<typeof rhythmBadges>, key: string) => list.find((b) => b.key === key)!;

describe("rhythm badges", () => {
  it("spots a daddy player (weekday evenings in Paris)", () => {
    // Monday to Friday, 21:30 Paris = 20:30 UTC, two weeks running.
    const days = ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];
    const games = days.map((d) => new Date(`${d}T20:30:00Z`));
    const b = rhythmBadges(games, now);
    expect(by(b, "daddy").earned).toBe(true);
    expect(by(b, "night_owl").earned).toBe(false);
    expect(by(b, "casual").earned).toBe(true);
    expect(by(b, "no_life").earned).toBe(false);
  });
  it("spots a no life week", () => {
    const games = [...Array(60)].map((_, i) => new Date(now.getTime() - i * 2 * 3_600_000));
    const b = rhythmBadges(games, now);
    expect(by(b, "no_life").earned).toBe(true);
    expect(by(b, "casual").earned).toBe(false);
  });
  it("ignores future and old games", () => {
    const b = rhythmBadges([new Date("2026-01-01T10:00:00Z"), new Date("2027-01-01T10:00:00Z")], now);
    expect(b.every((x) => !x.earned)).toBe(true);
  });
});
