import { describe, expect, it } from "vitest";
import { parseSoloIds } from "./pros";

describe("parseSoloIds", () => {
  it("reads Riot IDs under their server heading and skips old-style names", () => {
    const raw = "'''KR:''' Hide on bush#KR1<br>'''EUW:''' Hide on bush#61151<br>'''NA:''' Hide on bush#canad<br>'''CN:''' dakjshdkj<br>'''BR:''' 19960507";
    expect(parseSoloIds(raw)).toEqual([
      { platform: "kr", gameName: "Hide on bush", tagLine: "KR1" },
      { platform: "euw1", gameName: "Hide on bush", tagLine: "61151" },
      { platform: "na1", gameName: "Hide on bush", tagLine: "canad" },
    ]);
  });
  it("keeps IDs listed on the lines after a heading", () => {
    expect(parseSoloIds("'''EUW:''' Old name<br>Second#EUW<br>Third#1234")).toEqual([
      { platform: "euw1", gameName: "Second", tagLine: "EUW" },
      { platform: "euw1", gameName: "Third", tagLine: "1234" },
    ]);
  });
});
