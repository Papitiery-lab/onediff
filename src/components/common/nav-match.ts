import type { GameLink, GameNav, GameTab } from "./game-tabs";

const bare = (href: string) => href.split("#")[0];
const inPath = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** The id right after a tab's `mine` prefix, if the path has one. */
export const profileIn = (path: string, prefix?: string) => (prefix && path.startsWith(prefix) ? path.slice(prefix.length).split("/")[0] : undefined);

export function activeTab(nav: GameNav, path: string, mine: Set<string>): GameTab | undefined {
  return nav.tabs.find((t) => {
    if (t.exact) return path === t.href;
    if (t.except?.some((h) => path.startsWith(`${h}/`))) return false;
    const id = profileIn(path, t.mine);
    if (id && mine.has(id)) return true;
    return [t.href, ...(t.also ?? []), ...(t.links ?? []).flatMap((l) => [bare(l.href), ...(l.match ?? [])])].some((h) => inPath(path, h));
  });
}

/** The page of the tab the visitor is on: the longest prefix wins (a pro's sheet is under the tournaments). */
export function activeLink(tab: GameTab | undefined, path: string) {
  let best: { l: GameLink; n: number } | undefined;
  for (const l of tab?.links ?? [])
    for (const h of [bare(l.href), ...(l.match ?? [])]) if (inPath(path, h) && h.length > (best?.n ?? 0)) best = { l, n: h.length };
  return best?.l ?? (tab?.links && path === tab.href ? tab.links[0] : undefined);
}
