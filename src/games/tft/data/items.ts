import type { Lang } from "@/i18n/format";
import { cleanText, type TftItem } from "./ddragon";
import type { ItemBonus } from "../sim";
import itemsFr from "./items.fr.json";
import itemsEn from "./items.en.json";

// Recipes and descriptions of the items, from CommunityDragon (script: scripts/tft-cdragon.mjs).
// Data Dragon has names and icons only: the two are joined by item name, in the visitor's language.

export type CdItem = { name: string; desc: string; composition: string[]; effects: Record<string, number>; icon: string | null };
export type StatKey = "AP" | "AD" | "AS" | "Armor" | "MagicResist" | "Health" | "CritChance" | "ManaRegen";
export const STAT_KEYS: StatKey[] = ["AP", "AD", "AS", "CritChance", "Armor", "MagicResist", "Health", "ManaRegen"];
export type ItemKind = "component" | "complete" | "radiant" | "emblem" | "other";
export const ITEM_KINDS: ItemKind[] = ["component", "complete", "radiant", "emblem", "other"];

export type TftItemFull = TftItem & {
  kind: ItemKind;
  desc: string;
  /** The two components of a complete item. */
  recipe: { name: string; icon: string; id?: string }[];
  stats: StatKey[];
  /** Numbers the combat simulator uses (attack damage is a share of the base, attack speed a percentage). */
  bonus: ItemBonus;
  /** For a component: the complete items it builds into. */
  buildsInto: { id: string; name: string; icon: string }[];
};

const SCALE: Record<string, Record<Lang, string>> = {
  scaleAP: { fr: "PA", en: "AP" },
  scaleAD: { fr: "DA", en: "AD" },
  scaleHealth: { fr: "PV", en: "HP" },
  scaleArmor: { fr: "armure", en: "armor" },
  scaleMR: { fr: "RM", en: "MR" },
  scaleAS: { fr: "VA", en: "AS" },
  scaleMana: { fr: "mana", en: "mana" },
  scaleCrit: { fr: "critique", en: "crit" },
};

/** "+@AD*100@% de dégâts" with the item's own numbers: plain text, unknown values shown as "?". */
export function describe(desc: string, vars: Record<string, number>, lang: Lang): string {
  const text = desc
    .replace(/%i:(\w+)%/g, (_, k: string) => SCALE[k]?.[lang] ?? "")
    .replace(/@TFTUnitProperty[^@]*@/g, "")
    .replace(/@([\w.]+?)(?:\*(\d+))?@/g, (_, name: string, mult?: string) => {
      const v = vars[name];
      if (v === undefined) return "?";
      const n = v * (mult ? Number(mult) : 1);
      return String(Math.round(n * 100) / 100);
    })
    .replace(/&nbsp;/g, " ");
  return cleanText(text);
}

const isEmblemName = (n: string) => /^(Emblème|Emblem)\b/i.test(n);

export function enrichItems(items: TftItem[], cd: Record<string, CdItem>, lang: Lang): TftItemFull[] {
  const byName = new Map<string, { api: string; item: CdItem }>();
  for (const [api, item] of Object.entries(cd)) {
    const old = byName.get(item.name);
    if (!old || (!old.item.composition.length && item.composition.length)) byName.set(item.name, { api, item });
  }
  const components = new Set(Object.values(cd).flatMap((i) => i.composition));
  const ddByName = new Map(items.map((i) => [i.name, i]));

  const full: TftItemFull[] = items.map((i) => {
    const hit = byName.get(i.name);
    const c = hit?.item;
    const kind: ItemKind = /_Radiant$/.test(i.id)
      ? "radiant"
      : isEmblemName(i.name) || hit?.api.includes("Emblem")
        ? "emblem"
        : c && c.composition.length === 2
          ? "complete"
          : hit && components.has(hit.api)
            ? "component"
            : "other";
    const recipe = (c?.composition ?? []).map((api) => {
      const part = cd[api];
      const dd = part && ddByName.get(part.name);
      return { name: part?.name ?? api, icon: dd?.icon ?? part?.icon ?? "", id: dd?.id };
    });
    const effects = c?.effects ?? {};
    return {
      ...i,
      kind,
      desc: c ? describe(c.desc, effects, lang) : "",
      recipe,
      stats: STAT_KEYS.filter((k) => k in effects),
      bonus: Object.fromEntries(((["AD", "AP", "AS", "Armor", "MagicResist", "Health", "CritChance", "ManaRegen", "BonusDamage", "BonusPercentHP", "StatOmnivamp", "AttackSpeedPerStack"]) as const).filter((k) => typeof effects[k] === "number").map((k) => [k, effects[k]])),
      buildsInto: [],
    };
  });
  const byId = new Map(full.map((i) => [i.id, i]));
  for (const i of full) {
    if (i.kind !== "complete" && i.kind !== "radiant") continue;
    for (const r of i.recipe) {
      const part = r.id ? byId.get(r.id) : undefined;
      if (part && !part.buildsInto.some((b) => b.id === i.id)) part.buildsInto.push({ id: i.id, name: i.name, icon: i.icon });
    }
  }
  return full;
}

/** The item recipes file of a language. */
export const cdItems = (lang: Lang) => (lang === "en" ? itemsEn : itemsFr) as Record<string, CdItem>;
