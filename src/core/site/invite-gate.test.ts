import { describe, expect, it } from "vitest";
import { closedPage, isMembersPath, isOpenPath, isSiteClosed } from "./invite-gate";

describe("invite gate", () => {
  it("closes the whole site only with SITE_ACCESS=closed", () => {
    expect(isSiteClosed(undefined)).toBe(false);
    expect(isSiteClosed("public")).toBe(false);
    expect(isSiteClosed("invite")).toBe(false);
    expect(isSiteClosed(" Closed ")).toBe(true);
  });
  it("asks for a sign-in on LoL and TFT only", () => {
    for (const p of ["/lol", "/lol/champions", "/en/lol/joueurs/euw/a-b", "/tft", "/en/tft/meta", "/api/lol/tier-list", "/api/tft/x", "/dofus", "/dofus/constructeur?partage=x", "/en/dofus/encyclopedie", "/api/dofus/builds", "/api/dofus/combats"]) expect(isMembersPath(p)).toBe(true);
    for (const p of ["/", "/aoe4", "/en/aoe4", "/lolita", "/tftx", "/dofusx", "/dofuss/a", "/sc2/lol", "/api/suggestions", "/compte"]) expect(isMembersPath(p)).toBe(false);
  });
  it("keeps sign-in reachable", () => {
    expect(isOpenPath("/compte")).toBe(true);
    expect(isOpenPath("/en/compte")).toBe(true);
    expect(isOpenPath("/connexion/discord/retour")).toBe(true);
    expect(isOpenPath("/merci")).toBe(true);
    expect(isOpenPath("/en/merci")).toBe(true);
    expect(isOpenPath("/aoe4")).toBe(false);
    expect(isOpenPath("/compte-faux")).toBe(false);
  });
  it("answers in the visitor's language", () => {
    expect(closedPage("/en/aoe4")).toContain("closed beta");
    expect(closedPage("/aoe4")).toContain("bêta fermée");
  });
});

describe("members page", () => {
  it("invites to sign in, in the visitor's language", () => {
    expect(closedPage("/lol", true)).toContain("réservés aux comptes");
    expect(closedPage("/dofus/suivi", true)).toContain('href="/compte"');
    expect(closedPage("/en/dofus", true)).toContain("signed-in");
    expect(closedPage("/en/tft", true)).toContain("signed-in players");
    expect(closedPage("/lol", true)).toContain('href="/compte"');
  });
});

describe("closed page and app stores", () => {
  it("links the manifest and registers the service worker", () => {
    const html = closedPage("/");
    expect(html).toContain('rel="manifest"');
    expect(html).toContain("/sw.js");
  });
});

describe("heavy pages", () => {
  it("asks anonymous visitors to sign in on player, character and guild pages", async () => {
    const { isHeavyPath } = await import("./invite-gate");
    expect(isHeavyPath("/aoe4/joueurs/8916202")).toBe(true);
    expect(isHeavyPath("/en/wow/personnage/eu/tarren-mill/Lackia")).toBe(true);
    expect(isHeavyPath("/wow/guilde/eu/x/y")).toBe(true);
    expect(isHeavyPath("/aoe4")).toBe(false);
    expect(isHeavyPath("/aoe4/civilisations")).toBe(false);
    expect(isHeavyPath("/wow/pvp")).toBe(false);
    expect(isHeavyPath("/wow/forever/guides")).toBe(false);
    expect(isHeavyPath("/wow/forever/eu/x")).toBe(true);
    expect(isHeavyPath("/wow/forever/hotel-des-ventes")).toBe(true);
    expect(isHeavyPath("/en/wow/forever/hotel-des-ventes")).toBe(true);
  });
});

describe("WoW heavy pages", () => {
  it("do not talk about maintenance", () => {
    expect(closedPage("/wow/personnage/eu/x/y", true, true)).not.toContain("maintenance");
  });
});
