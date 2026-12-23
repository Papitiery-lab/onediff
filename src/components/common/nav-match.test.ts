import { describe, expect, it } from "vitest";
import { AOE4_NAV } from "@/games/aoe4/nav";
import { WOW_NAV } from "@/games/wow/nav";
import { activeLink, activeTab } from "./nav-match";

const none = new Set<string>();
const tab = (path: string, mine = none) => activeTab(AOE4_NAV, path, mine)?.label;

describe("AoE IV navigation by intention", () => {
  it("opens the tab of each page", () => {
    expect(tab("/aoe4")).toBe("home");
    expect(tab("/aoe4/moi/parties")).toBe("myProfile");
    expect(tab("/aoe4/progression")).toBe("myProfile");
    expect(tab("/aoe4/outils/matchups")).toBe("meta");
    expect(tab("/aoe4/outils/compositions")).toBe("meta");
    expect(tab("/aoe4/encyclopedie/unites/knight")).toBe("learn");
    expect(tab("/aoe4/outils/arbre")).toBe("learn");
    expect(tab("/aoe4/builds/editeur")).toBe("builds");
    expect(tab("/aoe4/builds/u-abc")).toBe("builds");
    expect(tab("/aoe4/outils/simulateur")).toBe("tools");
    expect(tab("/aoe4/outils")).toBe("tools");
    expect(tab("/aoe4/classements")).toBe("competition");
    expect(tab("/aoe4/esport/tournois/x")).toBe("competition");
  });

  it("lights Me only on the player's own profiles", () => {
    expect(tab("/aoe4/joueurs/123")).toBeUndefined();
    expect(tab("/aoe4/joueurs/123/statistiques", new Set(["123"]))).toBe("myProfile");
    expect(tab("/aoe4/joueurs/456", new Set(["123"]))).toBeUndefined();
  });

  it("picks the page with the longest match", () => {
    const competition = activeTab(AOE4_NAV, "/aoe4/esport/joueurs/beastyqt", none);
    expect(activeLink(competition, "/aoe4/esport/joueurs/beastyqt")?.label).toBe("proPlayers");
    expect(activeLink(competition, "/aoe4/esport")?.label).toBe("tournaments");
  });

  it("lights the matching line on the player's own profile pages", () => {
    const mine = new Set(["8916202"]);
    const me = activeTab(AOE4_NAV, "/aoe4/joueurs/8916202", mine);
    expect(me?.label).toBe("myProfile");
    expect(activeLink(me, "/aoe4/joueurs/8916202")?.label).toBe("profileOverview");
    expect(activeLink(me, "/aoe4/joueurs/8916202/parties")?.label).toBe("myGames");
    expect(activeLink(me, "/aoe4/joueurs/8916202/statistiques")?.label).toBe("statistics");
    expect(activeLink(me, "/aoe4/joueurs/8916202/progression")?.label).toBe("overview");
    expect(activeLink(me, "/aoe4/progression")?.label).toBe("overview");
  });

  it("gives every page a description", () => {
    for (const t of AOE4_NAV.tabs) for (const l of t.links ?? []) expect(l.desc).toBeTruthy();
  });
});

describe("WoW navigation", () => {
  const wow = (path: string) => activeTab(WOW_NAV, path, none)?.label;
  it("lights Me on the own pages, not on someone else's sheet", () => {
    expect(wow("/wow/personnage")).toBe("myProfile");
    expect(wow("/wow/guilde")).toBe("myProfile");
    expect(wow("/wow/personnage/eu/hellfire/skivesnulle")).toBeUndefined();
  });
});
