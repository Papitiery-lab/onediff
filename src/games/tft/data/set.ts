import type { Lang } from "@/i18n/format";
import setFr from "./set.fr.json";
import setEn from "./set.en.json";

// Champions' traits, abilities and stats of the current set, from CommunityDragon (scripts/tft-cdragon.mjs).
// CommunityDragon lags a few days behind Data Dragon after a new set: until it has the set, both files are { set: null }
// and the pages show what Data Dragon gives. A file for another set is never used.

export type ChampionDetail = {
  cost: number;
  traits: string[];
  ability: { name: string; desc: string; variables: { name: string; value: (number | undefined)[] }[] } | null;
  stats: { hp?: number; mana?: number; initialMana?: number; armor?: number; magicResist?: number; damage?: number; attackSpeed?: number; range?: number; critChance?: number } | null;
};
export type TraitInfo = { desc: string; tiers: number[] };

type SetFile = {
  set: number | null;
  champions?: { name: string; cost: number; traits: string[]; ability: ChampionDetail["ability"]; stats: ChampionDetail["stats"] }[];
  traits?: { name: string; desc: string; tiers: number[] }[];
};

export function setFile(lang: Lang, set: number | null): { champions: Record<string, ChampionDetail>; traits: Record<string, TraitInfo> } {
  const f = (lang === "en" ? setEn : setFr) as SetFile;
  if (!set || f.set !== set) return { champions: {}, traits: {} };
  return {
    champions: Object.fromEntries((f.champions ?? []).map((c) => [c.name, { cost: c.cost, traits: c.traits, ability: c.ability, stats: c.stats }])),
    traits: Object.fromEntries((f.traits ?? []).map((t) => [t.name, { desc: t.desc, tiers: t.tiers }])),
  };
}
