import { cacheLife } from "next/cache";
import { extract, type FandomPage } from "./wikitext";

// Age of Empires wiki on Fandom (MediaWiki API, no key). Content is CC BY-SA 3.0:
// every page that shows it names the source and links to the article.
const API = "https://ageofempires.fandom.com/api.php";
const USER_AGENT =
  process.env.FANDOM_USER_AGENT ?? "1DIFF/0.1 (+https://replay-lab-phi.vercel.app; github.com/Papitiery-lab/replay-lab)";

type QueryPage = {
  title: string;
  missing?: boolean;
  revisions?: { timestamp: string; slots: { main: { content: string } } }[];
};

/**
 * The wiki covers every Age of Empires game: AoE IV articles are either
 * "Name (Age of Empires IV)" or plain "Name" when the name is unique to AoE IV.
 * Returns null when no AoE IV article is found (the page then shows the game data only).
 */
export async function getFandomPage(name: string): Promise<FandomPage | null> {
  "use cache: remote";
  cacheLife("days");
  const titles = [`${name} (Age of Empires IV)`, name];
  const q = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "revisions",
    rvprop: "content|timestamp",
    rvslots: "main",
    titles: titles.join("|"),
  });
  try {
    const res = await fetch(`${API}?${q}`, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok) return null;
    const pages = ((await res.json()) as { query?: { pages?: QueryPage[] } }).query?.pages ?? [];
    const page = pages.find((p) => !p.missing && /Infobox AoE4/i.test(p.revisions?.[0]?.slots.main.content ?? ""));
    const rev = page?.revisions?.[0];
    return page && rev ? extract(page.title, rev.slots.main.content, rev.timestamp) : null;
  } catch {
    // The wiki is a complement: never break the page if it is down.
    return null;
  }
}
