// Build step descriptions are author-written HTML. We never inject it: we keep
// plain text, <br> and icons hosted on aoe4guides.com, and drop everything else.

import { DATA_IMAGES, SITE } from "./hosts";

export type RichToken =
  | { kind: "text"; text: string }
  | { kind: "icon"; src: string; alt: string }
  | { kind: "br" };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
const decode = (s: string) =>
  s.replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "i"))?.[1];

function iconFrom(tag: string): RichToken | null {
  const raw = attr(tag, "src");
  if (!raw) return null;
  const src = raw.startsWith("/") ? `${SITE}${raw}` : raw;
  // aoe4guides' own icons, and the game pictures of data.aoe4world placed by the 1DIFF build editor.
  if (!src.startsWith(`${SITE}/assets/`) && !src.startsWith(`${DATA_IMAGES}/`)) return null;
  const file = src.split("/").pop()?.replace(/\.\w+$/, "") ?? "";
  const alt = decode(attr(tag, "title") ?? attr(tag, "alt") ?? file.replace(/[-_]/g, " "));
  return { kind: "icon", src, alt };
}

export function parseRichText(html?: string): RichToken[] {
  if (!html) return [];
  const out: RichToken[] = [];
  for (const part of html.split(/(<[^>]*>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      if (/^<img\b/i.test(part)) {
        const icon = iconFrom(part);
        if (icon) out.push(icon);
      } else if (/^<br\b/i.test(part)) out.push({ kind: "br" });
      continue;
    }
    const text = decode(part);
    if (text) out.push({ kind: "text", text });
  }
  return out;
}

/** "m:ss" from seconds. */
export const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
