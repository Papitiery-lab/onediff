import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import short from "./__fixtures__/game-263557723-summary.json";
import long from "./__fixtures__/game-263552145-summary.json";
import { economyReport, RESOURCES } from "./economy";
import { holyReport, missedReadings, townCenterIdle } from "./missed";
import { forcedStops, deniedBy } from "./pressure";
import { impactPoints } from "./mvp";

const a = short as unknown as GameSummary;
const b = long as unknown as GameSummary;
const id = (s: GameSummary, name: string) => Number(s.players.find((p) => p.name === name)!.profileId);

describe("resources one by one", () => {
  const r = economyReport(a, id(a, "Papitiery"))!;

  it("gives every player their resources and the income of both sides", () => {
    expect(r.players).toHaveLength(4);
    const me = r.players.find((p) => p.name === "Papitiery")!;
    expect(RESOURCES.reduce((n, k) => n + me.gathered[k], 0)).toBe(12420);
    expect(me.income10).toBe(1305);
    expect(r.income.length).toBeGreaterThan(30);
  });

  it("reads the income at 10:00, and no idle town center for a Jin player who never stopped", () => {
    expect(r.readings.some((x) => /^Revenu à 10:00 : 1\s305 par minute$/.test(x.title))).toBe(true);
    // Mounted villagers take 35 s: counted at 20 s, this game used to show minutes of idle town center.
    expect(r.idle!.idle).toBeLessThan(60);
    expect(r.readings.some((x) => x.title === "Centre-ville à l'arrêt")).toBe(false);
  });

  it("says nothing about sacred sites when nobody reached them", () => {
    expect(r.holy.mine.sites).toEqual([]);
    expect(r.holy.theirs.relics).toEqual([]);
  });
});

describe("sacred sites and relics, on a 48-minute 2v2", () => {
  const me = id(b, "Papitiery");
  const mine = b.players.find((p) => p.profileId === me)!;

  it("dates every capture and deposit of each side", () => {
    const h = holyReport(b, Number(mine.team));
    expect(h.mine.sites).toEqual([1225, 1300, 1327, 1885]);
    expect(h.mine.relics).toEqual([1060, 1174, 1189, 1434]);
    expect(h.theirs.sites).toEqual([2757]);
    expect(h.mine.gold).toBeGreaterThan(h.theirs.gold);
  });

  it("credits the side that took them first", () => {
    expect(missedReadings(b, me).map((x) => x.title)).toContain("Premier sur les lieux sacrés");
  });

  it("estimates the town center idle over the first 20 minutes", () => {
    const idle = townCenterIdle(mine, b.duration)!;
    expect(idle.window).toBe(1200);
    expect(idle.missedResources).toBeGreaterThan(0);
  });
});

describe("villager production cut by an attack", () => {
  const stops = forcedStops(b);

  it("links a stop to the losses around it, and never past 80 villagers", () => {
    expect(stops.length).toBeGreaterThan(0);
    for (const s of stops) {
      expect(s.villagersLost + s.buildingsLost).toBeGreaterThanOrEqual(2);
      expect(s.denied).toBeGreaterThanOrEqual(1);
      expect(s.attackers.reduce((n, x) => n + x.share, 0)).toBeCloseTo(1);
    }
  });

  it("gives the attackers MVP points for the villagers kept from coming out", () => {
    const denied = deniedBy(stops);
    const total = [...denied.values()].reduce((n, x) => n + x, 0);
    expect(total).toBeCloseTo(stops.reduce((n, s) => n + s.denied, 0));
    expect(impactPoints(b).some((x) => x.villagersDenied > 0)).toBe(true);
  });

  it("tells the viewer about the raids caused, and leaves out the villagers lost after 30:00", () => {
    const titles = missedReadings(b, id(b, "Papitiery")).map((x) => x.title);
    // Papitiery's production stops come after 30:00, when villagers are deleted on purpose.
    expect(titles).not.toContain("Production coupée par les raids");
    expect(titles).toContain("Ton agression a coupé sa production");
  });
});

import { buildSteps } from "./game";

describe("build steps for the face-to-face icons", () => {
  it("keeps the icon path and names unit upgrades by their tier", () => {
    const steps = b.players.flatMap((p) => buildSteps(p, 200));
    expect(steps.every((s) => s.type === "Age" || s.icon)).toBe(true);
    expect(steps.some((s) => / (vétéran|d'élite)$/.test(s.label))).toBe(true);
    expect(steps.some((s) => /_\d$/.test(s.label))).toBe(false);
  });
});
