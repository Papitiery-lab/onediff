import { describe, expect, it, vi } from "vitest";
import { forgivingPlayerSearch } from "./forgiving-search";

const names = ["Papitiery", "Papito", "Drumz", "Algea"];
const search = vi.fn(async (q: string) => ({
  players: names.filter((n) => n.toLowerCase().includes(q.toLowerCase())).map((name, i) => ({ name, profile_id: i })),
}));

describe("forgiving player search", () => {
  it("keeps aoe4world's answer when the name is right", async () => {
    expect((await forgivingPlayerSearch("Drumz", search)).map((p) => p.name)).toEqual(["Drumz"]);
  });

  it("finds a name with a missing letter", async () => {
    expect((await forgivingPlayerSearch("Papitiry", search)).map((p) => p.name)).toEqual(["Papitiery"]);
  });

  it("finds a name with a wrong letter", async () => {
    expect((await forgivingPlayerSearch("Papitiery".replace("e", "a"), search)).map((p) => p.name)[0]).toBe("Papitiery");
  });

  it("finds nothing for a name far from every player", async () => {
    expect(await forgivingPlayerSearch("Zzzzzz", search)).toEqual([]);
  });
});
