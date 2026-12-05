/**
 * A small MediaWiki template reader: enough for Liquipedia tournament pages
 * ({{Infobox league}}, {{Bracket}}, {{Match}}, {{Map}}, {{Slot}}…).
 * Values stay raw strings; parse nested templates again with `parseTemplate`.
 */

export type Template = {
  name: string;
  /** Named arguments, keys trimmed and lowercased. */
  named: Record<string, string>;
  positional: string[];
  /** For each named key, the last HTML comment seen before it (Liquipedia puts round names there). */
  comments: Record<string, string>;
  start: number;
  end: number;
};

/** Index just after the template that opens at `start` ("{{"), or -1 if it never closes. */
function templateEnd(text: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < text.length) {
    if (text.startsWith("<!--", i)) {
      const close = text.indexOf("-->", i + 4);
      i = close < 0 ? text.length : close + 3;
      continue;
    }
    if (text.startsWith("{{", i)) {
      depth++;
      i += 2;
    } else if (text.startsWith("}}", i)) {
      depth--;
      i += 2;
      if (depth === 0) return i;
    } else if (text.startsWith("[[", i)) {
      // Links may contain "|"; skip them whole so they don't split arguments.
      const close = text.indexOf("]]", i + 2);
      i = close < 0 ? text.length : close + 2;
    } else i++;
  }
  return -1;
}

/** Parses the template opening at `start`. */
export function parseTemplate(text: string, start = text.indexOf("{{")): Template | null {
  if (start < 0 || !text.startsWith("{{", start)) return null;
  const end = templateEnd(text, start);
  if (end < 0) return null;
  const body = text.slice(start + 2, end - 2);
  // Split on top-level "|", remembering comments.
  const parts: { text: string; comment?: string }[] = [];
  let depth = 0;
  let buf = "";
  let lastComment: string | undefined;
  let partComment: string | undefined;
  for (let i = 0; i < body.length; ) {
    if (body.startsWith("<!--", i)) {
      const close = body.indexOf("-->", i + 4);
      const c = body.slice(i + 4, close < 0 ? body.length : close).trim();
      if (depth === 0 && c) lastComment = c;
      i = close < 0 ? body.length : close + 3;
      continue;
    }
    if (body.startsWith("{{", i) || body.startsWith("[[", i)) {
      depth++;
      buf += body.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (body.startsWith("}}", i) || body.startsWith("]]", i)) {
      depth--;
      buf += body.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (body[i] === "|" && depth === 0) {
      parts.push({ text: buf, comment: partComment });
      buf = "";
      partComment = lastComment;
      i++;
      continue;
    }
    buf += body[i];
    i++;
  }
  parts.push({ text: buf, comment: partComment });

  const t: Template = { name: parts[0].text.trim(), named: {}, positional: [], comments: {}, start, end };
  for (const p of parts.slice(1)) {
    const eq = p.text.indexOf("=");
    const brace = p.text.indexOf("{{");
    if (eq > 0 && (brace < 0 || eq < brace)) {
      const key = p.text.slice(0, eq).trim().toLowerCase();
      t.named[key] = p.text.slice(eq + 1).trim();
      if (p.comment) t.comments[key] = p.comment;
    } else t.positional.push(p.text.trim());
  }
  return t;
}

/** Every template in `text` whose name matches, outermost first, in order (nested ones inside a match are skipped). */
export function findTemplates(text: string, name: RegExp): Template[] {
  const out: Template[] = [];
  const re = /\{\{\s*([^|{}\n]+?)\s*(?=[|}\n])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (!name.test(m[1])) continue;
    const t = parseTemplate(text, m.index);
    if (!t) continue;
    out.push(t);
    re.lastIndex = t.end;
  }
  return out;
}

/** Plain text of a wiki value: drops comments and templates, keeps link labels. */
export function plain(value: string | undefined): string {
  if (!value) return "";
  return value
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\{\{!\}\}/g, "|")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Headings (== Title ==) with their position, to know which section a template sits in. */
export function headings(text: string): { level: number; title: string; index: number }[] {
  const out: { level: number; title: string; index: number }[] = [];
  const re = /^(={2,5})\s*(.+?)\s*\1\s*$/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const raw = m[2].replace(/\{\{\s*Stage\s*\|([^}]*)\}\}/i, "$1");
    out.push({ level: m[1].length, title: plain(raw), index: m.index });
  }
  return out;
}
