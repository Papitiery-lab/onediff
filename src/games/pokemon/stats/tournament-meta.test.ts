import { describe, expect, it } from "vitest";
import type { Standing } from "../limitless/client";
import { SPECIES } from "../dex";
import { buildTournamentMeta } from "./tournament-meta";

const names = SPECIES.slice(0, 12).map((s) => s.name);
const member = (name: string, item = "Sitrus Berry") => ({ id: name, name, item, ability: "Intimidate", attacks: ["Protect", "Fake Out"], nature: "Adamant" });
const team = (player: string, wins: number, losses: number, mons: string[]): Standing => ({
  placing: 1,
  player,
  name: player,
  country: null,
  record: { wins, losses, ties: 0 },
  decklist: mons.map((n) => member(n)),
});
const tour = { id: "a".repeat(24), name: "Weekly", date: "2026-12-10T10:00:00Z" };

describe("buildTournamentMeta", () => {
  it("counts usage and win rate per Pokémon", () => {
    const a = names.slice(0, 6);
    const b = [names[0], ...names.slice(6, 11)];
    const meta = buildTournamentMeta([{ tour, standings: [team("p1", 6, 2, a), team("p2", 2, 3, b)] }])!;
    expect(meta.source).toBe("limitless");
    expect(meta.battles).toBe(2);
    const first = meta.mons[0];
    expect(first.name).toBe(names[0]);
    expect(first.usage).toBe(100);
    expect(first.win).toBe(61.5); // 8 wins over 13 games
    expect(first.rank).toBe(1);
    expect(first.items[0]).toEqual(["Sitrus Berry", 100]);
    expect(first.teammates.length).toBeGreaterThan(0);
    expect(meta.month).toBe("2026-12");
  });
  it("skips incomplete teams and gives no win rate on a tiny sample", () => {
    const six = names.slice(0, 6);
    const partial: Standing = { ...team("p3", 5, 1, six), decklist: six.slice(0, 5).map((n) => member(n)) };
    const meta = buildTournamentMeta([{ tour, standings: [partial, team("p1", 3, 1, six)] }])!;
    expect(meta.battles).toBe(1);
    expect(meta.mons[0].win).toBeUndefined();
  });
  it("is null without any team", () => {
    expect(buildTournamentMeta([])).toBeNull();
  });
});
