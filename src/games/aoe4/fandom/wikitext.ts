// Turns the parts of a Fandom (MediaWiki) page we show into plain text.
// We never render the wiki's HTML: only text comes out of here.

const RES: Record<string, string> = { food: "nourriture", wood: "bois", gold: "or", stone: "pierre", oliveoil: "huile", time: "s" };

function template(body: string): string {
  const [rawName, ...args] = body.split("|");
  const name = rawName.trim().toLowerCase();
  if (name === "resources") {
    return args
      .map((a) => a.split("=").map((x) => x.trim()))
      .filter(([k, v]) => k && v)
      .map(([k, v]) => `${v} ${RES[k.toLowerCase()] ?? k}`)
      .join(", ");
  }
  // {{tt|shown|tooltip}}: keep the current value only.
  if (name === "tt") return args[0]?.trim() ?? "";
  if (["4icons", "4class", "4icon", "icon", "civ"].includes(name)) return args[0]?.trim() ?? "";
  return "";
}

export function toPlain(wikitext: string): string {
  let s = wikitext
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/<ref[\s\S]*?<\/ref>/gi, "")
    .replace(/<gallery[\s\S]*?<\/gallery>/gi, "");
  // Resolve templates from the innermost outwards.
  for (let i = 0; i < 10 && /\{\{[^{}]*\}\}/.test(s); i++) s = s.replace(/\{\{([^{}]*)\}\}/g, (_, b: string) => template(b));
  s = s
    .replace(/\[\[(?:File|Image|Fichier|Category):[^\]]*\]\]/gi, "")
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1")
    .replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+ ([^\]]*)\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<br\s*\/?\s*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ");
  return s.trim();
}

/** Text of a "== Title ==" section (up to the next heading of the same or higher level). */
export function section(wikitext: string, title: string): string | null {
  const re = new RegExp(`^==\\s*${title}\\s*==\\s*$`, "im");
  const m = re.exec(wikitext);
  if (!m) return null;
  const rest = wikitext.slice(m.index + m[0].length);
  const end = rest.search(/^==[^=]/m);
  return end === -1 ? rest : rest.slice(0, end);
}

/** Lead paragraphs: after the infobox and quote, before the first heading. */
export function lead(wikitext: string): string[] {
  const head = wikitext.split(/^==[^=]/m)[0];
  // Drop top-level templates (infobox, quote) by resolving them away, then keep prose.
  return toPlain(head)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 40);
}

export function paragraphs(text: string | null, max = 3): string[] {
  if (!text) return [];
  return toPlain(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith("*") && !p.startsWith("|") && !p.startsWith("{"))
    .slice(0, max);
}

export function bullets(text: string | null): string[] {
  if (!text) return [];
  return text
    .split("\n")
    .filter((l) => /^\*+/.test(l))
    .map((l) => toPlain(l.replace(/^\*+\s*/, "")))
    .filter(Boolean);
}

export type FandomPage = {
  title: string;
  url: string;
  updatedAt?: string;
  intro: string[];
  tactics: string[];
  changelog: string[];
};

export function extract(title: string, wikitext: string, updatedAt?: string): FandomPage {
  return {
    title,
    url: `https://ageofempires.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
    updatedAt,
    intro: lead(wikitext),
    tactics: paragraphs(section(wikitext, "Tactics"), 2),
    changelog: bullets(section(wikitext, "Changelog")),
  };
}
