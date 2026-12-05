import { parse, type HTMLElement } from "node-html-parser";
import { LIQUIPEDIA } from "./tournaments";

export type PlayerResult = { date: string; place: string | null; tier: string | null; tournament: string; page: string | null; prize: string | null };
export type PlayerMatch = {
  date: string | null;
  tournament: string;
  page: string | null;
  score: [number, number] | null;
  win: boolean | null;
  opponent: string | null;
  opponentCountry: string | null;
};

export type Player = {
  page: string;
  url: string;
  name: string;
  realName: string | null;
  country: string | null;
  born: string | null;
  status: string | null;
  team: string | null;
  earnings: string | null;
  rating: string | null;
  photo: string | null;
  links: { label: string; url: string }[];
  results: PlayerResult[];
  matches: PlayerMatch[];
};

const text = (el: HTMLElement | null | undefined) => (el?.text ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();

/** "/ageofempires/EGC_Masters/2026/Winter#Playoffs" → "EGC_Masters/2026/Winter" (null for links outside the AoE wiki). */
export function wikiPage(href: string | undefined): string | null {
  const m = href?.match(/^(?:https:\/\/liquipedia\.net)?\/ageofempires\/([^?#]+)/);
  return m && !m[1].startsWith("index.php") ? decodeURIComponent(m[1]) : null;
}

const LINK_LABELS: Record<string, string> = {
  twitch: "Twitch",
  youtube: "YouTube",
  twitter: "X (Twitter)",
  discord: "Discord",
  instagram: "Instagram",
  steam: "Steam",
  aoe4world: "aoe4world",
};

function tableAfter(root: HTMLElement, headingId: string): HTMLElement | null {
  const h = root.querySelector(`#${headingId}`);
  if (!h) return null;
  // The heading sits in a wrapper; the first table that follows it in document order is the section's.
  const html = root.innerHTML;
  const at = html.indexOf(`id="${headingId}"`);
  const start = html.indexOf("<table", at);
  if (start < 0) return null;
  const end = html.indexOf("</table>", start);
  return parse(html.slice(start, end + 8)).querySelector("table");
}

const bodyRows = (t: HTMLElement | null) => (t ? t.querySelectorAll("tr").filter((r) => r.getAttribute("class")?.includes("row--body")) : []);

/** A Liquipedia player page (HTML from action=parse). */
export function parsePlayer(page: string, html: string): Player {
  const root = parse(html);
  const info = new Map<string, HTMLElement>();
  for (const cell of root.querySelectorAll(".infobox-description")) {
    const value = cell.nextElementSibling;
    if (value) info.set(text(cell).replace(/:$/, "").toLowerCase(), value);
  }
  const get = (k: string) => text(info.get(k)) || null;

  const links: Player["links"] = [];
  for (const a of root.querySelectorAll(".infobox-icons a")) {
    const url = a.getAttribute("href") ?? "";
    const kind = a.querySelector("i")?.getAttribute("class")?.match(/lp-(?!icon\b)([a-z0-9]+)/)?.[1] ?? "";
    if (url.startsWith("https://") && LINK_LABELS[kind]) links.push({ label: LINK_LABELS[kind], url });
  }

  const results: PlayerResult[] = bodyRows(tableAfter(root, "Achievements")).map((r) => {
    const c = r.querySelectorAll("td");
    const a = c[5]?.querySelector("a");
    return {
      date: text(c[0]),
      place: text(c[1]) || null,
      tier: text(c[2]) || null,
      tournament: text(a) || text(c[5]),
      page: wikiPage(a?.getAttribute("href")),
      prize: text(c.at(-1)) || null,
    };
  });

  const matches = bodyRows(tableAfter(root, "Recent_Matches")).map((r): PlayerMatch => {
    const c = r.querySelectorAll("td");
    const ts = Number(c[0]?.querySelector("[data-timestamp]")?.getAttribute("data-timestamp"));
    const a = c[3]?.querySelector("a");
    const nums = text(c[5]).match(/(\d+)\s*:\s*(\d+)/);
    const label = c[4]?.querySelector("[data-label-type]")?.getAttribute("data-label-type");
    return {
      date: ts ? new Date(ts * 1000).toISOString() : null,
      tournament: text(a) || text(c[3]),
      page: wikiPage(a?.getAttribute("href")),
      score: nums ? [Number(nums[1]), Number(nums[2])] : null,
      win: label === "result-win" ? true : label === "result-loss" ? false : null,
      opponent: text(c[6]?.querySelector(".name")) || null,
      opponentCountry: c[6]?.querySelector(".flag img")?.getAttribute("alt") ?? null,
    };
  }).filter((m) => m.score || m.opponent);

  const img = root.querySelector(".infobox-image img")?.getAttribute("src");
  return {
    page,
    url: `${LIQUIPEDIA}/ageofempires/${page}`,
    name: page.replace(/_/g, " "),
    realName: get("name"),
    country: get("nationality"),
    born: get("born"),
    status: get("status"),
    team: get("team"),
    earnings: get("approx. total winnings"),
    rating: get("mmr (aoe4)")?.replace(/\s*\(current\)\s*/, " (actuel) · ").replace(/\(highest\)/, "(record)") ?? null,
    photo: img ? (img.startsWith("http") ? img : LIQUIPEDIA + img) : null,
    links,
    results,
    matches,
  };
}
