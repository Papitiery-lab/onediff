import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263845103-summary.json";
import { analyzeGame } from "./aoe4";
import { topPriorities } from "./priorities";
import { teamContext, teamRole } from "./team";

const game = summary as unknown as GameSummary;
const byName = (name: string) => game.players.find((p) => p.name === name)!;

describe("team context (3v3 of Papitiery, Algea and Drumz)", () => {
  it("gives each teammate a role from the first 10 to 15 minutes", () => {
    expect(teamRole(byName("Papitiery"))).toBe("pressure");
    expect(teamRole(byName("Drumz"))).toBe("eco");
    expect(teamRole(byName("Algea"))).toBe("defense");
  });
  it("is null in 1v1", () => {
    const duel = { ...game, players: [byName("Papitiery"), game.players.find((p) => Number(p.team) !== Number(byName("Papitiery").team))!] } as GameSummary;
    expect(teamContext(duel, duel.players[0])).toBeNull();
  });
  it("asks the teammate with the biggest army to cover the raided ally, and only them", () => {
    const pap = teamContext(game, byName("Papitiery"))!;
    expect(pap.cover?.ally.name).toBe("Drumz");
    expect(pap.cover!.lost).toBeGreaterThanOrEqual(10);
    expect(pap.cover!.myArmy).toBeGreaterThanOrEqual(10);
    expect(teamContext(game, byName("Algea"))!.cover).toBeNull();
    expect(teamContext(game, byName("Drumz"))!.cover).toBeNull();
  });
  it("matches the viewer by profile when the page passes a copy", () => {
    const me = { ...byName("Papitiery") };
    const ctx = teamContext(game, me)!;
    expect(ctx.members.filter((m) => m.me)).toHaveLength(1);
    expect(ctx.members).toHaveLength(3);
  });
});

describe("Top 3 in team games", () => {
  const run = (name: string, lang?: "en") => {
    const r = analyzeGame(game, Number(byName(name).profileId))!;
    return topPriorities({ summary: game, me: r.player, facts: r.facts, economy: null, ages: [], timings: [], income10: 700 });
  };
  it("turns the cover rule into a priority with the ally's name and the numbers", () => {
    const cover = run("Papitiery").top.find((p) => p.id === "cover");
    expect(cover?.title).toMatch(/Drumz/);
    expect(cover?.why).toMatch(/23 villageois/);
    expect(cover?.view).toBe("joueurs");
  });
  it("says when the other team targeted the viewer's villagers", () => {
    const raids = run("Algea").top.find((p) => p.id === "raids");
    expect(raids?.why).toMatch(/c'est toi que l'équipe adverse visait/);
  });
  it("credits the pressure role when it paid off", () => {
    expect(run("Papitiery").strengths.join(" ")).toMatch(/Rôle de pression tenu/);
  });
  it("always words the same game the same way", () => {
    expect(run("Drumz").top.map((p) => p.title)).toEqual(run("Drumz").top.map((p) => p.title));
  });
});
