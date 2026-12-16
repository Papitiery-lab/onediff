import { describe, expect, it } from "vitest";
import type { Tournament } from "@/esport/liquipedia/tournaments";
import { mergeTournaments, normalizeName, sameTournament, STARTGG_TIER, toTournament, type StartggNode } from "./client";

const row = (name: string, start: string, end = start, url = `https://liquipedia.net/ageofempires/${encodeURIComponent(name)}`): Tournament => ({
  name, url, tier: "C-Tier", dates: "", start, end, prize: null, location: null, participants: null, winner: null, runnerUp: null,
});

describe("start.gg tournaments", () => {
  it("reads a tournament: biggest AoE IV event, podium once finished, small cups left out", () => {
    const node: StartggNode = {
      name: "VES Arena #3 ",
      slug: "tournament/ves-arena-3",
      startAt: Date.parse("2026-12-10T18:00:00Z") / 1000,
      endAt: Date.parse("2026-12-11T22:00:00Z") / 1000,
      isOnline: true,
      city: null,
      countryCode: null,
      events: [
        { numEntrants: 4, standings: null },
        { numEntrants: 25, standings: { nodes: [{ placement: 1, entrant: { name: "Beastyqt" } }, { placement: 2, entrant: { name: "MarineLorD" } }] } },
      ],
    };
    expect(toTournament(node, "2026-12-16")).toMatchObject({
      name: "VES Arena #3",
      url: "https://www.start.gg/tournament/ves-arena-3",
      tier: STARTGG_TIER,
      start: "2026-12-10",
      end: "2026-12-11",
      location: "Online",
      participants: 25,
      winner: "Beastyqt",
      runnerUp: "MarineLorD",
    });
    // Not over yet: no winner shown.
    expect(toTournament(node, "2026-12-11")?.winner).toBeNull();
    expect(toTournament({ ...node, events: [{ numEntrants: 6, standings: null }] }, "2026-12-16")).toBeNull();
  });

  it("reads names alike whatever the punctuation, accents and numbering", () => {
    expect(normalizeName("VES Arena #2")).toEqual(["ves", "arena", "2"]);
    expect(normalizeName("Coupe Élite AoE IV - Season II")).toEqual(["coupe", "elite", "2"]);
  });

  it("finds the same tournament on both sides, but not the next edition", () => {
    const wiki = row("VES Arena #2", "2026-12-10", "2026-12-11");
    expect(sameTournament(wiki, row("VES Arena 2", "2026-12-11", "2026-12-11", "https://www.start.gg/tournament/ves-arena-2"))).toBe(true);
    expect(sameTournament(wiki, row("VES Arena #3", "2026-12-10", "2026-12-11"))).toBe(false);
    expect(sameTournament(wiki, row("VES Arena #2", "2027-01-10"))).toBe(false);
    expect(sameTournament(wiki, row("Red Bull Wololo", "2026-12-10"))).toBe(false);
  });

  it("adds only the start.gg cups the wiki does not have, keeping the wiki row", () => {
    const wiki = [row("VES Arena #2", "2026-12-10", "2026-12-11")];
    const sg = [row("VES Arena 2", "2026-12-10", "2026-12-11", "https://www.start.gg/tournament/ves-arena-2"), row("Friday Night Cup 7", "2026-12-18", "2026-12-18", "https://www.start.gg/tournament/fnc-7")];
    expect(mergeTournaments(wiki, sg).map((t) => t.url)).toEqual([wiki[0].url, "https://www.start.gg/tournament/fnc-7"]);
  });
});
