import { describe, expect, it } from "vitest";
import { youtubeId, youtubeStart } from "./external-links";

describe("YouTube links go to the 1DIFF player", () => {
  it("reads the video id of every kind of YouTube link", () => {
    expect(youtubeId(new URL("https://www.youtube.com/watch?v=EIsr7jlvvdE"))).toBe("EIsr7jlvvdE");
    expect(youtubeId(new URL("https://youtu.be/EIsr7jlvvdE?t=42"))).toBe("EIsr7jlvvdE");
    expect(youtubeId(new URL("https://m.youtube.com/shorts/EIsr7jlvvdE"))).toBe("EIsr7jlvvdE");
    expect(youtubeId(new URL("https://www.youtube.com/@Beastyqt"))).toBeNull();
    expect(youtubeId(new URL("https://www.twitch.tv/videos/123"))).toBeNull();
  });
  it("keeps the start time", () => {
    expect(youtubeStart(new URL("https://youtu.be/EIsr7jlvvdE?t=90"))).toBe(90);
    expect(youtubeStart(new URL("https://www.youtube.com/watch?v=EIsr7jlvvdE&t=1m30s"))).toBe(90);
    expect(youtubeStart(new URL("https://www.youtube.com/watch?v=EIsr7jlvvdE"))).toBeNull();
  });
});
