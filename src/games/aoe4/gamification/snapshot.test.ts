import { describe, expect, it } from "vitest";
import { aoe4Snapshot, changeLabel } from "./snapshot";
import { masteries } from "./mastery";

describe("aoe4 snapshot", () => {
  it("keeps masteries reached and turns other badges on or off", () => {
    const s = aoe4Snapshot({
      masteries: masteries(new Map([["jin_dynasty", 52], ["rus", 3]])),
      styles: [
        { key: "cav", name: "", rule: "", earned: true, detail: "", progress: 1 },
        { key: "one_trick", name: "", rule: "", earned: true, detail: "", progress: 1 },
        { key: "cow", name: "", rule: "", earned: false, detail: "", progress: 0 },
      ],
      mainCiv: "jin_dynasty",
      rhythm: [{ key: "daddy", name: "", rule: "", earned: true, detail: "", progress: 1 }],
      moment: [{ key: "progress", name: "", rule: "", earned: true, detail: "", progress: 1 }],
      weekId: "2026-11-30",
      pillarLeague: null,
    });
    expect(Object.fromEntries(s)).toEqual({
      "mastery:jin_dynasty": "gold-1",
      "style:cav": "on",
      "style:one_trick": "jin_dynasty",
      "style:cow": null,
      "rhythm:daddy": "on",
      "week:progress": "2026-11-30",
    });
  });
  it("names changes", () => {
    expect(changeLabel({ badge: "mastery:jin_dynasty", step: "conqueror-2" })).toBe("Conquérant II en Dynastie Jin");
    expect(changeLabel({ badge: "style:one_trick", step: "jin_dynasty" })).toBe("One Trick Dynastie Jin");
    expect(changeLabel({ badge: "season:pillar", step: "gold" })).toBe("Pilier de l'Or");
    expect(changeLabel({ badge: "rhythm:daddy", step: "on" })).toBe("Daddy Player");
  });
});
