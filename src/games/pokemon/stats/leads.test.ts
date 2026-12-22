import { describe, expect, it } from "vitest";
import { buildLeads, buildMons, searchIds } from "./leads";

const log = (winner: string, p1: [string, string], p2: [string, string]) =>
  [
    "|player|p1|Ann|1",
    "|player|p2|Bob|2",
    "|gametype|doubles",
    `|switch|p1a: A|${p1[0]}, L50|100/100`,
    `|switch|p1b: B|${p1[1]}, L50|100/100`,
    `|switch|p2a: C|${p2[0]}, L50|100/100`,
    `|switch|p2b: D|${p2[1]}, L50|100/100`,
    "|turn|1",
    `|win|${winner}`,
  ].join("\n");

describe("buildLeads", () => {
  it("counts the lead pair of each player and whether it won", () => {
    const r = buildLeads([
      log("Ann", ["Incineroar", "Rillaboom"], ["Sneasler", "Basculegion"]),
      log("Bob", ["Incineroar", "Rillaboom"], ["Basculegion", "Sneasler"]),
    ]);
    expect(r.games).toBe(2);
    const inci = r.leads.find((l) => l.mons.join() === "Incineroar,Rillaboom");
    expect(inci).toMatchObject({ count: 2, wins: 1 });
    // pair order does not matter: both Bob leads are the same pair
    const sn = r.leads.find((l) => l.mons.join() === "Basculegion,Sneasler");
    expect(sn).toMatchObject({ count: 2, wins: 1 });
  });

  it("gives the share of the 2×games leads and sorts by count", () => {
    const r = buildLeads([
      log("Ann", ["Incineroar", "Rillaboom"], ["Sneasler", "Basculegion"]),
      log("Ann", ["Incineroar", "Rillaboom"], ["Kingambit", "Sneasler"]),
    ]);
    expect(r.leads[0].mons).toEqual(["Incineroar", "Rillaboom"]);
    expect(r.leads[0].share).toBe(50);
  });

  it("ignores texts that are not a doubles battle", () => {
    expect(buildLeads(["nothing", "|player|p1|A|1"]).games).toBe(0);
  });
});

describe("searchIds", () => {
  it("keeps the replay ids of the search answer, newest first, without duplicates", () => {
    const rows = [
      { id: "gen9championsvgc2026regmd-1", uploadtime: 10 },
      { id: "gen9championsvgc2026regmd-2", uploadtime: 30 },
      { id: "gen9championsvgc2026regmd-2", uploadtime: 30 },
      { id: "bad id", uploadtime: 40 },
    ];
    expect(searchIds(rows, 5)).toEqual(["gen9championsvgc2026regmd-2", "gen9championsvgc2026regmd-1"]);
  });
});

describe("buildMons", () => {
  it("counts brought, lead and wins per Pokémon", () => {
    const m = buildMons([
      log("Ann", ["Incineroar", "Rillaboom"], ["Sneasler", "Basculegion"]),
      log("Bob", ["Incineroar", "Rillaboom"], ["Sneasler", "Basculegion"]),
    ]);
    const inci = m.find((x) => x.name === "Incineroar");
    expect(inci).toMatchObject({ brought: 2, lead: 2, wins: 1, broughtShare: 50, winRate: 50 });
  });
});
