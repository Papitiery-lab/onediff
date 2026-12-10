import { describe, expect, it } from "vitest";
import { summarizePlacements, tftTips } from "./analysis";
import type { TftParticipant } from "./riot/client";

const p = (o: Partial<TftParticipant>): TftParticipant => ({ puuid: "a", placement: 4, level: 8, gold_left: 0, last_round: 30, players_eliminated: 0, total_damage_to_players: 10, time_eliminated: 1, traits: [], units: [], ...o });

describe("tft analysis", () => {
  it("congratulates a win and warns about unspent gold", () => {
    expect(tftTips(p({ placement: 1 }), [p({ placement: 1 })], "fr")[0].tone).toBe("good");
    expect(tftTips(p({ placement: 6, gold_left: 40 }), [p({})], "en").some((t) => t.text.includes("40"))).toBe(true);
  });
  it("sums placements", () => {
    expect(summarizePlacements([1, 4, 8, 3])).toEqual({ games: 4, avg: 4, top4: 0.75, wins: 0.25 });
  });
});
