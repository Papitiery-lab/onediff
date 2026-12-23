import { describe, expect, it } from "vitest";
import PENDING from "@/games/wow/data/savoir/pending-retail.json";
import { PENDING_RELEASE, loadDungeonTips, loadSavoir, savoirCount } from "@/games/wow/savoir";

describe("Retail Mythic+ tips", () => {
  it("keeps what is not in the game yet (patch 12.2) out of the site until the release switch is turned on", async () => {
    expect(PENDING.length).toBeGreaterThan(50);
    expect(PENDING_RELEASE).toBe(false);
    for (const cls of [null, "Druid", "Warrior", "Shaman"]) expect((await loadSavoir("retail", cls)).filter((e) => e.ptr && /PTR 12\.2/.test(e.t))).toEqual([]);
    expect(savoirCount("retail", "Druid").n).toBe((await loadSavoir("retail", "Druid")).length);
  });
  it("sorts the dungeon tips by season 2 dungeon, translated", async () => {
    const by = await loadDungeonTips();
    expect([...by.keys()].sort()).toEqual(["altar-of-fangs", "den-of-nalorakk", "kings-rest", "murder-row", "ruby-life-pools", "temple-of-sethraliss", "the-blinding-vale", "voidscar-arena"]);
    for (const rows of by.values()) for (const r of rows) {
      expect(r.te, r.t).toBeTruthy();
      expect(r.s?.length ?? 0).toBe(r.se?.length ?? 0);
    }
  });
});
