import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { civSlug, draftStats, parseDraft } from "./draft";

const raw = JSON.parse(readFileSync(join(__dirname, "__fixtures__/draft-kUKPf.json"), "utf8"));

describe("aoe2cm drafts", () => {
  it("maps aoe2cm civ ids to aoe4world slugs", () => {
    expect(civSlug("aoe4.HolyRomanEmpire")).toBe("holy_roman_empire");
    expect(civSlug("aoe4.ZhuXiLegacy")).toBe("zhu_xis_legacy");
    expect(civSlug("aoe4.JeanneDArc")).toBe("jeanne_darc");
    expect(civSlug("aoe4.Rus")).toBe("rus");
    expect(civSlug("dry-arabia")).toBeNull();
  });
  it("reads bans and picks per side, maps left out", () => {
    const d = parseDraft("kUKPf", raw);
    expect(d.players).toEqual(["Marinelord", "FünfmalViereck"]);
    expect(d.bans[0]).toEqual(["zhu_xis_legacy", "chinese", "vikings"]);
    expect(d.bans[1]).toEqual(["zhu_xis_legacy", "vikings", "chinese"]);
    expect(d.picks[0]).toEqual(["malians", "rus", "holy_roman_empire", "ottomans", "tughlaq_dynasty"]);
    expect(d.picks[1]).toContain("knights_templar");
    expect(d.url).toBe("https://aoe2cm.net/draft/kUKPf");
  });
  it("counts a snipe (removing the opponent's pick) as a ban", () => {
    const d = parseDraft("jTQqa", {
      nameHost: "A",
      nameGuest: "B",
      events: [
        { player: "HOST", actionType: "pick", chosenOptionId: "aoe4.Byzantines" },
        { player: "GUEST", actionType: "pick", chosenOptionId: "aoe4.Rus" },
        { player: "GUEST", actionType: "snipe", chosenOptionId: "aoe4.Byzantines" },
        { player: "NONE", action: "REVEAL_ALL" },
      ],
    });
    expect(d.bans).toEqual([[], ["byzantines"]]);
    expect(d.picks).toEqual([["byzantines"], ["rus"]]);
  });
  it("counts a civ once per draft", () => {
    const s = draftStats([parseDraft("a", raw), parseDraft("b", raw)]);
    expect(s.get("zhu_xis_legacy")).toEqual({ banned: 2, picked: 0 });
    expect(s.get("malians")).toEqual({ banned: 0, picked: 2 });
  });
});
