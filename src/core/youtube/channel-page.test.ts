import { describe, expect, it } from "vitest";
import { ageToDate, parseChannelPage, viewsToNumber } from "./channel-page";

const NOW = Date.UTC(2026, 11, 12, 12, 0, 0);
const lock = (id: string, title: string, parts: string[], type = "LOCKUP_CONTENT_TYPE_VIDEO") => ({
  lockupViewModel: { contentId: id, contentType: type, metadata: { lockupMetadataViewModel: { title: { content: title }, metadata: { contentMetadataViewModel: { metadataRows: [{ metadataParts: parts.map((content) => ({ text: { content } })) }] } } } } },
});
const page = (items: unknown[]) =>
  `<script>var ytInitialData = ${JSON.stringify({ metadata: { channelMetadataRenderer: { title: "Some Channel" } }, items })};</script>`;

describe("channel page", () => {
  it("reads videos, estimated dates and view counts", () => {
    const { channel, videos } = parseChannelPage(page([lock("aaaaaaaaaaa", "Un guide", ["8.8K views", "11 hours ago"]), lock("bbbbbbbbbbb", "Un autre", ["1,234 views", "3 weeks ago"])]), NOW);
    expect(channel).toBe("Some Channel");
    expect(videos.map((v) => [v.id, v.title, v.channel, v.views])).toEqual([
      ["aaaaaaaaaaa", "Un guide", "Some Channel", 8800],
      ["bbbbbbbbbbb", "Un autre", "Some Channel", 1234],
    ]);
    expect(videos[0].published).toBe("2026-12-12T01:00:00.000Z");
  });
  it("skips what is not a video and pages without a grid", () => {
    expect(parseChannelPage(page([lock("ccccccccccc", "Court", [], "LOCKUP_CONTENT_TYPE_PLAYLIST")]), NOW).videos).toEqual([]);
    expect(parseChannelPage("<html>consent</html>", NOW).videos).toEqual([]);
  });
  it("converts ages and counts", () => {
    expect(ageToDate("Streamed 2 days ago", NOW)).toBe("2026-12-10T12:00:00.000Z");
    expect(ageToDate("Premiere", NOW)).toBeUndefined();
    expect(viewsToNumber("2M views")).toBe(2_000_000);
    expect(viewsToNumber("No views")).toBe(0);
  });
  it("reads a page answered in French, Spanish or German", () => {
    expect(ageToDate("il y a 2 jours", NOW)).toBe("2026-12-10T12:00:00.000Z");
    expect(ageToDate("Diffusé il y a 11 heures", NOW)).toBe("2026-12-12T01:00:00.000Z");
    expect(ageToDate("hace 3 semanas", NOW)).toBe(ageToDate("3 weeks ago", NOW));
    expect(ageToDate("vor 1 Monat", NOW)).toBe(ageToDate("1 month ago", NOW));
    expect(ageToDate("il y a 1 an", NOW)).toBe(ageToDate("1 year ago", NOW));
    expect(ageToDate("12 analyses", NOW)).toBeUndefined();
    expect(viewsToNumber("8,8 k vues")).toBe(8800);
    expect(viewsToNumber("1 234 vues")).toBe(1234);
    expect(viewsToNumber("2 M de vues")).toBe(2_000_000);
    const { videos } = parseChannelPage(page([lock("aaaaaaaaaaa", "Un guide", ["8,8 k vues", "il y a 11 heures"])]), NOW);
    expect([videos[0].views, videos[0].published]).toEqual([8800, "2026-12-12T01:00:00.000Z"]);
  });
});

describe("a card whose texts moved", () => {
  const NOW2 = Date.parse("2026-12-23T00:00:00Z");
  const page = (lockup: unknown) => `<script>var ytInitialData = ${JSON.stringify({ a: [{ lockupViewModel: lockup }] })};</script>`;
  it("finds the age after other numbers", () => expect(ageToDate("9,300 views 2 days ago", NOW2)).toBe("2026-12-21T00:00:00.000Z"));
  it("reads the date and the views from another place of the card", () => {
    const { videos } = parseChannelPage(
      page({
        contentId: "abc",
        contentType: "LOCKUP_CONTENT_TYPE_VIDEO",
        metadata: { lockupMetadataViewModel: { title: { content: "My 3 days ago build with 5 views" }, metadata: { other: { rows: [{ label: "9.3K views" }, { label: "2 days ago" }] } } } },
        url: "https://www.youtube.com/watch?v=abc 4 days ago",
      }),
      NOW2,
    );
    expect(videos[0]).toMatchObject({ id: "abc", published: "2026-12-21T00:00:00.000Z", views: 9300 });
  });
});

