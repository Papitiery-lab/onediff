import { describe, expect, it } from "vitest";
import { clock, gameDay, gameHour } from "./format";

describe("game date and length", () => {
  const iso = "2026-12-05T20:14:00Z"; // 21:14 in Paris
  it("writes the day and the Paris time", () => {
    expect(gameDay(iso, "fr")).toBe("sam. 5 déc.");
    expect(gameHour(iso, "fr")).toBe("21:14");
    expect(gameHour(iso, "en")).toBe("21:14");
  });
  it("writes the length as a clock", () => {
    expect(clock(1608)).toBe("26:48");
    expect(clock(65)).toBe("1:05");
    expect(clock(3787)).toBe("1:03:07");
  });
});
