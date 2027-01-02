import { describe, expect, it } from "vitest";
import { cleanFight, corrected, paceOf, sourcesOf, type Fight } from "../fights";
import { HEADS, MARKS } from "./data";
import { alreadyIn, draftOf, likelyMe, reportOf, sameFight, whenOf } from "./draft";
import { readReport, readSummary, type Picture, type Report } from "./read";

const player = (cls: string, side: "blue" | "red", me = false) => ({ cls, side, me });
const report = (players: Report["players"], lines: Report["lines"] = {}): Report => ({ secs: 503, turns: 5, players, lines });
const duo = report([player("iop", "red", true), player("eniripsa", "red"), player("ouginak", "blue"), player("iop", "blue")], { dealt: [3534, 2834, 6648, 6480], taken: [7324, 5913, 2220, 4039] });
const blank = (width: number, height: number): Picture => ({ width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) });
/** A drawn end screen: one tile per class, its head on the colour of its side. No picture of the game is kept here. */
function drawn(list: { cls: string; side: "blue" | "red" }[], size: number): Picture {
  const p = blank(size * 20, size * 6);
  const pitch = (size * 97) / 36;
  list.forEach(({ cls, side }, k) => {
    const back = side === "blue" ? [62, 102, 131] : [117, 80, 84];
    const head = HEADS.find((h) => h.cls === cls)!;
    const x0 = Math.round(size * 7 + k * pitch), y0 = size * 2;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const from = (Math.floor((y * 16) / size) * 16 + Math.floor((x * 16) / size)) * 4, to = ((y0 + y) * p.width + x0 + x) * 4, rim = Math.min(x, y, size - 1 - x, size - 1 - y) < 1, a = rim ? 0 : head.px[from + 3] / 255;
      for (let c = 0; c < 3; c++) p.data[to + c] = head.px[from + c] * a + back[c] * (1 - a);
    }
  });
  return p;
}

describe("data of the reading", () => {
  it("has two heads for each of the classes and the ten figures", () => {
    expect(HEADS).toHaveLength(40);
    expect(new Set(HEADS.map((h) => h.cls)).size).toBe(20);
    expect(HEADS.every((h) => h.px.length === 16 * 16 * 4)).toBe(true);
    expect(new Set(MARKS.map((m) => m.c))).toEqual(new Set("0123456789"));
  });
  it("says nothing about a picture that is not the end screen", () => {
    expect(readReport(blank(400, 300), HEADS, MARKS)).toBeNull();
  });
  it("recognises the heads and the sides on a drawn screen, and refuses one shrunk too much", () => {
    const list = (["iop", "eniripsa", "xelor", "cra"] as const).map((cls, i) => ({ cls, side: i < 2 ? ("red" as const) : ("blue" as const) }));
    const r = readReport(drawn(list, 36), HEADS, MARKS);
    expect(r && r !== "small" && r.players.map(({ cls, side }) => ({ cls, side }))).toEqual(list);
    expect(readReport(drawn(list, 20), HEADS, MARKS)).toBe("small");
  });
});

describe("draftOf", () => {
  it("puts the player first, then the teammates, then the opponents", () => {
    const d = draftOf(duo)!;
    expect(d).toMatchObject({ mode: "2v2", mine: "iop", ally: ["eniripsa"], opp: ["ouginak", "iop"], win: null, missing: 0 });
    expect(d.facts).toEqual({ secs: 503, turns: 5, dealt: [3534, 2834, 6648, 6480], taken: [7324, 5913, 2220, 4039] });
  });
  it("moves the numbers with the players, wherever the player's column is", () => {
    const d = draftOf(report([player("cra", "blue"), player("sram", "red"), player("feca", "blue", true), player("xelor", "red")], { dealt: [1, 2, 3, 4] }))!;
    expect([d.mine, d.ally, d.opp]).toEqual(["feca", ["cra"], ["sram", "xelor"]]);
    expect(d.facts.dealt).toEqual([3, 1, 2, 4]);
    // The colours of the statistics are those of the teams, not of the winners.
    expect(d.win).toBeNull();
  });
  it("leaves an empty place for a player the game does not show", () => {
    const d = draftOf(report([player("iop", "blue", true), player("cra", "blue"), player("sram", "blue"), player("feca", "red"), player("xelor", "red")], { dealt: [1, 2, 3, 4, 5] }))!;
    expect(d).toMatchObject({ mode: "3v3", opp: ["feca", "xelor", ""], missing: 1 });
    expect(d.facts.dealt).toEqual([1, 2, 3, 4, 5, null]);
  });
  it("refuses a fight the player watched", () => {
    expect(draftOf(report(duo.players.map((p) => ({ ...p, me: false }))))).toBeNull();
  });
});

