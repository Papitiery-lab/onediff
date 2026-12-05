// Data Dragon texts carry Riot's own markup (<br>, <stats>, <passive>…).
// We never inject it as HTML: it is turned into plain lines of text.

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

/** Plain lines from a Data Dragon description: <br> breaks lines, every other tag is dropped. */
export function toLines(markup: string | undefined): string[] {
  if (!markup) return [];
  return markup
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(li|p)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z#0-9]+;/gi, (e) => ENTITIES[e] ?? e)
    .replace(/ /g, " ")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}
