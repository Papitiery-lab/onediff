import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHANNELS, isAoe4Video } from "./channels";
import { decodeXml, latest, mostViewed, parseFeed, youtubeId } from "./feed";

const xml = readFileSync(join(__dirname, "__fixtures__/feed.xml"), "utf8");

describe("parseFeed", () => {
  const videos = parseFeed(xml);

  it("reads every entry, not the channel header", () => {
    expect(videos.map((v) => v.id)).toEqual(["aaaaaaaaaaa", "bbbbbbbbbbb", "ccccccccccc"]);
  });

  it("decodes titles and reads views, date and channel", () => {
    expect(videos[0]).toMatchObject({
      title: "Council Hall Actually Good After Buffs? & more",
      channel: "BeastyqtSC2",
      channelId: "UCo4EukJcKyZL6oXoLfsWxfA",
      published: "2026-12-04T17:00:06+00:00",
      views: 28742,
      short: false,
    });
  });

  it("marks shorts", () => {
    expect(videos[2].short).toBe(true);
  });
});

describe("decodeXml", () => {
  it("handles named and numeric entities", () => {
    expect(decodeXml("a &amp; b &quot;c&quot; &#39;d&#39; &#x2013;")).toBe(`a & b "c" 'd' –`);
  });
});

describe("youtubeId", () => {
  it.each([
    "https://www.youtube.com/embed/Z6xq5k8xqJI",
    "https://www.youtube.com/watch?v=Z6xq5k8xqJI",
    "https://youtube.com/watch?feature=share&v=Z6xq5k8xqJI",
    "https://youtu.be/Z6xq5k8xqJI?t=30",
    "https://www.youtube.com/shorts/Z6xq5k8xqJI",
    " https://www.youtube-nocookie.com/embed/Z6xq5k8xqJI ",
  ])("reads %s", (url) => expect(youtubeId(url)).toBe("Z6xq5k8xqJI"));

  it("refuses anything else", () => {
    expect(youtubeId(undefined)).toBeNull();
    expect(youtubeId("")).toBeNull();
    expect(youtubeId("https://www.twitch.tv/beastyqt")).toBeNull();
  });
});

describe("isAoe4Video", () => {
  const beasty = CHANNELS.find((c) => c.name === "Beastyqt")!;
  const official = CHANNELS.find((c) => c.keep === "aoe4")!;

  it("drops videos about another game on mixed channels", () => {
    expect(isAoe4Video(beasty, "Council Hall Actually Good After Buffs?")).toBe(true);
    expect(isAoe4Video(beasty, "My First Ranked Ladder Games in DoW4...")).toBe(false);
    expect(isAoe4Video(beasty, "Beasty Plays Dawn of War IV for the First Time")).toBe(false);
    expect(isAoe4Video(beasty, "AoE4 vs AoE2: which is harder?")).toBe(true);
    expect(isAoe4Video(beasty, "Llegamos hoy al top10? Ladder con ad mech y luego tal vez teamgames!")).toBe(false);
    expect(isAoe4Video(beasty, "Jugando un poco con Marines/orkos/necrones y luego seguimos ranked")).toBe(false);
    expect(isAoe4Video(beasty, "¿Qué está ocurriendo con AGE OF EMPIRES 4? ¿Se muere el juego?")).toBe(true);
  });

  it("keeps only AoE IV on the series channel", () => {
    expect(isAoe4Video(official, "Age of Empires IV: Raiders of the North")).toBe(true);
    expect(isAoe4Video(official, "Age of Mythology: Retold trailer")).toBe(false);
  });
});

describe("latest and mostViewed", () => {
  it("keeps a cut list to recent videos, even with places left", () => {
    const day = (n: number) => new Date(Date.UTC(2026, 11, 23) - n * 86_400_000).toISOString();
    const v = (id: string, channel: string, age: number) => ({ id, title: id, channel, published: day(age) });
    const list = [v("a1", "A", 0), v("a2", "A", 3), v("a3", "A", 5), v("old1", "B", 330), v("old2", "B", 260), v("c1", "C", 44)];
    // B's videos of January and April no longer take the two places of their channel.
    expect(latest(list, 4).map((x) => x.id)).toEqual(["a1", "a2", "a3", "c1"]);
    expect(latest(list, 5).map((x) => x.id)).toEqual(["a1", "a2", "a3", "c1"]);
    // The full list (nothing cut) keeps everything, newest first.
    expect(latest(list, 100).map((x) => x.id)).toEqual(["a1", "a2", "a3", "c1", "old2", "old1"]);
  });

  const vids = [
    { id: "a", title: "", channel: "", published: "2026-12-01T00:00:00Z", views: 10 },
    { id: "b", title: "", channel: "", published: "2026-12-04T00:00:00Z", views: 5 },
    { id: "c", title: "", channel: "", published: "2026-09-01T00:00:00Z", views: 999 },
  ];
  const now = Date.parse("2026-12-05T00:00:00Z");

  it("sorts newest first", () => expect(latest(vids, 2).map((v) => v.id)).toEqual(["b", "a"]));
  it("lets no channel take the whole row", () => {
    const v = (id: string, channel: string, day?: number) => ({ id, title: "", channel, published: day ? `2026-12-${String(day).padStart(2, "0")}T00:00:00Z` : undefined });
    const list = [v("a1", "A", 20), v("a2", "A", 19), v("a3", "A", 18), v("a4", "A", 17), v("b1", "B", 10), v("c1", "C", 5)];
    expect(latest(list, 4).map((x) => x.id)).toEqual(["a1", "a2", "b1", "c1"]);
    // Everything asked: plain date order.
    expect(latest(list, 10).map((x) => x.id)).toEqual(["a1", "a2", "a3", "a4", "b1", "c1"]);
    // One channel only: it fills the row.
    expect(latest(list.slice(0, 4), 3).map((x) => x.id)).toEqual(["a1", "a2", "a3"]);
  });
  it("places an undated video by its rank in its channel, among the dated ones", () => {
    const u = (id: string, channel: string) => ({ id, title: "", channel });
    // c1 is three weeks old: the newest undated videos of A and B come before it, and no channel takes more than two places.
    const list = [u("a1", "A"), u("a2", "A"), u("a3", "A"), u("b1", "B"), u("b2", "B"), { ...u("c1", "C"), published: "2026-12-01T00:00:00Z" }, { ...u("d1", "D"), published: "2026-12-23T00:00:00Z" }];
    expect(latest(list, 5).map((x) => x.id)).toEqual(["d1", "a1", "b1", "a2", "b2"]);
    expect(latest(list, 7).at(-1)?.id).toBe("c1");
  });
  it("ranks views within the window only", () => expect(mostViewed(vids, 5, now).map((v) => v.id)).toEqual(["a", "b"]));
});
