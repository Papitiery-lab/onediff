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
 * Every game shows the same tabs and the same lines as AoE IV (Martin, 11/12): what a game does not have yet is greyed "Bientôt".
 * The game's own pages keep their order inside each tab, after the lines they fill (a line fills AoE IV's one of the same label, or `as`).
 */
export function completeNav(nav: GameNav): GameNav {
  const tabs: GameTab[] = AOE4_NAV.tabs.map((model) => {
    const own = nav.tabs.find((t) => t.label === model.label);
    const ownLinks = own?.links ?? [];
    const used = new Set<GameLink>();
    const links: GameLink[] = (model.links ?? []).filter((m) => !nav.hide?.includes(m.label)).map((m) => {
      const hit = ownLinks.find((l) => !used.has(l) && (l.as ?? l.label) === m.label);
      if (hit) {
        used.add(hit);
        return hit;
      }
      // A greyed line is not a link: the "#" keeps it from ever matching a path.
      return { href: `${own?.href ?? model.href}#soon-${m.label}`, label: m.label, desc: m.desc, soon: true };
    });
    for (const l of ownLinks) if (!used.has(l)) links.push(l);
    if (!model.links) return own ?? { ...model, soon: true };
    // The tab keeps its own page; only the lines it has no page for are greyed.
    if (own) return { ...own, links };
    return { label: model.label, href: `${model.href}#soon`, icon: model.icon, links, soon: true };
  });
  return { ...nav, tabs };
}
