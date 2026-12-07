import { parse } from "node-html-parser";

// A StarCraft II tournament page as Liquipedia renders it (action=parse, prop=text). Read on 2026-12-07 from
// "Kung Fu Cup 2026 Grand Finals": the infobox is a list of ".infobox-description" labels each followed by its value,
// and every match is a ".brkts-match" with two ".brkts-opponent-entry" (name, race and flag images' alt, score, a
// ".brkts-opponent-win" class on the winner), a "data-timestamp" (unix seconds) and a popup holding the best-of and maps.

export type Sc2Race = "terran" | "protoss" | "zerg" | "random";
export type Sc2Side = { name: string; race: Sc2Race | null; country: string | null; score: number | null; win: boolean };
export type Sc2Match = { at: number | null; bestOf: number | null; maps: string[]; a: Sc2Side; b: Sc2Side };
export type Sc2Info = {
  series: string | null;
  organizer: string | null;
  version: string | null;
  location: string | null;
  type: string | null;
  format: string | null;
  prize: string | null;
  tier: string | null;
  start: string | null;
  end: string | null;
  players: number | null;
};
export type Sc2TournamentPage = { info: Sc2Info; matches: Sc2Match[]; champion: Sc2Side | null };

const RACES: Record<string, Sc2Race> = { terran: "terran", protoss: "protoss", zerg: "zerg", random: "random" };
const clean = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim();

function labelled(root: ReturnType<typeof parse>): Map<string, string> {
  const out = new Map<string, string>();
  for (const d of root.querySelectorAll(".infobox-description")) {
    const label = clean(d.text).replace(/:$/, "");
    const value = d.nextElementSibling ? clean(d.nextElementSibling.text) : "";
    if (label && value && !out.has(label)) out.set(label, value);
  }
  return out;
}

const day = (v: string | undefined) => v?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null;

export function parseSc2Info(root: ReturnType<typeof parse>): Sc2Info {
  const f = labelled(root);
  const prize = f.get("Prize Pool")?.match(/^[^(≃]+/)?.[0]?.trim() ?? null;
  const usd = f.get("Prize Pool")?.match(/\$\s?[\d,.]+\s?USD/)?.[0];
  return {
    series: f.get("Series") ?? null,
    organizer: f.get("Organizer") ?? null,
    version: f.get("Game Version")?.replace(/^Legacy of the Void/, "").trim() || null,
    location: f.get("Location") ?? null,
    type: f.get("Type") ?? null,
    format: f.get("Format") ?? null,
    prize: usd ?? prize,
    tier: f.get("Liquipedia Tier") ?? null,
    start: day(f.get("Start Date")),
    end: day(f.get("End Date")),
    players: Number(f.get("Number of Players")) || null,
  };
}

function side(entry: import("node-html-parser").HTMLElement): Sc2Side | null {
  const name = clean(entry.querySelector(".name")?.text);
  if (!name || /^(tbd|bye)$/i.test(name)) return null;
  const score = entry.querySelector(".brkts-opponent-score-inner")?.text.trim();
  const race = RACES[(entry.querySelector(".race img")?.getAttribute("alt") ?? "").trim().toLowerCase()] ?? null;
  const left = entry.querySelector(".brkts-opponent-entry-left");
  return {
    name,
    race,
    country: clean(entry.querySelector(".flag img")?.getAttribute("alt")) || null,
    score: score && /^\d+$/.test(score) ? Number(score) : null,
    win: /\bbrkts-opponent-win\b/.test(left?.getAttribute("class") ?? entry.getAttribute("class") ?? ""),
  };
}

/** Every played or scheduled match of the page, newest first. Matches with an unknown player are left out. */
export function parseSc2Tournament(html: string): Sc2TournamentPage {
  const root = parse(html);
  const matches: Sc2Match[] = [];
  for (const m of root.querySelectorAll(".brkts-match")) {
    const entries = m.childNodes.filter((n): n is import("node-html-parser").HTMLElement => "classList" in n && (n as import("node-html-parser").HTMLElement).classList.contains("brkts-opponent-entry"));
    if (entries.length < 2) continue;
    const a = side(entries[0]);
    const b = side(entries[1]);
    if (!a || !b) continue;
    const ts = Number(m.querySelector("[data-timestamp]")?.getAttribute("data-timestamp"));
    const bo = m.querySelector(".match-info-header-scoreholder-lower")?.text.match(/Bo(\d+)/i)?.[1];
    const maps = m
      .querySelectorAll(".brkts-popup-body-game .brkts-popup-spaced a")
      .map((x) => clean(x.text))
      .filter(Boolean);
    matches.push({ at: Number.isFinite(ts) && ts > 0 ? ts : null, bestOf: bo ? Number(bo) : null, maps, a, b });
  }
  matches.sort((x, y) => (y.at ?? 0) - (x.at ?? 0));
  const last = matches.find((m) => m.a.win || m.b.win);
  return { info: parseSc2Info(root), matches, champion: last ? (last.a.win ? last.a : last.b) : null };
}
