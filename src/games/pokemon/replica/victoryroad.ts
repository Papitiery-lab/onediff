import { parse } from "node-html-parser";

/**
 * Replica teams from Victory Road's compilation (https://victoryroad.pro/champions-replica/): proven teams with the
 * code to rent them in the game. The page is theirs: we read it at most once a day, show a short extract of each
 * line (player, result, six Pokémon, code) and always link back to the page and the tournament.
 */
export const VICTORY_ROAD_REPLICA = "https://victoryroad.pro/champions-replica/";

export type ReplicaTeam = {
  player: string;
  handle: string | null;
  country: string | null;
  event: string;
  eventUrl: string | null;
  result: string;
  date: string;
  /** The six Pokémon, as written on the page ("Staraptor Mega"). */
  mons: string[];
  /** The game's 10-character code, without the line break the page puts in the middle. */
  code: string;
  paste: string | null;
};
export type ReplicaSection = { title: string; teams: ReplicaTeam[] };
export type ReplicaPage = { regulation: string; sections: ReplicaSection[] };

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

export function parseReplicaPage(html: string): ReplicaPage | null {
  const root = parse(html);
  const nodes = root.querySelectorAll("h2, h3, table");
  let regulation = "";
  let title = "";
  let inFirst = false;
  const sections: ReplicaSection[] = [];
  for (const n of nodes) {
    if (n.tagName === "H2") {
      if (inFirst) break; // only the current regulation: the next h2 is "Past formats"
      if (/^Regulation Set/i.test(clean(n.text))) {
        inFirst = true;
        regulation = clean(n.text).replace(/^Regulation Set\s*/i, "");
      }
    } else if (n.tagName === "H3") {
      title = clean(n.text);
    } else if (inFirst) {
      const teams: ReplicaTeam[] = [];
      for (const tr of n.querySelectorAll("tr")) {
        const td = tr.querySelectorAll("td");
        if (td.length < 5) continue;
        const code = td[4].text.replace(/[^A-Za-z0-9]/g, "");
        if (code.length !== 10) continue;
        const ev = td[2].querySelector("a");
        const strong = td[2].querySelector("b");
        const lines = (strong?.innerHTML ?? "").split(/<br\s*\/?>/i).map((s) => clean(parse(s).text));
        const paste = td[5]?.querySelector("a")?.getAttribute("href") ?? null;
        teams.push({
          player: clean(td[1].querySelector("b")?.text ?? td[1].text),
          handle: td[1].querySelector("a")?.text.trim() || null,
          country: td[0].querySelector("img")?.getAttribute("alt") ?? null,
          event: clean(ev?.text ?? lines[0] ?? ""),
          eventUrl: ev?.getAttribute("href") ?? null,
          result: lines[1] ?? "",
          date: /\(([^)]+)\)/.exec(clean(td[2].text))?.[1] ?? "",
          mons: td[3].querySelectorAll("img").map((i) => i.getAttribute("alt") ?? "").filter(Boolean),
          code,
          paste: paste && /^https:\/\/(pokepast\.es|pokebin\.com)\//.test(paste) ? paste : null,
        });
      }
      if (teams.length) sections.push({ title, teams });
    }
  }
  return sections.length ? { regulation, sections } : null;
}
