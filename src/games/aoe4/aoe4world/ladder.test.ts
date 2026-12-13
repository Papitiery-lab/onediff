import { describe, expect, it } from "vitest";
import { civSlug, parseLadder } from "./ladder";

const chart = (labels: string[], datasets: { label: string; data: (number | null)[] }[]) =>
  `<script type="application/json" id="${Math.random().toString(16).slice(2).padEnd(32, "a").slice(0, 32)}">${JSON.stringify({ labels, datasets, config: {} })}</script>`;

const html = [
  chart(["0-49 (0.41% / top 100.0%)", "50-99 (0.22% / top 99.59%)"], [{ label: "Players Count", data: [56, 30] }]),
  chart(["0-49 (0.1% / top 100.0%)"], [{ label: "Players Count", data: [152] }]),
  chart(["<399 (14,182 games)", ">1700 (2,586 games)", "", ">700 (9 games)"], [{ label: "Zhu Xi's Legacy", data: [1.8, 2.5, null, 2] }]),
  chart(["<399 (14,182 games)", ">1700 (2,586 games)", "", ">700 (9 games)"], [{ label: "Zhu Xi's Legacy", data: [46.5, 51, null, 49] }]),
].join("");

describe("parseLadder", () => {
  it("reads the distribution and the series", () => {
    const l = parseLadder(html)!;
    expect(l.players[1]).toEqual({ from: 50, count: 30, share: 0.22, top: 99.59 });
    expect(l.brackets).toEqual(["<399", ">1700", ">700"]);
    expect(l.games).toEqual([14182, 2586, 9]);
    expect(l.split).toBe(2);
    expect(l.win[0]).toEqual({ civ: "zhu_xis_legacy", values: [46.5, 51, 49] });
  });
  it("returns null when the page has no charts", () => expect(parseLadder("<html></html>")).toBeNull());
  it("slugs civilization names", () => expect(civSlug("Jeanne d'Arc")).toBe("jeanne_darc"));
});
