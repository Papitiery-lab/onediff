import { cacheLife } from "next/cache";
import { parsePatch, parsePatchNav, type PatchNotes } from "./parse";

// AoE IV patch notes from the Age of Empires wiki on Fandom (MediaWiki API, no key, CC BY-SA 3.0):
// the page names the source and links both the wiki article and Relic's official notes.
const API = "https://ageofempires.fandom.com/api.php";
const USER_AGENT =
  process.env.FANDOM_USER_AGENT ?? "1DIFF/0.1 (+https://onediff.app; github.com/Papitiery-lab/replay-lab)";

async function wikitext(title: string): Promise<{ title: string; text: string } | null> {
  const q = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "revisions",
    rvprop: "content",
    rvslots: "main",
    titles: title,
  });
  const res = await fetch(`${API}?${q}`, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Fandom ${res.status} on ${title}`);
  const page = ((await res.json()) as { query?: { pages?: { title: string; missing?: boolean; revisions?: { slots: { main: { content: string } } }[] }[] } })
    .query?.pages?.[0];
  if (!page || page.missing || !page.revisions?.[0]) return null;
  return { title: page.title, text: page.revisions[0].slots.main.content };
}

/** The AoE IV patches the wiki lists, newest first (one request, refreshed a few times a day). */
export async function getPatchList(): Promise<string[]> {
  "use cache: remote";
  try {
    const nav = await wikitext("Template:Patch Nav");
    const list = nav ? parsePatchNav(nav.text) : [];
    if (list.length) cacheLife("hours");
    else cacheLife("minutes");
    return list;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return [];
  }
}

/** One patch, sorted by civilization. A published patch rarely changes: cached for a day. */
export async function getPatchNotes(title: string): Promise<PatchNotes | null> {
  "use cache: remote";
  try {
    const page = await wikitext(title);
    if (page) cacheLife("days");
    else cacheLife("hours");
    return page ? parsePatch(page.title, page.text) : null;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export const fandomUrl = (title: string) => `https://ageofempires.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
