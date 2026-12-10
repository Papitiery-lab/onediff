import type { Messages } from "next-intl";
import type { GameNav } from "./game-tabs";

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
