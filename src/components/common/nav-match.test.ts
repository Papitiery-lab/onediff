import { DOFUS_GALLERY } from "@/core/site/features";
import { describe, expect, it } from "vitest";
import { AOE4_NAV } from "@/games/aoe4/nav";
import { WOW_FOREVER_NAV, WOW_NAV } from "@/games/wow/nav";
import { OPEN } from "@/core/site/features";
import { DOFUS_NAV } from "@/games/dofus/nav";
import { completeNav } from "./game-nav";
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
    expect(activeLink(activeTab(AOE4_NAV, "/aoe4/encyclopedie/conseils", none), "/aoe4/encyclopedie/conseils")?.label).toBe("paths");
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

describe("Menus lot (audit 23/12)", () => {
  const links = (label: string) => AOE4_NAV.tabs.find((t) => t.label === label)?.links ?? [];
  it("keeps Learn at six entries at most and Me at five", () => {
    expect(links("learn").length).toBeLessThanOrEqual(6);
    // Six since "Mes tournois" (asked by Martin, 23/12).
    expect(links("myProfile").length).toBeLessThanOrEqual(6);
    expect(links("myProfile").at(-1)?.label).toBe("myTournaments");
  });
  it("keeps every moved or merged address under a tab and a line", () => {
    const line = (path: string, tabLabel: string) => activeLink(activeTab(AOE4_NAV, path, none)?.label === tabLabel ? activeTab(AOE4_NAV, path, none) : undefined, path)?.label;
    expect(tab("/aoe4/regarder")).toBe("learn");
    expect(line("/aoe4/regarder", "learn")).toBe("videos");
    expect(tab("/aoe4/outils/arbre")).toBe("learn");
    expect(line("/aoe4/outils/arbre", "learn")).toBe("encyclopedia");
    expect(tab("/aoe4/outils/meilleures-parties")).toBe("competition");
    expect(tab("/aoe4/moi/badges")).toBe("myProfile");
    expect(tab("/aoe4/historique")).toBe("myProfile");
    const mine = new Set(["1"]);
    expect(activeLink(activeTab(AOE4_NAV, "/aoe4/joueurs/1/badges", mine), "/aoe4/joueurs/1/badges")?.label).toBe("overview");
  });
  it("lists the same tools in the menu and on the Tools page", () => {
    expect(links("tools").map((l) => l.label)).toContain("tournament");
  });
  it("puts the Forever auction house under Tools", () => {
    expect(activeTab(WOW_FOREVER_NAV, "/wow/forever/hotel-des-ventes", none)?.label).toBe("tools");
    expect(WOW_FOREVER_NAV.tabs.find((t) => t.label === "tools")?.href).toBe("/wow/forever/hotel-des-ventes");
    expect(activeTab(WOW_FOREVER_NAV, "/wow/forever/outils", none)?.label).toBe("tools");
    expect(WOW_FOREVER_NAV.tabs.find((t) => t.label === "learn")?.links?.some((l) => l.href.includes("hotel-des-ventes"))).toBe(false);
  });
  it("links the predictions filtered on the game", () => {
    expect(links("competition").find((l) => l.label === "predictions")?.href).toBe("/pronostics?jeu=aoe4");
    expect(activeTab(AOE4_NAV, "/pronostics", none)?.label).toBe("competition");
  });
});

describe("WoW Forever navigation (lot 60)", () => {
  const f = (path: string) => activeTab(WOW_FOREVER_NAV, path, none)?.label;
  it("puts the armory in the place of My profile, and the auction house under Tools", () => {
    expect(WOW_FOREVER_NAV.tabs.some((x) => x.label === "myProfile")).toBe(false);
    for (const p of ["/wow/forever/personnage", "/wow/forever/guilde", "/wow/forever/guilde/eu/x", "/wow/forever/eu/realm/name"]) expect(f(p)).toBe("wowArmory");
    expect(f("/wow/forever/hotel-des-ventes")).toBe("tools");
  });
  it("keeps the raid builds page in Meta PvE, next to Top by spec", () => {
    expect(WOW_NAV.tabs.find((t) => t.label === "meta")?.links?.map((l) => l.label)).toContain("wowRaidBuilds");
    expect(activeTab(WOW_NAV, "/wow/guides/builds", none)?.label).toBe("meta");
  });
  it("orders PvE then PvP in Learn and Meta", () => {
    const labels = (tab: string) => WOW_FOREVER_NAV.tabs.find((t) => t.label === tab)?.links?.map((l) => l.label);
    expect(labels("learn")).toEqual(["wowGuidesBoth", "wowLeveling", "wowBoss", "wowDungeons", "wowGear", "wowEconomy", "wowAdvice", "wowPatchs", "wowSpecMatch"]);
    // Meta (numbers only) is gone while Warcraft Logs has no Forever parses; with parses it holds the tier list and the rankings.
    expect(OPEN.wowForeverRaidParses ? labels("meta") : undefined).toEqual(OPEN.wowForeverRaidParses ? ["wowRaidTier", "wowRaidRank"] : undefined);
    expect(WOW_NAV.tabs.find((t) => t.label === "learn")?.links?.map((l) => l.label)).toEqual(["wowGuidesPve", "wowLoot", "wowTalents", "wowAdvice", "wowGuidesPvp", "wowPvpAdvice", "wowVideos", "wowPatchs", "wowSpecMatch"]);
  });
});

describe("Dofus navigation (28/12)", () => {
  const nav = completeNav(DOFUS_NAV);
  it("puts the training tab where the other games have Tools, and keeps it whole", () => {
    expect(nav.tabs.map((t) => t.label)).toEqual(["home", "myProfile", "learn", "builds", "train", "competition"]);
    expect(nav.tabs.find((t) => t.label === "train")?.links?.map((l) => l.label)).toEqual(["dofusPoutch", "dofusClassMatch"]);
    for (const p of ["/dofus/poutch", "/dofus/quelle-classe"]) expect(activeTab(nav, p, none)?.label).toBe("train");
    expect(activeTab(nav, "/dofus/builds", none)?.label).toBe("builds");
    expect(activeTab(nav, "/dofus/builds-videos", none)?.label).toBe("builds");
    // Put away on 30/12 (Martin): it comes back with DOFUS_GALLERY.
    expect(nav.tabs.flatMap((t) => t.links ?? []).some((l) => l.href === "/dofus/galerie")).toBe(DOFUS_GALLERY);
  });
});
