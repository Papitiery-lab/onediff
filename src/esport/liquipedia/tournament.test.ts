import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseMatch, parseMatchDate, parseTournamentPage } from "./tournament";
import { parseTemplate, plain } from "./wikitext";

const wiki = readFileSync(join(__dirname, "__fixtures__/egc-masters-2026-winter.wiki"), "utf8");
const t = parseTournamentPage("EGC_Masters/2026/Winter", wiki);

describe("wikitext", () => {
  it("splits named and positional arguments, nested templates included", () => {
    const x = parseTemplate("{{Match|bestof=3|opponent1={{SoloOpponent|A}}|[[Link|label]]|map1={{Map|map=X|winner=1}}}}")!;
    expect(x.name).toBe("Match");
    expect(x.named.opponent1).toBe("{{SoloOpponent|A}}");
    expect(x.positional).toEqual(["[[Link|label]]"]);
    expect(parseTemplate(x.named.map1)!.named.winner).toBe("1");
  });
  it("keeps plain text only", () => {
    expect(plain("'''[[A|B]]''' <!-- c --> {{abbr/GMT}}")).toBe("B");
  });
});

describe("parseTournamentPage (EGC Masters Winter 2026)", () => {
  it("reads the infobox", () => {
    expect(t).toMatchObject({ name: "EGC Masters Winter - Season 2", tier: "S-Tier", start: "2026-11-14", end: "2026-12-06", prizeUsd: 20000, organizer: "EGCTV" });
    expect(t.maps).toContain("Dry Arabia");
    expect(t.tabs.map((x) => x.name)).toEqual(["Main Event", "Qualifier #1", "Qualifier #2"]);
    expect(t.links.every((l) => l.url.startsWith("https://"))).toBe(true);
  });
  it("expands prize slots by count", () => {
    expect(t.prizes[0]).toMatchObject({ from: 1, to: 1, usd: 4600 });
    expect(t.prizes.at(-1)).toMatchObject({ from: 25, to: 32, usd: 100 });
  });
  it("derives 32 participants from the matches", () => {
    expect(t.participants).toHaveLength(32);
    expect(t.participants).toContain("MarineLorD");
  });
  it("reads eight groups and the playoffs", () => {
    expect(t.stages.map((s) => s.title)).toEqual(["Group Stage", "Playoffs"]);
    expect(t.stages[0].groups.map((g) => g.title)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H"].map((l) => `Group ${l}`));
    const a = t.stages[0].groups[0].matches;
    expect(a.map((m) => m.label)).toEqual(["Opening Round", "Opening Round", "Elimination Round", "Winners Round", "Decider Round"]);
    expect(a[0]).toMatchObject({ opponents: ["MarineLorD", "FünfmalViereck"], score: [2, 0], winner: 1, bestOf: 3, date: "2026-11-22T14:00:00.000Z" });
    expect(a[0].games[0]).toMatchObject({ map: "Dry Arabia", civs: ["mal", "knt"], winner: 1 });
    expect(a[0].streams).toEqual([{ platform: "twitch", channel: "egctv" }]);
  });
  it("labels playoff rounds from the comments and keeps unplayed matches", () => {
    const po = t.stages[1].groups[0].matches;
    expect(po.find((m) => m.id === "R4M1")).toMatchObject({ label: "Upper Bracket Semifinals", score: [3, 1], winner: 1 });
    expect(po.find((m) => m.id === "R6M1")).toMatchObject({ label: "Upper Bracket Final", winner: 0, score: [null, null] });
    expect(po.find((m) => /Grand Final/.test(m.label ?? ""))).toMatchObject({ score: [null, null], winner: 0, games: [] });
  });
  it("reads the broadcasters", () => {
    expect(t.broadcasts[0]).toMatchObject({ kind: "main", lang: "English" });
    expect(t.broadcasts[0].people.map((p) => p.name)).toContain("Whamen");
  });
});

describe("team opponents", () => {
  const raw = (a: string, b: string) => `{{Match|opponent1=${a}|opponent2=${b}|date=December 19, 2026 - 18:00 {{abbr/UTC}}|bestof=3|winner=1|map1={{Map|winner=1}}}}`;
  it("keeps both players of a duo and sorts them", () => {
    const m = parseMatch("M1", raw("{{DuoOpponent|Nuggify|Rh1sky}}", "{{DuoOpponent|Mokomi|Jiglypuf62}}"), null, 1)!;
    expect(m.opponents).toEqual(["Nuggify + Rh1sky", "Jiglypuf62 + Mokomi"]);
    expect(m.players).toEqual([["Nuggify", "Rh1sky"], ["Mokomi", "Jiglypuf62"]]);
  });
  it("gives the same name whatever the order or the case", () => {
    const a = parseMatch("M1", raw("{{DuoOpponent|Mokomi|Jiglypuf62}}", "{{DuoOpponent|kiljardi|X}}"), null, 1)!;
    const b = parseMatch("M2", raw("{{DuoOpponent|jiglypuf62|Mokomi}}", "{{DuoOpponent|X|Kiljardi}}"), null, 1)!;
    expect(a.opponents[0]!.toLowerCase()).toBe(b.opponents[0]!.toLowerCase());
    expect(a.opponents[1]!.toLowerCase()).toBe(b.opponents[1]!.toLowerCase());
  });
  it("reads trios, quads and the generic template, and still reads a solo player", () => {
    expect(parseMatch("M", raw("{{TrioOpponent|Myriad|Xevrae|Bjorn}}", "{{QuadOpponent|D|C|B|A}}"), null, 1)!.opponents).toEqual(["Bjorn + Myriad + Xevrae", "A + B + C + D"]);
    expect(parseMatch("M", raw("{{Opponent|type=team|p1=Zed|p2=Amy}}", "{{SoloOpponent|Solo}}"), null, 1)!.opponents).toEqual(["Amy + Zed", "Solo"]);
  });
  it("leaves an empty side as to be decided", () => {
    expect(parseMatch("M", raw("{{DuoOpponent||}}", "{{TBD}}"), null, 1)!.opponents).toEqual([null, null]);
  });
});

describe("parseMatchDate", () => {
  it("converts the time zone to UTC", () => {
    expect(parseMatchDate("December 5, 2026 - 15:30 {{abbr/CET}}")).toBe("2026-12-05T14:30:00.000Z");
    expect(parseMatchDate("December 06, 2026")).toBe("2026-12-06");
    expect(parseMatchDate("")).toBeNull();
  });
});

describe("drafts and videos", () => {
  const all = t.stages.flatMap((s) => s.groups.flatMap((g) => g.matches));
  it("keeps the aoe2cm civ draft ids of each match", () => {
    const m = all.find((x) => x.opponents[0] === "MarineLorD" && x.opponents[1] === "FünfmalViereck")!;
    expect(m.civDrafts).toEqual(["kUKPf", "jTQqa"]);
    expect(m.streams[0]).toEqual({ platform: "twitch", channel: "egctv" });
  });
  it("takes a game's VOD when the match has none", () => {
    const x = parseTournamentPage("X", "{{Bracket|R1M1={{Match|opponent1={{SoloOpponent|A}}|opponent2={{SoloOpponent|B}}|map1={{Map|map=Lipany|winner=1|civs1=fre|civs2=eng|vod=https://youtu.be/abc}}}}}}");
    const m = x.stages[0].groups[0].matches[0];
    expect(m.vod).toBe("https://youtu.be/abc");
    expect(m.games[0].vod).toBe("https://youtu.be/abc");
  });
});
