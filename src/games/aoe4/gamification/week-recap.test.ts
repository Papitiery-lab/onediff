import { describe, expect, it } from "vitest";
import { recapText, weekRecap } from "./week-recap";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { FactsById } from "@/games/aoe4/coach/coach";

const game = (id: number, result: "win" | "loss", diff: number, civ = "jeanne_darc") =>
  ({ account: 1, game: { game_id: id, map: "Dry Arabia" }, me: { result, rating_diff: diff, civilization: civ } }) as unknown as AccountGame;
const facts: FactsById = new Map([
  [1, { extra: { rating: 70, mvp: true } }],
  [2, { extra: { rating: 50, mvp: false } }],
  [3, { extra: { rating: 52 } }],
] as never);

describe("week recap", () => {
  it("sums the week and compares the rating with before", () => {
    const r = weekRecap([game(1, "win", 18), game(2, "loss", -15)], [game(3, "loss", -10)], facts, [{ done: true }, { done: false }]);
    expect(r).toMatchObject({ games: 2, wins: 1, losses: 1, rating: 60, before: 52, mvps: 1, ratingGain: 3, goalsDone: 1, goalsTotal: 2 });
    expect(r.best).toEqual({ rating: 70, civ: "jeanne_darc", map: "Dry Arabia" });
    const text = recapText(r, "fr", () => "Jeanne d'Arc", "https://onediff.app/aoe4/progression");
    expect(text).toContain("2 parties · 1 V / 1 D");
    expect(text).toContain("Note 1DIFF moyenne 60 (+8 vs avant)");
    expect(text).toContain("Meilleure partie : 70 en Jeanne d'Arc sur Dry Arabia");
  });
});
