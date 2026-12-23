import { describe, expect, it } from "vitest";
import { FOREVER_VIDEO_LIST, pickForeverVideos } from "./forever-video-list";

describe("forever videos", () => {
  it("lists the 57 videos of the list once each", () => {
    expect(FOREVER_VIDEO_LIST.length).toBe(57);
    expect(new Set(FOREVER_VIDEO_LIST.map((v) => v.id)).size).toBe(57);
  });
  it("page language first, other languages only to fill, one channel never takes the row", () => {
    const fr = pickForeverVideos("leveling", "fr", { limit: 6 });
    expect(fr.slice(0, 3).every((v) => v.lang === "fr")).toBe(true);
    expect(fr.length).toBeGreaterThanOrEqual(4);
    const en = pickForeverVideos("economy", "en", { limit: 8 });
    for (const ch of new Set(en.map((v) => v.channel))) expect(en.filter((v) => v.channel === ch).length).toBeLessThanOrEqual(2);
    expect(pickForeverVideos("raid", "fr", { limit: 8 }).length).toBeGreaterThan(0);
  });
});
