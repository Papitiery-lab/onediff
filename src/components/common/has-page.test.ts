import { describe, expect, it } from "vitest";
import { hasPage } from "./has-page";

describe("breadcrumbs: hasPage", () => {
  it("knows the pages that exist", () => {
    for (const p of ["/", "/aoe4", "/aoe4/classements", "/aoe4/joueurs/123", "/dow4/encyclopedie/batiment/armory", "/dow4/encyclopedie"]) expect(hasPage(p), p).toBe(true);
  });
  it("does not link levels that have no page of their own", () => {
    for (const p of ["/aoe4/joueurs", "/dow4/encyclopedie/batiment", "/dow4/encyclopedie/unite"]) expect(hasPage(p), p).toBe(false);
  });
});
