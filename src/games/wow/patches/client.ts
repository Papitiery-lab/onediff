import { cacheLife } from "next/cache";
import { mergeFrench, parsePost, type PatchDay } from "./parse";

// Blizzard's official WoW news (worldofwarcraft.blizzard.com): the posts tagged "update notes" are the patch notes, the class tuning
// and the hotfix lists. The news list is read from its own pages (no key, same pages as the visitors'), and the post bodies from
// their own address. Each answer is cached for hours; nothing here is written to a database. WoW Forever has its own posts.
const BASE = "https://worldofwarcraft.blizzard.com";
const USER_AGENT = process.env.FANDOM_USER_AGENT ?? "1DIFF/0.1 (+https://onediff.app; github.com/Papitiery-lab/onediff)";
const LIST_PAGES = 12;

export type PostRef = { id: number; title: string; slug: string; game: "retail" | "forever"; url: string };
export type Post = PostRef & { /** ISO date of the publication, for the posts whose days carry no date of their own. */ date: string | null; /** true when Blizzard's French post was read too. */ french: boolean; days: PatchDay[] };

async function get(path: string): Promise<string> {
  const res = await fetch(`${BASE}${path}`, { headers: { "User-Agent": USER_AGENT, Accept: "text/html" } });
  if (!res.ok) throw new Error(`Blizzard news ${res.status} on ${path}`);
  return res.text();
}

/** The "update notes" posts of the first pages of the news list, newest first. Pure: the HTML of one list page in, the posts out. */
export function parseNewsList(html: string): PostRef[] {
  const i = html.indexOf('"blogList":{"blogs":[');
  if (i < 0) return [];
  const seg = html.slice(i, i + 120000);
  const out: PostRef[] = [];
  const re = /\{"title":"((?:[^"\\]|\\.)*)","id":(\d+),"slug":"([^"]+)","url":"[^"]+","author":"[^"]*","description":"(?:[^"\\]|\\.)*","category":(?:null|"[^"]*"),"tags":\[([^\]]*)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(seg))) {
    const title = JSON.parse(`"${m[1]}"`) as string;
    if (!/update notes|patch notes/i.test(m[4])) continue;
    const id = Number(m[2]);
    out.push({ id, title, slug: m[3], game: /forever/i.test(title) || /forever/i.test(m[3]) ? "forever" : "retail", url: `${BASE}/en-us/news/${id}` });
  }
  return out;
}

/** The official update-notes posts of one game, newest first. */
export async function getPostList(game: "retail" | "forever"): Promise<PostRef[]> {
  "use cache: remote";
  try {
    const pages = await Promise.all(Array.from({ length: LIST_PAGES }, (_, i) => get(`/en-us/news?page=${i + 1}`).catch(() => "")));
    const seen = new Set<number>();
    const list = pages.flatMap(parseNewsList).filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
    const mine = list.filter((p) => p.game === game);
    if (mine.length) cacheLife("hours");
    else cacheLife("minutes");
    return mine;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return [];
  }
}

const body = (html: string): string | null => {
  const i = html.indexOf('<div id="blog">');
  if (i < 0) return null;
  const end = html.indexOf("</div></div></div>", i);
  return html.slice(i, end < 0 ? undefined : end);
};

/** One post read into days, in English with Blizzard's French wording on the lines where both posts have the same shape. Cached for hours (Blizzard edits a hotfix list for a few days). */
export async function getPost(ref: PostRef): Promise<Post | null> {
  "use cache: remote";
  try {
    const [en, fr] = await Promise.all([get(`/en-us/news/${ref.id}`), get(`/fr-fr/news/${ref.id}`).catch(() => "")]);
    const enBody = body(en);
    if (!enBody) throw new Error(`Blizzard news: no body in ${ref.id}`);
    const date = /"datePublished":"(\d{4}-\d{2}-\d{2})/.exec(en)?.[1] ?? null;
    let days = parsePost(enBody);
    const frBody = fr ? body(fr) : null;
    if (frBody) days = mergeFrench(days, parsePost(frBody));
    days = days.map((d) => (d.date ? d : { ...d, date }));
    if (days.length) cacheLife("hours");
    else cacheLife("minutes");
    return { ...ref, date, french: !!frBody, days };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