const fight = (id: string, win: boolean, facts?: Fight["facts"]): Fight => ({ id, at: "2026-12-31T16:00:00Z", mode: "2v2", win, mine: "iop", opp: ["cra", "sram"], oppName: "", note: "", ...(facts ? { facts } : {}) });

describe("log of a capture", () => {
  const facts = draftOf(duo)!.facts;
  it("knows a fight that was already added, even from another capture of it", () => {
    expect(alreadyIn([fight("aaaaaa", false, facts)], facts)).toBe(true);
    expect(alreadyIn([fight("aaaaaa", false, { secs: 503, turns: 5 })], facts)).toBe(true);
    expect(alreadyIn([fight("aaaaaa", false, { ...facts, dealt: [1, 2, 3, 4] })], facts)).toBe(false);
    expect(alreadyIn([fight("aaaaaa", false)], facts)).toBe(false);
  });
  it("keeps the time of the file when it makes sense", () => {
    const now = Date.parse("2027-01-01T12:00:00Z");
    expect(whenOf(Date.parse("2026-12-31T16:20:00Z"), now)).toBe("2026-12-31T16:20:00.000Z");
    expect(whenOf(0, now)).toBe("2027-01-01T12:00:00.000Z");
    expect(whenOf(now + 1e9, now)).toBe("2027-01-01T12:00:00.000Z");
  });
  it("keeps clean numbers only, one per player", () => {
    const clean = (f: unknown) => cleanFight({ ...fight("aaaaaa", true), facts: f })?.facts;
    expect(clean(facts)).toEqual(facts);
    expect(clean({ secs: -1, turns: "x", dealt: [1, "2", NaN, 4, 5, 6] })).toEqual({ dealt: [1, null, null, 4] });
    expect(clean("x")).toBeUndefined();
    expect(cleanFight(fight("aaaaaa", true))).not.toHaveProperty("facts");
  });
  it("gives the pace, and the share of the team only when the whole team was read", () => {
    const p = paceOf([fight("aaaaaa", false, { secs: 500, turns: 5, dealt: [3000, 1000, 1, 1], taken: [7000, 1, 1, 1] }), fight("bbbbbb", true, { secs: 700, turns: 6, dealt: [2500, null, 1, 1] }), fight("cccccc", true)])!;
    expect(p).toEqual({ n: 2, secs: 600, turns: 5.5, perTurn: 500, share: 75, taken: 7000 });
    expect(paceOf([fight("cccccc", true)])).toBeNull();
  });
});

/** A drawn « Summary » tab: one bar per player with the head on it, winners then losers. */
function summary(winners: string[], losers: string[], u: number): Picture {
  const p = blank(Math.round(1200 * u), Math.round(900 * u));
  const put = (x: number, y: number, c: number[]) => { const j = (y * p.width + x) * 4; for (let k = 0; k < 3; k++) p.data[j + k] = c[k]; };
  const tops = [...winners.map((_, i) => 225 + i * 61), ...losers.map((_, i) => 225 + winners.length * 61 + 112 + i * 61)];
  [...winners, ...losers].forEach((cls, i) => {
    const px = HEADS.find((h) => h.cls === cls)!.px;
    const x0 = Math.round(46 * u), y0 = Math.round(tops[i] * u), w = Math.round(1057 * u), h = Math.round(54 * u), size = Math.round(40 * u), hx = Math.round(16 * u), hy = Math.round((h - size) / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = Math.floor(((x - hx) * 16) / size), gy = Math.floor(((y - hy) * 16) / size), on = gx >= 0 && gx < 16 && gy >= 0 && gy < 16, j = (gy * 16 + gx) * 4, a = on ? px[j + 3] / 255 : 0;
      put(x0 + x, y0 + y, [60, 54, 48].map((b, c) => (on ? px[j + c] * a : 0) + b * (1 - a)));
    }
  });
  return p;
}

