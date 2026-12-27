// Blizzard's official WoW news posts ("update notes": patch notes, class tuning and hotfix lists) read into days, sections, classes and lines.
// The posts are plain HTML: a gold date line, a bold line per section, then nested lists where a bold-only item names a class,
// a specialization or a boss and the items under it are the changes. Nothing is invented: a line is Blizzard's own text.

type Node = { tag: string; attrs: string; kids: (Node | string)[] };

const VOID = new Set(["hr", "br", "img"]);

/** A tiny tolerant HTML tree: enough for Blizzard's post bodies (p, ul, li, strong, em, span, h1-h6). */
export function parseHtml(html: string): Node {
  const root: Node = { tag: "root", attrs: "", kids: [] };
  const stack: Node[] = [root];
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[4] !== undefined) {
      top.kids.push(decode(m[4]));
      continue;
    }
    const tag = m[2].toLowerCase();
    if (m[1]) {
      // Close the nearest open tag of that name, if there is one.
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const node: Node = { tag, attrs: m[3], kids: [] };
    top.kids.push(node);
    if (!VOID.has(tag) && !m[3].trim().endsWith("/")) stack.push(node);
  }
  return root;
}

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&rsquo;|&#8217;/g, "’")
    .replace(/&ldquo;|&rdquo;/g, '"');
}

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** All the text of a node, lists left out when `skipLists`. */
function text(n: Node | string, skipLists = false): string {
  if (typeof n === "string") return n;
  if (skipLists && (n.tag === "ul" || n.tag === "ol")) return "";
  return n.kids.map((k) => text(k, skipLists)).join("");
}

/** true when the node's own text is entirely inside <strong> (a heading: class, spec, boss, section). */
function boldOnly(n: Node): boolean {
  const own = tidy(text(n, true));
  if (!own) return false;
  const bold = tidy(
    n.kids
      .map((k) => (typeof k !== "string" && (k.tag === "strong" || k.tag === "b") ? text(k) : typeof k !== "string" && k.tag === "span" ? text(k) : ""))
      .join(""),
  );
  return bold === own;
}

export type PatchLine = {
  path: string[];
  text: string;
  /** Blizzard's developer notes under the line. */
  notes: string[];
  /** A "Developers' notes" line standing among the changes: context for the ones around it, not a change. */
  dev?: boolean;
  /** The same line in Blizzard's French post, when both posts have the same shape. */
  fr?: { path: string[]; text: string; notes: string[] };
};
export type PatchSection = { name: string; frName?: string; lines: PatchLine[] };
export type PatchDay = { /** ISO date (YYYY-MM-DD) or null when the post carries one single date. */ date: string | null; sections: PatchSection[] };

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** "December 21, 2026" or "21 décembre 2026" to "2026-12-21". Null when it is not a date. */
export function parseDate(s: string): string | null {
  const t = tidy(s);
  const en = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(t);
  const fr = /^(\d{1,2})(?:er)?\s+(\p{L}+)\s+(\d{4})$/u.exec(t);
  const [d, name, y] = en ? [en[2], en[1], en[3]] : fr ? [fr[1], fr[2], fr[3]] : [];
  if (!d || !name || !y) return null;
  const mo = (en ? MONTHS : MOIS).indexOf(name.toLowerCase());
  if (mo < 0) return null;
  return `${y}-${String(mo + 1).padStart(2, "0")}-${String(Number(d)).padStart(2, "0")}`;
}

