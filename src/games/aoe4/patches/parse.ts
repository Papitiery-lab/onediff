import { toPlain } from "@/games/aoe4/fandom/wikitext";

/**
 * Reads an AoE IV patch page of the Fandom wiki (wikitext) and sorts its balance changes:
 * the changes for every civilization, then one block per civilization, each line classed as
 * a buff, a nerf, a fix or a plain change. The text itself stays the official English one:
 * 1DIFF adds the French reading (verdict, before → after), it does not rewrite Relic's notes.
 */

export type Effect = "buff" | "nerf" | "fix" | "change";
export type PatchLine = {
  text: string;
  effect: Effect;
  before?: string;
  after?: string;
  sub: boolean;
  /** A top-level line that only names what the indented lines under it change ("Mehter:"). */
  header?: boolean;
};
export type CivChanges = { civs: string[]; lines: PatchLine[]; verdict: "buff" | "nerf" | "mixed" | "fix" | "change" };
export type PatchNotes = {
  title: string;
  date: string | null;
  officialUrl: string | null;
  general: PatchLine[];
  civs: CivChanges[];
};

// A smaller value is better for these (a cost going down is a buff).
const LOWER_IS_BETTER =
  /\b(cost|costs|price|time|cooldown|penalty|decay|delay|reload|upkeep|population|pop|build limit penalty|charge time|wind-?up|interval)\b/i;
const HIGHER_IS_BETTER = /\b(discount|bonus|reduction|refund)\b/i;
const FIX = /^(fixed|corrected)\b|\b(now correctly|now properly|no longer (bugs|incorrectly)|bug|issue)\b/i;

const num = (s: string) => {
  const m = s.replace(/,/g, "").match(/-?\d+(\.\d+)?/g);
  // Absolute values: "-30% → 15%" is a discount going from 30 % to 15 %.
  return m ? m.map((x) => Math.abs(Number(x))).reduce((a, b) => a + b, 0) : NaN;
};

export function classify(text: string): Omit<PatchLine, "sub" | "text"> {
  // The new value runs to the end of the sentence: a period followed by a space or the end ("1.5 → 1.2 Food").
  const arrow = text.match(/(?:from\s+)?([^→]*?\d[^→]*?)\s*(?:→|->)\s*(.*?\d.*?)(?:\.(?:\s|$)|;|$)/i);
  const before = arrow?.[1]?.replace(/^.*\bfrom\s+/i, "").trim();
  const after = arrow?.[2]?.trim();
  // What changes: the words before "from" (or before the old value), e.g. "Mounted Villager cost increased".
  const fromAt = text.search(/\bfrom\b/i);
  const subject = fromAt >= 0 ? text.slice(0, fromAt) : before ? text.slice(0, Math.max(0, text.indexOf(before))) : text;
  // A discount or a bonus is better when higher, even on a cost ("unit cost discount increased").
  const lowerBetter = LOWER_IS_BETTER.test(subject) && !HIGHER_IS_BETTER.test(subject);
  if (before && after) {
    const a = num(before);
    const b = num(after);
    if (Number.isFinite(a) && Number.isFinite(b) && a !== b) {
      const up = b > a;
      return { effect: up !== lowerBetter ? "buff" : "nerf", before, after };
    }
    return { effect: "change", before, after };
  }
  if (FIX.test(text)) return { effect: "fix" };
  const up = /\b(increased|improved|faster|now (also )?(grants?|gains?|benefits?|receives?))\b|\+\d+%? more\b/i.test(text);
  const down = /\b(reduced|decreased|lowered|slower|no longer (grants?|gives?|provides?|spawns?))\b/i.test(text);
  if (up !== down) return { effect: up !== lowerBetter ? "buff" : "nerf" };
  return { effect: "change" };
}

function verdictOf(lines: PatchLine[]): CivChanges["verdict"] {
  const buffs = lines.filter((l) => l.effect === "buff").length;
  const nerfs = lines.filter((l) => l.effect === "nerf").length;
  if (buffs && nerfs) return buffs >= 2 * nerfs ? "buff" : nerfs >= 2 * buffs ? "nerf" : "mixed";
  if (buffs) return "buff";
  if (nerfs) return "nerf";
  return lines.every((l) => l.effect === "fix") ? "fix" : "change";
}

