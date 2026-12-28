import type { Messages } from "next-intl";
import type { GameLink, GameNav, GameTab } from "./game-tabs";
import { AOE4_NAV } from "@/games/aoe4/nav";

type NavKey = keyof Messages["Nav"];

/** Turns the label and description keys of a game's tabs ("home", "tierListDesc"…) into the visitor's language. */
export function localizeNav(nav: GameNav, t: (key: NavKey) => string): GameNav {
  const tr = (label: string) => t(label as NavKey);
  return {
    ...nav,
    tabs: nav.tabs.map((tab) => ({
      ...tab,
      label: tr(tab.label),
      links: tab.links?.map((l) => ({ ...l, label: tr(l.label), desc: l.desc && tr(l.desc), group: l.group && tr(l.group) })),
    })),
  };
}

/**
 * Every game orders its tabs and lines like AoE IV (Martin, 11/12). What a game does not have is simply not shown:
 * no greyed placeholder, no "Bientôt" (Martin, 23/12). The game's own pages keep their order inside each tab, after the
 * lines they fill (a line fills AoE IV's one of the same label, or `as`).
 */
export function completeNav(nav: GameNav): GameNav {
  const tabs: GameTab[] = [];
  for (const model of AOE4_NAV.tabs) {
    const own = nav.tabs.find((t) => (t.as ?? t.label) === model.label);
    if (!own) continue;
    if (!model.links) {
      tabs.push(own);
      continue;
    }
    const ownLinks = own.links ?? [];
    const used = new Set<GameLink>();
    const links: GameLink[] = [];
    for (const m of model.links) {
      if (nav.hide?.includes(m.label)) continue;
      const hit = ownLinks.find((l) => !used.has(l) && (l.as ?? l.label) === m.label);
      if (hit) {
        used.add(hit);
        links.push(hit);
      }
    }
    for (const l of ownLinks) if (!used.has(l)) links.push(l);
    tabs.push({ ...own, links });
  }
  return { ...nav, tabs };
}
