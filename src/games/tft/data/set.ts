import type { Lang } from "@/i18n/format";
import setFr from "./set.fr.json";
import setEn from "./set.en.json";
import wiki from "./set.wiki.json";
import wikiFr from "./set.wiki.fr.json";
import { hashText } from "./hash";

// Champions' traits, abilities and stats of the current set. Two sources, the first one that has the set wins:
// 1. CommunityDragon (scripts/tft-cdragon.mjs), in French and English, a few days after a set starts;
// 2. the official League of Legends wiki (scripts/tft-wiki.mjs, CC BY-SA 3.0), English text only, available from day one.
// A file for another set is never used.

export type ChampionDetail = {
  cost: number;
  traits: string[];
  ability: { name: string; desc: string; /** English text, read by the simulation. */ descEn?: string; variables: { name: string; value: (number | undefined)[] }[] } | null;
  stats: { hp?: number; mana?: number; initialMana?: number; armor?: number; magicResist?: number; damage?: number; attackSpeed?: number; range?: number; critChance?: number } | null;
};
export type TraitInfo = { desc: string; tiers: number[]; /** English name and texts, which the simulation reads its numbers from. */ key?: string; descEn?: string; levelsEn?: Record<string, string>; /** Text of each tier ("2": "+250 health"), when known. */ levels?: Record<string, string>; kind?: string };

type SetFile = {
  set: number | null;
  champions?: { name: string; cost: number; traits: string[]; ability: ChampionDetail["ability"]; stats: ChampionDetail["stats"] }[];
  traits?: { name: string; desc: string; tiers: number[]; levels?: Record<string, string>; kind?: string }[];
};

/** English name → name in the visitor's language, built from Data Dragon (same ids in every language). */
export type NameMap = { champions: Record<string, string>; traits: Record<string, string> };

export type SetDetails = { champions: Record<string, ChampionDetail>; traits: Record<string, TraitInfo>; source: "communitydragon" | "wiki" | null };

export function setFile(lang: Lang, set: number | null, names?: NameMap): SetDetails {
  const f = (lang === "en" ? setEn : setFr) as SetFile;
  if (set && f.set === set) {
    return {
      champions: Object.fromEntries((f.champions ?? []).map((c) => [c.name, { cost: c.cost, traits: c.traits, ability: c.ability, stats: c.stats }])),
      traits: Object.fromEntries((f.traits ?? []).map((t) => [t.name, { desc: t.desc, tiers: t.tiers }])),
      source: "communitydragon",
    };
  }
  const w = wiki as unknown as SetFile;
  if (!set || w.set !== set) return { champions: {}, traits: {}, source: null };
  // French texts are kept by the fingerprint of the English text they translate: when the wiki changes a text, it shows in English
  // until its translation is redone.
  const fr = (text: string) => (lang === "fr" ? (wikiFr as Record<string, string>)[hashText(text)] ?? text : text);
  const tr = (n: string) => names?.traits[n.toLowerCase()] ?? n;
  const ch = (n: string) => names?.champions[n.toLowerCase()] ?? n;
  return {
    champions: Object.fromEntries(
      (w.champions ?? []).map((c) => [ch(c.name), { cost: c.cost, traits: c.traits.filter(Boolean).map(tr), ability: c.ability ? { ...c.ability, desc: fr(c.ability.desc), descEn: c.ability.desc } : null, stats: c.stats }]),
    ),
    traits: Object.fromEntries((w.traits ?? []).map((t) => [tr(t.name), { key: t.name, descEn: t.desc, levelsEn: t.levels, desc: fr(t.desc), tiers: t.tiers, levels: t.levels && Object.fromEntries(Object.entries(t.levels).map(([n, v]) => [n, fr(v)])), kind: t.kind }])),
    source: "wiki",
  };
}