/** Bullet lines ("*" and "**") of a block, as plain text. */
function bullets(block: string): PatchLine[] {
  const lines = block
    .split("\n")
    .map((l) => l.match(/^(\*+)\s*(.*)$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => {
      const text = toPlain(m[2]).replace(/:$/, "").trim();
      return { text, sub: m[1].length > 1, ...classify(text) };
    })
    .filter((l) => l.text.length > 0);
  return lines.map((l, i): PatchLine =>
    !l.sub && lines[i + 1]?.sub && l.text.length < 60 && !l.before ? { ...l, effect: "change", header: true } : l,
  );
}

/** "=== {{4icons|French}} / {{4icons|Jeanne d'Arc}} ===" → ["French", "Jeanne d'Arc"]. */
function civNames(heading: string): string[] {
  return [...heading.matchAll(/\{\{4icons\|([^}|]+)/g)].map((m) => m[1].trim()).filter((n) => !/^(RotN|HoL|DotE|KCR|TSA)$/i.test(n));
}

export function parsePatch(title: string, wikitext: string): PatchNotes {
  const info = (key: string) => wikitext.match(new RegExp(`\\|\\s*${key}\\s*=\\s*([^\\n|]*)`))?.[1]?.trim() || null;
  // Level-2 sections: "== Name ==" (not "===").
  const sections = wikitext.split(/^==(?!=)\s*(.*?)\s*==\s*$/m);
  let general: PatchLine[] = [];
  const civs: CivChanges[] = [];
  for (let i = 1; i < sections.length; i += 2) {
    const name = sections[i];
    const body = sections[i + 1] ?? "";
    const subs = body.split(/^===\s*(.*?)\s*===\s*$/m);
    if (/balance/i.test(name)) {
      for (let j = 1; j < subs.length; j += 2) if (/all civilizations|balance and gameplay/i.test(subs[j])) general = general.concat(bullets(subs[j + 1] ?? ""));
    }
    if (/civilization-specific|civilization changes/i.test(name)) {
      for (let j = 1; j < subs.length; j += 2) {
        const names = civNames(subs[j]);
        const lines = bullets(subs[j + 1] ?? "");
        if (names.length && lines.length) civs.push({ civs: names, lines, verdict: verdictOf(lines) });
      }
    }
  }
  const rawDate = info("Date");
  const date = rawDate && !Number.isNaN(Date.parse(rawDate)) ? new Date(`${rawDate} 12:00 UTC`).toISOString().slice(0, 10) : null;
  return { title, date, officialUrl: info("Link"), general, civs };
}

/**
 * AoE IV patch titles from the wiki's "Patch Nav" template, newest first.
 * The AoE IV block starts at its {{4icons}} header and ends with the table.
 */
export function parsePatchNav(wikitext: string): string[] {
  const start = wikitext.indexOf("{{4icons}}");
  if (start < 0) return [];
  const end = wikitext.indexOf("|}", start);
  const block = wikitext.slice(start, end < 0 ? undefined : end);
  const titles = [...block.matchAll(/\[\[((?:Patch|Update|Hotfix)[^\]|]*)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1].trim());
  return [...new Set(titles)].reverse();
}

/** "French" → "french", "Zhu Xi's Legacy" → "zhu_xis_legacy" (aoe4world civilization ids). */
export const civId = (name: string) =>
  name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

export type UnitPatchLine = PatchLine & { patch: string; date: string | null; civs: string[] };

/**
 * The lines of some patches that change one unit, newest patch first: a line naming it ("Spearman
 * cost reduced"), or the indented lines under a header naming it ("Spearman:" then "Cost…").
 * Names are matched as whole words, plural included; `names` are its English names. `others` are
 * longer names that contain it ("Royal Knight" on the Knight's sheet): they are blanked first.
 */
export function unitPatchLines(names: string[], patches: PatchNotes[], max = 8, others: string[] = []): UnitPatchLine[] {
  const words = names.filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/(man)$/i, "m[ae]n").replace(/(?<!m[ae]n)$/, "s?"));
  if (!words.length) return [];
  const re = new RegExp(`(^|[^\\p{L}])(${words.join("|")})(?![\\p{L}])`, "iu");
  const longer = others.filter((o) => o.length > 0).map((o) => new RegExp(o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu"));
  const test = (text: string) => re.test(longer.reduce((t, r) => t.replace(r, " "), text));
  const out: UnitPatchLine[] = [];
  for (const p of patches) {
    const blocks = [{ civs: [] as string[], lines: p.general }, ...p.civs];
    for (const b of blocks) {
      let underHeader = false;
      for (const l of b.lines) {
        if (!l.sub) underHeader = Boolean(l.header) && test(l.text);
        if (l.header) continue;
        if (test(l.text) || (l.sub && underHeader)) out.push({ ...l, patch: p.title, date: p.date, civs: b.civs });
      }
    }
  }
  return out.slice(0, max);
}