describe("the Summary tab, when the statistics are empty", () => {
  it("reads who won and who lost, at several sizes, and refuses a picture shrunk too much", () => {
    for (const u of [1, 1.3]) expect(readSummary(summary(["sadida", "zobal"], ["eniripsa", "iop"], u), HEADS, MARKS)).toMatchObject({ winners: ["sadida", "zobal"], losers: ["eniripsa", "iop"] });
    expect(readSummary(summary(["sadida"], ["iop"], 1), HEADS, MARKS)).toMatchObject({ winners: ["sadida"], losers: ["iop"] });
    expect(readSummary(summary(["sadida", "zobal"], ["eniripsa", "iop"], 0.6), HEADS, MARKS)).toBe("small");
    expect(readSummary(blank(1200, 900), HEADS, MARKS)).toBeNull();
  });
  const r = reportOf({ secs: 1090, turns: 7, winners: ["sadida", "iop"], losers: ["eniripsa", "iop"] });
  it("guesses the player from their last class and teammate, and asks when it cannot tell", () => {
    expect(likelyMe(r, "sadida", [])).toBe(0);
    expect(likelyMe(r, "iop", ["eniripsa", ""])).toBe(3);
    expect(likelyMe(r, "iop", [])).toBe(-1);
    expect(likelyMe(r, "cra", [])).toBe(-1);
    expect(likelyMe(reportOf({ secs: 1, turns: 1, winners: [""], losers: ["iop"] }), "", [])).toBe(-1);
  });
  it("fills the form for the player that was tapped", () => {
    expect(draftOf(r, 3)).toMatchObject({ mode: "2v2", mine: "iop", ally: ["eniripsa"], opp: ["sadida", "iop"], win: false, facts: { secs: 1090, turns: 7 } });
    expect(draftOf(r, 1)).toMatchObject({ ally: ["sadida"], win: true });
    expect(draftOf(r, -1)).toBeNull();
  });
});

describe("where the damage comes from", () => {
  const split = { direct: 81, poison: 0, push: 4378, ground: 0, summon: 0 };
  const r: Report = { ...report([player("iop", "blue", true), player("feca", "red")], { dealt: [4459, 4339] }), splits: [split, null] };
  it("keeps the details of the player only", () => {
    expect(draftOf(r)!.facts.split).toEqual(split);
    expect(draftOf(r, 1)!.facts).not.toHaveProperty("split");
  });
  it("finds the fight to complete in the log", () => {
    const bare = { ...draftOf(r)!.facts, split: undefined };
    expect(sameFight([fight("bbbbbb", true), fight("aaaaaa", true, bare)], draftOf(r)!.facts)?.id).toBe("aaaaaa");
  });
  it("adds the fights up, and keeps whole details only", () => {
    const two = { direct: 541, poison: 0, push: 0, ground: 1000, summon: 0 };
    expect(sourcesOf([fight("aaaaaa", true, { split }), fight("bbbbbb", false, { split: two }), fight("cccccc", true)])).toEqual({ n: 2, share: { direct: 10, poison: 0, push: 73, ground: 17, summon: 0 } });
    expect(sourcesOf([fight("cccccc", true)])).toBeNull();
    const clean = (x: unknown) => cleanFight({ ...fight("aaaaaa", true), facts: { secs: 201, split: x } })?.facts;
    expect(clean(split)).toEqual({ secs: 201, split });
    expect(clean({ ...split, push: -1 })).toEqual({ secs: 201 });
    expect(clean({ push: 4 })).toEqual({ secs: 201 });
  });
});

describe("correcting a fight", () => {
  const now = Date.parse("2027-01-02T09:00:00Z");
  const old = fight("aaaaaa", true, { secs: 503, turns: 5, dealt: [1, 2, 3, 4] });
  it("changes what is given, says when, and keeps the rest", () => {
    const f = corrected(old, { win: false, note: "x", buildId: undefined }, now);
    expect(f).toEqual({ ...old, win: false, note: "x", edited: "2027-01-02T09:00:00.000Z" });
    expect(cleanFight(f)).toEqual(f);
  });
  it("lets the numbers of the players go when the mode changes, not the length", () => {
    expect(corrected(old, { mode: "1v1" }, now).facts).toEqual({ secs: 503, turns: 5 });
    expect(corrected(old, { mode: "1v1", facts: { dealt: [5, 6] } }, now).facts).toEqual({ dealt: [5, 6] });
  });
});
