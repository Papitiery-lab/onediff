import { describe, expect, it } from "vitest";
import { offsetSeconds, twitchReplayUrl, twitchStamp, videoAt, youtubeReplayUrl } from "./replay";

describe("replay links", () => {
  it("computes the offset of a game in a replay", () => {
    expect(offsetSeconds("2026-12-06T20:10:00Z", "2026-12-06T19:00:00Z")).toBe(4200);
    expect(offsetSeconds("2026-12-06T18:00:00Z", "2026-12-06T19:00:00Z")).toBe(0);
  });
  it("formats Twitch and YouTube stamps, starting 5 s early", () => {
    expect(twitchStamp(4200)).toBe("1h9m55s");
    expect(twitchStamp(125)).toBe("2m0s");
    expect(twitchReplayUrl("123", 4200)).toBe("https://www.twitch.tv/videos/123?t=1h9m55s");
    expect(youtubeReplayUrl("abcdefghijk", 4200)).toBe("https://youtu.be/abcdefghijk?t=4195");
  });
  it("finds the stream running when the game started", () => {
    const vids = [{ id: "a", published: "2026-12-06T10:00:00Z" }, { id: "b", published: "2026-12-06T19:00:00Z" }, { id: "c", published: "2026-12-07T01:00:00Z" }];
    expect(videoAt(vids, "2026-12-06T20:00:00Z")?.id).toBe("b");
    expect(videoAt(vids, "2026-12-06T09:00:00Z")).toBeNull();
  });
});
