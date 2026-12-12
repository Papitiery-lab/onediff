import { parse } from "node-html-parser";
import { LIQUIPEDIA } from "./tournaments";

export type TftEarner = { rank: number; name: string; country: string; url: string; earnings: string; dollars: number };

/**
 * The "By Player" ranking of the TFT wiki's Statistics portal (Portal:Statistics): the top players by prize money.
 * Rows read: rank, player (flag + link), achievements, four result counts, earnings. Other tables of the page are ignored.
 */
export function parseTftEarners(html: string): TftEarner[] {
  const root = parse(html);
  for (const table of root.querySelectorAll("table")) {
    const rows = table.querySelectorAll("tr");
    const head = rows[0]?.text.replace(/\s+/g, " ") ?? "";
    if (!/Player/.test(head) || !/Earnings/.test(head) || rows.length < 5) continue;
    const out: TftEarner[] = [];
    for (const row of rows.slice(1)) {
      const cells = row.querySelectorAll("td");
      if (cells.length < 6) continue;
      const rank = Number(cells[0].text.trim());
      const link = cells[1].querySelector("a[href^='/tft/']");
      const name = (link?.text ?? cells[1].text).trim();
      const earnings = cells[cells.length - 1].text.trim();
      const dollars = Number(earnings.replace(/[^\d]/g, ""));
      if (!Number.isFinite(rank) || !name || !earnings.startsWith("$") || !dollars) continue;
      out.push({
        rank,
        name,
        country: cells[1].querySelector("img")?.getAttribute("alt") ?? "",
        url: link ? `${LIQUIPEDIA}${link.getAttribute("href")}` : "",
        earnings,
        dollars,
      });
    }
    if (out.length) return out;
  }
  return [];
}
