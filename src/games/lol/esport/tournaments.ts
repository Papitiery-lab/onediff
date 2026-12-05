import { parse, type HTMLElement } from "node-html-parser";
import { LIQUIPEDIA, parseDates, type Tournament } from "@/esport/liquipedia/tournaments";

const txt = (el: HTMLElement | null | undefined) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
const orNull = (s: string) => (s === "" || s === "-" || s === "TBD" ? null : s);

/**
 * Rows of a LoL tier page ("S-Tier Tournaments") rendered by the wiki API.
 * Columns: icon, tournament, dates, prize, location, participants, winner, runner-up.
 * The wiki writes "_" in class names as "&#95;": decoded before parsing.
 */
export function parseLolTournaments(html: string, tier: string): Tournament[] {
  const root = parse(html.replace(/&#95;/g, "_"));
  const out: Tournament[] = [];
  for (const tr of root.querySelectorAll(".tournaments-listing tr.table2__row--body")) {
    const tds = tr.querySelectorAll("td");
    const a = tr.querySelector("td.column__tournament a");
    if (!a || tds.length < 8) continue;
    const [start, end] = parseDates(txt(tds[2]));
    const loc = tds[4];
    const places = loc.querySelectorAll("span > span.flag").length
      ? loc.querySelectorAll(":scope > div > span").map((s) => txt(s))
      : [txt(loc)];
    const participants = Number(txt(tds[5]));
    const placements = tr.querySelectorAll("td.column__placement").map((td) => orNull(txt(td.querySelector(".name") ?? td)));
    out.push({
      name: txt(a),
      url: LIQUIPEDIA + (a.getAttribute("href") ?? ""),
      tier,
      dates: txt(tds[2]),
      start,
      end,
      prize: orNull(txt(tds[3])),
      location: orNull(places.filter(Boolean).join(", ")),
      participants: Number.isFinite(participants) && participants > 0 ? participants : null,
      winner: placements[0] ?? null,
      runnerUp: placements[1] ?? null,
    });
  }
  return out;
}
