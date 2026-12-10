import { describe, expect, it } from "vitest";
import { fromReplica, fromStanding, isoDay, mergeRefs } from "./refs";

const six = ["Heatran", "Blastoise", "Incineroar", "Garchomp", "Sinistcha", "Kingambit"];
describe("refs", () => {
  it("reads days", () => {
    expect(isoDay("2026-12-06T10:00:00Z")).toBe("2026-12-06");
    expect(isoDay("6 Dec 2026")).toBe("2026-12-06");
    expect(isoDay("nope")).toBe("");
  });
  it("keeps only teams of six", () => {
    const base = { player: "A", handle: null, country: null, event: "E", eventUrl: null, result: "1st", date: "6 Dec 2026", code: "ABCDE12345", paste: null };
    expect(fromReplica({ ...base, mons: six })?.mons).toHaveLength(6);
    expect(fromReplica({ ...base, mons: six.slice(0, 5) })).toBeNull();
    expect(fromReplica({ ...base, mons: [...six.slice(0, 5), "Blastoise"] })).toBeNull();
  });
  it("reads a Limitless line and drops unknown attacks' teams", () => {
    const decklist = six.map((name) => ({ id: name, name, item: "Leftovers", ability: null, attacks: ["Protect", "Nope"], nature: "Calm" }));
    const t = fromStanding({ id: "a".repeat(24), name: "Cup", date: "2026-12-05T00:00:00Z" }, { placing: 1, player: "x", name: "X", country: null, record: { wins: 5, losses: 1, ties: 0 }, decklist });
    expect(t?.sets?.[0].moves).toEqual(["protect"]);
    expect(t?.date).toBe("2026-12-05");
    expect(fromStanding({ id: "b", name: "Cup", date: "2026-12-05" }, { placing: 1, player: "x", name: "X", country: null, record: { wins: 0, losses: 0, ties: 0 }, decklist: decklist.slice(0, 5) })).toBeNull();
  });
  it("sorts newest first and removes duplicates", () => {
    const mk = (id: string, date: string) => ({ id, player: "p", event: "e", eventUrl: null, result: "", date, mons: six.map((s) => s.toLowerCase()), sets: null, code: null, paste: null, source: "victoryroad" as const });
    expect(mergeRefs([mk("a", "2026-11-01"), mk("b", "2026-12-01"), mk("c", "2026-12-01")]).map((x) => x.id)).toEqual(["b"]);
  });
});
