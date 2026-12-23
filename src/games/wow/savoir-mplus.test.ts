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
  it("keeps the Retail PvP tips translated and leaves out the PTR, doubtful and uncertain ones", async () => {
    const rows = [...(await loadSavoir("retail", null)), ...(await Promise.all(["Warrior", "Warlock", "Demon Hunter", "Evoker", "Rogue", "Shaman", "Monk"].map((c) => loadSavoir("retail", c)))).flat()].filter((r) => /PvP S2|Deephaul|Deepwind|Silvershard|Eye of the Storm|RMP|Arathi|3v3/i.test(r.t));
    expect(rows.length).toBeGreaterThan(60);
    for (const r of rows) {
      expect(r.te, r.t).toBeTruthy();
      expect(r.s?.length ?? 0).toBe(r.se?.length ?? 0);
    }
    const titles = rows.map((r) => r.t);
    expect(titles.some((t) => /PTR 12\.2/.test(t))).toBe(false);
    expect(titles).not.toContain("Chasseur de démons Dévoreur (PvP S2) : combo de Métamorphose");
    expect(titles).not.toContain("Silvershard Mines : départ des chariots secondaires");
    expect(titles.some((t) => /Blitz à chariots/.test(t))).toBe(false);
  });
});
