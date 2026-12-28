import { describe, expect, it } from "vitest";
import { classMeta, inOrder, KTA, podium, status, topTrios, type KtaTournament } from "./kta";

const game = (a: string[], b: string[], w: 0 | 1 | 2) => ({ map: "A1", a, b, w, left: 1 });
const cup = (games: ReturnType<typeof game>[]): KtaTournament => ({ id: 1, slug: "x", name: "X", season: "", from: "2026-09-08", to: "2026-09-27", partner: false, dates: [], teams: [], stages: [{ id: 1, name: "", standings: [], matches: [{ round: "R1", a: 1, b: 2, sa: 0, sb: 0, games }] }] });

describe("classes in tournament", () => {
  const one = cup([game(["iop", "feca", "cra"], ["iop", "sram", "xelor"], 1), game(["iop", "feca", "cra"], ["sadida", "sram", "xelor"], 0), game([], ["sadida", "sram", "xelor"], 2)]);
  it("counts a class once per team that told its classes, and leaves draws out of the win rate", () => {
    const { teams, classes } = classMeta([one]);
    expect(teams).toBe(5);
    // Three teams with a Iop: a win, a loss and a draw.
    expect(classes.find((c) => c.slug === "iop")).toEqual({ slug: "iop", picks: 3, share: 60, wins: 1, decided: 2, rate: 50 });
  });
  it("gathers the same three classes whatever their order", () => {
    expect(topTrios([cup([game(["iop", "feca", "cra"], ["cra", "iop", "feca"], 1)])], 1)).toEqual([{ classes: ["cra", "feca", "iop"], picks: 2, wins: 1, decided: 2, rate: 50 }]);
  });
});

it("a tournament is coming, running or over according to its dates", () => {
  const t = cup([]);
  expect(["2026-09-07", "2026-09-08", "2026-09-27", "2026-09-28"].map((d) => status(t, d))).toEqual(["next", "live", "live", "over"]);
});

it("leaves out the calendar lines whose date falls outside the tournament", () => {
  const t = { ...cup([]), dates: [{ stage: "Ligue", name: "Jour 1", when: "10/09 20:00" }, { stage: "Ligue", name: "Jour 5", when: "04/01 20:00" }, { stage: "Inscriptions", name: "", when: "du 01/09 au 05/09" }] };
  expect(inOrder(t).map((d) => d.when)).toEqual(["10/09 20:00"]);
});

it("reads the podium on the final, and the qualified teams when a bracket has none", () => {
  const m = (round: string, a: number, b: number, sa: number, sb: number) => ({ round, a, b, sa, sb, games: [] });
  const teams = [1, 2, 3, 4].map((id) => ({ id, name: `T${id}`, players: [] }));
  const end = (matches: ReturnType<typeof m>[]) => podium({ ...cup([]), teams, stages: [{ id: 2, name: "", standings: [], matches }] }).map((x) => [x.rank, x.team?.id]);
  expect(end([m("F", 1, 2, 1, 3), m("SF", 1, 3, 2, 0), m("SF", 4, 2, 0, 2)])).toEqual([[1, 2], [2, 1], [3, 3], [3, 4]]);
  expect(end([m("QF", 1, 2, 3, 0), m("QF", 3, 4, 1, 3), m("RO16", 1, 3, 2, 0)])).toEqual([[0, 1], [0, 4]]);
});

it("the snapshot holds real tournaments, with known teams and no account name", () => {
  const known = KTA.tournaments.filter((t) => t.stages.length);
  expect(known.length).toBeGreaterThan(3);
  for (const t of known) {
    const ids = new Set(t.teams.map((x) => x.id));
    for (const s of t.stages) for (const m of s.matches) expect(ids.has(m.a) && ids.has(m.b), `${t.name} ${m.round}`).toBe(true);
    expect(podium(t).length, t.name).toBeGreaterThan(0);
  }
  expect(JSON.stringify(KTA)).not.toMatch(/#\d{4}/);
});
