import { describe, expect, it } from "vitest";
import { buildMeta, parseMoveset, parseUsage, pickFormat } from "./smogon";

const USAGE = `Total battles: 1063949
Avg. weight/team: 0.072
+ ---- + ------------------ + --------- + ------ + ------- + ------ + ------- +
| Rank | Pokemon            | Usage %   | Raw    | %       | Real   | %       |
+ ---- + ------------------ + --------- + ------ + ------- + ------ + ------- +
| 1    | Sneasler           | 41.40750% | 619111 | 30.457% | 308952 | 33.073% |
| 2    | Rillaboom          | 34.92213% | 603246 | 29.677% | 302122 | 32.342% |
`;
const MOVESET = `+----------------------------------------+
| Sneasler                               |
+----------------------------------------+
| Raw count: 693541                      |
| Avg. weight: 0.09574991313756571       |
| Viability Ceiling: 84                  |
+----------------------------------------+
| Abilities                              |
| Unburden 81.814%                       |
| Pressure 0.220%                        |
+----------------------------------------+
| Items                                  |
| White Herb 42.979%                     |
| Focus Sash 20.092%                     |
| Other 1.794%                           |
+----------------------------------------+
| Spreads                                |
| Adamant:2/32/0/0/0/32 26.096%          |
| Other 42.354%                          |
+----------------------------------------+
| Moves                                  |
| Close Combat 99.881%                   |
| Fake Out 48.772%                       |
+----------------------------------------+
| Teammates                              |
| Kingambit 46.724%                      |
| Salamence-Mega 25.925%                 |
+----------------------------------------+
+----------------------------------------+
| Rillaboom                              |
+----------------------------------------+
| Raw count: 671913                      |
+----------------------------------------+
| Items                                  |
| Assault Vest 50.000%                   |
+----------------------------------------+
`;

describe("Smogon statistics", () => {
  it("reads the usage ranking", () => {
    const u = parseUsage(USAGE);
    expect(u.battles).toBe(1063949);
    expect(u.rows).toEqual([
      { rank: 1, name: "Sneasler", usage: 41.4075 },
      { rank: 2, name: "Rillaboom", usage: 34.92213 },
    ]);
  });
  it("reads one block per Pokémon and skips 'Other'", () => {
    const m = parseMoveset(MOVESET);
    expect([...m.keys()]).toEqual(["Sneasler", "Rillaboom"]);
    const s = m.get("Sneasler")!;
    expect(s.items).toEqual([["White Herb", 42.979], ["Focus Sash", 20.092]]);
    expect(s.spreads[0]).toEqual(["Adamant:2/32/0/0/0/32", 26.096]);
    expect(s.teammates[1]).toEqual(["Salamence-Mega", 25.925]);
    expect(m.get("Rillaboom")!.items).toEqual([["Assault Vest", 50]]);
  });
  it("joins both files", () => {
    const meta = buildMeta("2026-11", "gen9championsvgc2026regmc", 1630, USAGE, MOVESET);
    expect(meta.mons[0]).toMatchObject({ name: "Sneasler", rank: 1, usage: 41.4075 });
    expect(meta.mons[0].moves[0][0]).toBe("Close Combat");
  });
  it("picks the newest regulation, not the Bo3 duplicate", () => {
    const html = `<a href="gen9championsvgc2026regmc-1630.txt">x</a><a href="gen9championsvgc2026regmd-1630.txt">x</a><a href="gen9championsvgc2026regmd-1500.txt">x</a><a href="gen9championsvgc2026regmcbo3-1630.txt">x</a>`;
    expect(pickFormat(html)).toBe("gen9championsvgc2026regmd");
  });
});
