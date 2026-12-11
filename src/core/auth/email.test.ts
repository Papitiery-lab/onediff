import { describe, expect, it } from "vitest";
import { renderMail } from "./email";

describe("renderMail", () => {
  it("has a text part, the button link and no raw link injection", () => {
    const m = renderMail("login", "https://onediff.app/connexion/email/retour?jeton=abc&x=1", "fr");
    expect(m.text).toContain("https://onediff.app/connexion/email/retour?jeton=abc&x=1");
    expect(m.html).toContain("jeton=abc&amp;x=1");
    expect(m.html).toContain("1DIFF");
    expect(m.subject).toBe("Ton lien de connexion à 1DIFF");
  });
  it("speaks English", () => {
    expect(renderMail("signup", "https://onediff.app/x?jeton=a", "en").subject).toBe("Confirm your 1DIFF account");
  });
});
