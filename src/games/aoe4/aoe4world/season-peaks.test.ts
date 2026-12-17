import { describe, expect, it } from "vitest";
import { parseSeasonPeaks } from "./season-peaks";

const row = (s: number, high: number, final: number) =>
  `<tr class="text-sm"><td><div class="flex"><img title="Gold III" />S${s}</div></td><td>#1 </td><td title="Highest: ${high} points">${final}</td></tr>`;

describe("parseSeasonPeaks", () => {
  it("reads the highest rating of each season, per ladder", () => {
    const html =
      `<h4 class="a">Solo Ranked</h4><table>${row(9, 1002, 970)}${row(10, 1050, 1050)}</table>` +
      `<h4>Team Ranked</h4><table>${row(13, 1700, 1255)}</table>` +
      `<h4>Ranked Matchmaking Elo</h4><table>${row(12, 1900, 1800)}</table>`;
    expect(parseSeasonPeaks(html)).toEqual({ rm_solo: { 9: 1002, 10: 1050 }, rm_team: { 13: 1700 } });
  });
  it("is empty when the page has no such table", () => {
    expect(parseSeasonPeaks("<html></html>")).toEqual({});
  });
});
