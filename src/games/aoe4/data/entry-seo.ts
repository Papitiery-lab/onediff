import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "./civs";
import type { Costs, Entry, Kind } from "./catalog";

/**
 * Title and description of an encyclopedia sheet for search results. Search Console (16/12): the
 * sheets show on page 1 but almost nobody clicks, because every snippet read the same. Each now
 * leads with the sheet's own figures (cost, hit points) and, for a fighting unit, what it beats
 * and what beats it: the answer people search for.
 */
type Lang = "fr" | "en";
export type Fights = { beats: { name: string }[]; loses: { name: string }[] } | null;

const MAX_DESCRIPTION = 155;
const RES: Record<Lang, Record<"food" | "wood" | "gold" | "stone" | "oliveoil", string>> = {
  fr: { food: "nourriture", wood: "bois", gold: "or", stone: "pierre", oliveoil: "huile" },
  en: { food: "food", wood: "wood", gold: "gold", stone: "stone", oliveoil: "olive oil" },
};

export function costText(c: Costs | undefined, lang: Lang): string | null {
  if (!c) return null;
  const parts = (["food", "wood", "gold", "stone", "oliveoil"] as const).filter((k) => (c[k] ?? 0) > 0).map((k) => `${c[k]} ${RES[lang][k]}`);
  return parts.length ? parts.join(lang === "en" ? " + " : " + ") : null;
}

/** "les 22 civs", "4 civs" or "unique aux Mongols". */
export function civText(civs: string[], lang: Lang): string {
  const total = Object.keys(DATA_CIVS).length;
  if (civs.length >= total) return lang === "en" ? `all ${total} civs` : `les ${total} civs`;
  if (civs.length === 1) {
    const name = civLabel(DATA_CIVS[civs[0]] ?? civs[0], lang);
    return lang === "en" ? `unique to ${name}` : `unique : ${name}`;
  }
  return `${civs.length} civs`;
}

/** Cut at a word under `max` characters, with an ellipsis. */
export function clip(s: string, max = MAX_DESCRIPTION): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[\s,.;:]+$/, "")}…`;
}

const firstSentence = (s?: string) => (s ? (s.replace(/\s+/g, " ").match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim() : "");
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const list = (xs: { name: string }[], lang: Lang) => xs.slice(0, 2).map((x) => x.name).join(lang === "en" ? " and " : " et ");

export function entrySeo(kind: Kind, e: Entry, name: string, lang: Lang, fights: Fights = null): { title: string; description: string } {
  const en = lang === "en";
  const first = e.stages[0];
  const cost = costText(first?.costs, lang);
  const hp = first?.hitpoints ? (en ? `${first.hitpoints} HP` : `${first.hitpoints} PV`) : null;
  const head = [cost, hp].filter(Boolean).join(", ");
  const civs = civText(e.civs, lang);
  if (kind === "unites") {
    const vs: string[] = [];
    if (fights?.beats.length) vs.push(en ? `strong against ${list(fights.beats, lang)}` : `fort contre ${list(fights.beats, lang)}`);
    if (fights?.loses.length) vs.push(en ? `countered by ${list(fights.loses, lang)}` : `contré par ${list(fights.loses, lang)}`);
    const fightText = vs.length ? `${cap(vs.join(", "))}. ` : "";
    return {
      title: en ? `${name} AoE IV: counters, cost & stats` : `${name} AoE IV : contres, coût et stats`,
      description: clip(`${name}${head ? ` (${head})` : ""}${en ? ": " : " : "}${fightText}${en ? `Stats by age, upgrades, ${civs}.` : `Stats par âge, améliorations, ${civs}.`}`),
    };
  }
  const what = firstSentence(e.description);
  if (kind === "batiments") {
    return {
      title: en ? `${name} AoE IV: cost, role & civs` : `${name} AoE IV : coût, rôle et civs`,
      description: clip(`${name}${head ? ` (${head})` : ""}${en ? ": " : " : "}${what ? `${what} ` : ""}${en ? `For ${civs}.` : `Pour ${civs}.`}`),
    };
  }
  return {
    title: en ? `${name} AoE IV: effect, cost & civs` : `${name} AoE IV : effet, coût et civs`,
    description: clip(`${name}${head ? ` (${head})` : ""}${en ? ": " : " : "}${what ? `${what} ` : ""}${en ? `For ${civs}.` : `Pour ${civs}.`}`),
  };
}
