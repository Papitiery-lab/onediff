import { describe, expect, it } from "vitest";
import { parseTftEarners } from "./tft-players";

const row = (n: number, name: string, flag: string, earn: string) =>
  `<tr><td>${n}</td><td><img alt="${flag}" src="/f.png"><a href="/tft/${name}">${name}</a></td><td></td><td>9</td><td>4</td><td>7</td><td>3</td><td>${earn}</td></tr>`;
const table = `<table><tr><th>#</th><th>Player</th><th>Achievements</th><th></th><th></th><th></th><th>ShowMatch</th><th>Earnings</th></tr>${[
  row(1, "Huanmie", "China", "$714,686"),
  row(2, "QituX", "China", "$531,861"),
  row(3, "title", "Taiwan", "$441,942"),
  row(4, "LiShao", "China", "$406,515"),
  row(5, "Dishsoap", "United States", "$397,621"),
].join("")}</table>`;

describe("parseTftEarners", () => {
  it("reads the earnings ranking and skips other tables", () => {
    const other = `<table><tr><th>Team</th><th>Earnings</th></tr><tr><td>1</td><td>x</td></tr></table>`;
    const list = parseTftEarners(other + table);
    expect(list).toHaveLength(5);
    expect(list[0]).toMatchObject({ rank: 1, name: "Huanmie", country: "China", earnings: "$714,686", dollars: 714686, url: "https://liquipedia.net/tft/Huanmie" });
  });
  it("gives an empty list when the table is missing", () => {
    expect(parseTftEarners("<p>nothing</p>")).toEqual([]);
  });
});
