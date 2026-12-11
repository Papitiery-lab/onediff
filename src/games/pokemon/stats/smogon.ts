/**
 * Monthly Smogon usage statistics for the Pokémon Champions VGC ladder (https://www.smogon.com/stats/).
 * Plain text files, public and free; a month of the "moveset" file is about 650 kB, so a page never reaches
 * Smogon: the result is cached for a day.
 */
export type Share = [name: string, pct: number];
export type MonMeta = {
  name: string;
  rank: number;
  /** Share of the teams that bring it, in percent. */
  usage: number;
  abilities: Share[];
  items: Share[];
  spreads: Share[];
  moves: Share[];
  teammates: Share[];
  /** Win rate in percent of the tournament players who brought it (set when tournament data is known). */
  win?: number;
};
export type Meta = {
  month: string;
  format: string;
  cutoff: number;
  battles: number;
  mons: MonMeta[];
  /** Where the numbers come from: the monthly ranked statistics or the team lists of recent tournaments. */
  source?: "smogon" | "limitless";
  /** Tournament sample (source "limitless"): teams read and tournaments they come from. */
  sample?: { teams: number; tournaments: number };
};

const num = (s: string) => Number(s.replace("%", ""));

/** "| 1    | Sneasler           | 41.40750% | 619111 | …" → rank, name, usage. */
export function parseUsage(text: string) {
  const battles = Number(/Total battles:\s*(\d+)/.exec(text)?.[1] ?? 0);
  const rows: { rank: number; name: string; usage: number }[] = [];
  for (const line of text.split("\n")) {
    const c = line.split("|").map((s) => s.trim());
    if (c.length > 4 && /^\d+$/.test(c[1])) rows.push({ rank: Number(c[1]), name: c[2], usage: num(c[3]) });
  }
  return { battles, rows };
}

/** Blocks of the moveset file: one per Pokémon, with "Abilities", "Items", "Spreads", "Moves" and "Teammates" tables. */
export function parseMoveset(text: string): Map<string, Omit<MonMeta, "rank" | "usage">> {
  const out = new Map<string, Omit<MonMeta, "rank" | "usage">>();
  const lines = text.split("\n").map((l) => l.replace(/^\|\s?/, "").replace(/\s*\|\s*$/, "").trim());
  let cur: Omit<MonMeta, "rank" | "usage"> | null = null;
  let table: keyof Omit<MonMeta, "name" | "rank" | "usage"> | null = null;
  const sep = (l: string) => /^[+-]+$/.test(l);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    // A block starts with a separator, the name, a separator, then "Raw count".
    if (sep(l) && lines[i + 2] !== undefined && sep(lines[i + 2]) && lines[i + 3]?.startsWith("Raw count")) {
      cur = { name: lines[i + 1], abilities: [], items: [], spreads: [], moves: [], teammates: [] };
      out.set(cur.name, cur);
      table = null;
      continue;
    }
    if (!cur || sep(l) || !l) continue;
    const head = { Abilities: "abilities", Items: "items", Spreads: "spreads", Moves: "moves", Teammates: "teammates" } as const;
    if (l in head) {
      table = head[l as keyof typeof head];
      continue;
    }
    if (l === "Checks and Counters" || l === "Tera Types") {
      table = null;
      continue;
    }
    const m = /^(.*\S)\s+(\d+(?:\.\d+)?)%$/.exec(l);
    if (table && m && m[1] !== "Other") cur[table].push([m[1], Number(m[2])]);
  }
  return out;
}

export function buildMeta(month: string, format: string, cutoff: number, usageText: string, movesetText: string): Meta {
  const { battles, rows } = parseUsage(usageText);
  const sets = parseMoveset(movesetText);
  const mons = rows.map((r) => ({ ...(sets.get(r.name) ?? { name: r.name, abilities: [], items: [], spreads: [], moves: [], teammates: [] }), rank: r.rank, usage: r.usage }));
  return { month, format, cutoff, battles, mons };
}

/** The newest VGC regulation in a month's directory listing ("gen9championsvgc2026regmd-1630.txt" beats "…regmc-…"). */
export function pickFormat(listing: string, cutoff = 1630): string | null {
  const found = [...listing.matchAll(/href="(gen9championsvgc\d{4}reg([a-z]+))-(\d+)\.txt"/g)].filter((m) => Number(m[3]) === cutoff);
  const names = [...new Set(found.map((m) => m[1]))].sort((a, b) => a.localeCompare(b));
  return names.at(-1) ?? null;
}
