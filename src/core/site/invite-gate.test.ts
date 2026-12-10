import { describe, expect, it } from "vitest";
import { closedPage, isInviteOnly, isOpenPath } from "./invite-gate";

describe("invite gate", () => {
  it("is off unless SITE_ACCESS=invite", () => {
    expect(isInviteOnly(undefined)).toBe(false);
    expect(isInviteOnly("public")).toBe(false);
    expect(isInviteOnly(" Invite ")).toBe(true);
  });
  it("keeps sign-in reachable", () => {
    expect(isOpenPath("/compte")).toBe(true);
    expect(isOpenPath("/en/compte")).toBe(true);
    expect(isOpenPath("/connexion/discord/retour")).toBe(true);
    expect(isOpenPath("/aoe4")).toBe(false);
    expect(isOpenPath("/compte-faux")).toBe(false);
  });
  it("answers in the visitor's language", () => {
    expect(closedPage("/en/aoe4")).toContain("invitation only");
    expect(closedPage("/aoe4")).toContain("accès sur invitation");
  });
});
