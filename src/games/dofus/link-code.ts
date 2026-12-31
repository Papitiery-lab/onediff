/** Short share links: /d/<code>. Read on the server and in the browser. */
export const LINK_CODE_LENGTH = 8;
export const isLinkCode = (s: string) => /^[2-9A-HJ-NP-Za-km-z]{8}$/.test(s);

/** What a player pasted: a short link (its code), or a long one or its bare text (the build itself). */
export function readShared(raw: string): { code: string } | { data: string } {
  const text = raw.trim();
  const short = /\/d\/([^/?#\s]+)/.exec(text)?.[1] ?? text;
  if (isLinkCode(short)) return { code: short };
  return { data: text.includes("partage=") ? (new URLSearchParams(text.slice(text.indexOf("?") + 1)).get("partage") ?? "") : text };
}
