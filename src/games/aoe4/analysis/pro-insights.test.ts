import { describe, expect, it } from "vitest";
import { proInsightsFor } from "./pro-insights";

describe("pro insights for a game", () => {
  it("picks tips about the player's civilization first, at most three", () => {
    const tips = proInsightsFor({ civ: "chinese", opponents: ["japanese"], map: "Dry Arabia" }, "fr");
    expect(tips.length).toBeGreaterThan(0);
    expect(tips.length).toBeLessThanOrEqual(3);
    expect(tips[0].civs.includes("chinese") || tips[0].reverse).toBe(true);
    for (const t of tips) expect(t.link).toMatch(/^https:\/\/www\.youtube\.com\//);
  });

  it("gives tips about the opponent's civilization against the player's when that is all there is", () => {
    const tips = proInsightsFor({ civ: "french", opponents: ["zhu_xis_legacy"], map: "Nowhere" }, "fr");
    expect(tips.some((t) => t.civs.includes("french") || t.reverse)).toBe(true);
  });

  it("finds nothing for a civilization and map the casts never mention", () => {
    expect(proInsightsFor({ civ: "not_a_civ", opponents: ["nor_this"], map: "Nowhere" }, "fr")).toEqual([]);
  });

  it("puts tips on the player's weak point first when asked", () => {
    const g = { civ: "chinese", opponents: ["japanese"], map: "Dry Arabia" };
    const plain = proInsightsFor(g, "fr", 6);
    const aimed = proInsightsFor({ ...g, focus: ["villagers"] }, "fr", 6);
    const hits = (l: typeof plain) => l.slice(0, 3).filter((t) => t.topics.some((x) => ["economy", "production"].includes(x))).length;
    expect(hits(aimed)).toBeGreaterThanOrEqual(hits(plain));
    expect(hits(aimed)).toBeGreaterThan(0);
  });

  it("leaves out tips with no English text in English", () => {
    for (const t of proInsightsFor({ civ: "chinese", opponents: ["japanese"], map: "Dry Arabia" }, "en")) expect(t.en).toBeTruthy();
  });
});

describe("creator video tips", () => {
  it("brings tips about the opponent's civilization, with a link to the video", async () => {
    const { proInsightsFor } = await import("./pro-insights");
    const tips = proInsightsFor({ civ: "english", opponents: ["rus"], map: "" }, "fr", 6);
    expect(tips.some((x) => x.kind === "creator" && x.link.startsWith("https://www.youtube.com/watch?v="))).toBe(true);
  });

  it("offers a general tip when the analysis found a weak point it speaks to", async () => {
    const { proInsightsFor } = await import("./pro-insights");
    const tips = proInsightsFor({ civ: "english", opponents: ["rus"], map: "", focus: ["bank"] }, "fr", 6);
    expect(tips.length).toBeGreaterThan(0);
  });
});

describe("tip of the day", () => {
  it("is the same all day, at the player's level, and speaks of their civilization on half the days", async () => {
    const { dailyTip } = await import("./pro-insights");
    const a = dailyTip({ civs: ["scots"], rating: 1000, day: 20_000 });
    expect(a).not.toBeNull();
    expect(dailyTip({ civs: ["scots"], rating: 1000, day: 20_000 })?.id).toBe(a?.id);
    expect(a?.kind).toBe("creator");
    const mine = dailyTip({ civs: ["scots"], rating: 1000, day: 20_002 });
    expect(mine?.civs).toContain("scots");
  });
});
