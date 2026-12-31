import { describe, expect, it } from "vitest";
import { noteGameStart, startedRecently } from "./fresh-games";

const T0 = Date.parse("2026-12-31T09:00:00.000Z");

describe("games whose summary may still arrive", () => {
  it("is recent for three hours after the start it was seen with", () => {
    noteGameStart({ game_id: 1, started_at: "2026-12-31T09:00:00.000Z" });
    expect(startedRecently(1, T0 + 20 * 60_000)).toBe(true);
    expect(startedRecently(1, T0 + 3 * 3600_000 + 1)).toBe(false);
  });

  it("is not recent for a game never seen in a list, or with an unreadable date", () => {
    expect(startedRecently(2, T0)).toBe(false);
    noteGameStart({ game_id: 3, started_at: "?" });
    expect(startedRecently(3, T0)).toBe(false);
  });

  it("keeps working past its size limit", () => {
    for (let i = 10; i < 5020; i++) noteGameStart({ game_id: i, started_at: "2026-12-31T09:00:00.000Z" });
    expect(startedRecently(5019, T0 + 1000)).toBe(true);
  });
});