function collect(ul: Node, path: string[], out: PatchLine[]) {
  for (const li of ul.kids) {
    if (typeof li === "string" || li.tag !== "li") continue;
    const own = tidy(text(li, true));
    const sub = li.kids.filter((k): k is Node => typeof k !== "string" && (k.tag === "ul" || k.tag === "ol"));
    if (!own) {
      for (const u of sub) collect(u, path, out);
      continue;
    }
    if (boldOnly(li) && sub.length > 0) {
      for (const u of sub) collect(u, [...path, own], out);
      continue;
    }
    const dev = /^(?:developers?[’']?s? notes?|notes? des développeurs)\s*:/i.test(own);
    if (dev && sub.length === 0) {
      out.push({ path, text: own.replace(/^[^:]+:\s*/, ""), notes: [], dev: true });
      continue;
    }
    const notes: string[] = [];
    const nested: PatchLine[] = [];
    for (const u of sub) {
      for (const k of u.kids) {
        if (typeof k === "string" || k.tag !== "li") continue;
        const t = tidy(text(k));
        if (/^(?:developers?[’']?s? notes?|notes? des développeurs)\s*:/i.test(t)) notes.push(t.replace(/^[^:]+:\s*/, ""));
        else collect({ tag: "ul", attrs: "", kids: [k] }, [...path, own], nested);
      }
    }
    out.push({ path, text: own, notes });
    out.push(...nested);
  }
}

/** The days of a post body (the HTML inside <div id="blog">). A post without date lines is one day with date null. */
export function parsePost(html: string): PatchDay[] {
  const root = parseHtml(html);
  const days: PatchDay[] = [];
  let day: PatchDay = { date: null, sections: [] };
  let section: PatchSection | null = null;
  const flush = () => {
    if (day.sections.some((s) => s.lines.length)) days.push(day);
  };
  const walk = (n: Node) => {
    for (const k of n.kids) {
      if (typeof k === "string") continue;
      if (k.tag === "p") {
        const gold = /color:\s*#daa520/i.test(JSON.stringify(k));
        const t = tidy(text(k));
        if (gold) {
          const d = parseDate(t);
          if (d) {
            flush();
            day = { date: d, sections: [] };
            section = null;
          }
        } else if (t && boldOnly(k)) {
          section = { name: t, lines: [] };
          day.sections.push(section);
        }
      } else if (k.tag === "h1" || k.tag === "h2" || k.tag === "h3" || k.tag === "h4") {
        // A heading starts a section too (patch notes use headings rather than bold lines).
        const t = tidy(text(k));
        if (t && !/^(table of contents|hotfixes)$/i.test(t)) {
          section = { name: t, lines: [] };
          day.sections.push(section);
        }
      } else if (k.tag === "ul" || k.tag === "ol") {
        if (!section) {
          section = { name: "", lines: [] };
          day.sections.push(section);
        }
        collect(k, [], section.lines);
      } else walk(k);
    }
  };
  walk(root);
  flush();
  return days;
}

export type Effect = "buff" | "nerf" | "fix" | "change";

const LOWER_IS_BETTER = /cooldown|cost|cast time|channel time|casting time|recharge|delay|threat|rage generated|duration of (?:the )?(?:debuff|vulnerab)|damage taken/i;
const num = (s: string) => parseFloat(s.replace(/,/g, ""));

/** Reads whether a line makes something stronger (buff), weaker (nerf), repairs a bug (fix) or just changes it. Pure. */
export function classify(line: string): Effect {
  const s = line.replace(/\s+/g, " ").trim();
  if (/^\[[^\]]*\]\s*/.test(s) && /^(?:\[[^\]]*\]\s*)*(fixed|resolved|corrected|addressed)/i.test(s)) return "fix";
  if (/^(fixed|resolved|corrected|addressed|no longer (?:fails|incorrectly|erroneously)|should no longer|players? (?:can|should) no longer|an issue)/i.test(s) || /\b(bug|issue where|not working as intended|incorrectly|erroneously)\b/i.test(s)) {
    if (!/\b(increased|reduced|decreased)\b.*\bfrom\b.*\bto\b/i.test(s)) return "fix";
  }
  // A refund, a restore or a discount of a cost is better when higher: only the cost itself is better lower.
  const lowerBetter = LOWER_IS_BETTER.test(s) && !/refund|restor|returned|discount/i.test(s);
  const was = /([\d.,]+)[^()\d]*\((?:was|auparavant|était)\s*([\d.,]+)/i.exec(s);
  if (was) {
    const b = num(was[1]);
    const a = num(was[2]);
    if (!Number.isNaN(a) && !Number.isNaN(b) && a !== b) return (b > a) !== lowerBetter ? "buff" : "nerf";
  }
  const range = /\bfrom\s+([\d.,]+)\s*(?:%|sec(?:onds?)?|yards?|min(?:utes?)?)?\s+to\s+([\d.,]+)/i.exec(s);
  if (range) {
    const a = num(range[1]);
    const b = num(range[2]);
    if (!Number.isNaN(a) && !Number.isNaN(b) && a !== b) return (b > a) !== lowerBetter ? "buff" : "nerf";
  }
  const up = /\b(increased|now (?:deals|heals|grants|restores|provides) (?:\d+% )?more|extended|improved|now also|now (?:also )?(?:applies|affects)|now grants|buffed|bonus increased|chance increased)\b/i.test(s);
  const down = /\b(decreased|nerfed|no longer (?:grants|deals|heals|restores|provides|applies|affects|generates)|damage reduced|healing reduced|limited to)\b/i.test(s);
  const reduced = /\breduced\b/i.test(s);
  if (up && !down) return lowerBetter && /\b(cooldown|cost)\b.*\bincreased\b|\bincreased\b.*\b(cooldown|cost)\b/i.test(s) ? "nerf" : "buff";
  if (down && !up) return "nerf";
  if (reduced) return lowerBetter ? "buff" : "nerf";
  return "change";
}

/** Puts Blizzard's French wording on the English lines, day by day and section by section, only where both posts have exactly the same shape. Pure. */
export function mergeFrench(en: PatchDay[], fr: PatchDay[]): PatchDay[] {
  return en.map((d, di) => {
    const f = fr.find((x) => x.date !== null && x.date === d.date) ?? (d.date === null && fr.length === en.length ? fr[di] : undefined);
    if (!f) return d;
    return {
      ...d,
      sections: d.sections.map((sec, si) => {
        const fs = f.sections[si];
        if (!fs || fs.lines.length !== sec.lines.length) return sec;
        const same = sec.lines.every((l, i) => fs.lines[i].path.length === l.path.length && fs.lines[i].notes.length === l.notes.length && !!fs.lines[i].dev === !!l.dev);
        if (!same) return sec;
        return { ...sec, frName: fs.name, lines: sec.lines.map((l, i) => ({ ...l, fr: { path: fs.lines[i].path, text: fs.lines[i].text, notes: fs.lines[i].notes } })) };
      }),
    };
  });
}
