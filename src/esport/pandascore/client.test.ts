import { describe, expect, it } from "vitest";
import { parsePandaMatch } from "./client";

const raw = {
  id: 123,
  scheduled_at: "2026-12-08T17:00:00Z",
  status: "finished",
  winner_id: 20,
  opponents: [{ opponent: { id: 10, name: "Vitality" } }, { opponent: { id: 20, name: "NAVI" } }],
  league: { name: "IEM" },
  serie: { full_name: "Katowice 2026" },
  tournament: { tier: "s" },
};

describe("PandaScore matches", () => {
  it("maps a finished match with its winner side", () => {
    expect(parsePandaMatch(raw)).toEqual({
      key: "123",
      date: "2026-12-08T17:00:00Z",
      opponents: ["Vitality", "NAVI"],
      winner: 2,
      games: [],
      logos: [null, null],
      label: "IEM · Katowice 2026",
      tier: "s",
    });
  });
  it("keeps an upcoming match without winner, and a side still to be decided", () => {
    const m = parsePandaMatch({ id: 5, scheduled_at: "2026-12-09T10:00:00Z", status: "not_started", opponents: [{ opponent: { id: 1, name: "G2" } }] });
    expect(m?.winner).toBe(0);
    expect(m?.opponents).toEqual(["G2", null]);
  });
  it("ignores a match without id", () => {
    expect(parsePandaMatch({ opponents: [] })).toBeNull();
  });
});
