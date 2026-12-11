import { CLASS_ICON_IDS, SPEC_ICON_IDS } from "@/games/wow/icon-ids";

/**
 * Fallback icons for the 40 specializations: the public Blizzard icon CDN, used when the Blizzard media API did not answer
 * (it is key-bound and rate-limited, and a partial answer used to leave empty squares).
 * Keys are "Class|Spec" in English, like the names Raider.io and the Blizzard API give.
 */
export const SPEC_ICON_FILES: Record<string, string> = {
  "Death Knight|Blood": "spell_deathknight_bloodpresence",
  "Death Knight|Frost": "spell_deathknight_frostpresence",
  "Death Knight|Unholy": "spell_deathknight_unholypresence",
  "Demon Hunter|Havoc": "ability_demonhunter_specdps",
  "Demon Hunter|Vengeance": "ability_demonhunter_spectank",
  "Druid|Balance": "spell_nature_starfall",
  "Druid|Feral": "ability_druid_catform",
  "Druid|Guardian": "ability_racial_bearform",
  "Druid|Restoration": "spell_nature_healingtouch",
  "Evoker|Devastation": "classicon_evoker_devastation",
  "Evoker|Preservation": "classicon_evoker_preservation",
  "Evoker|Augmentation": "classicon_evoker_augmentation",
  "Hunter|Beast Mastery": "ability_hunter_bestialdiscipline",
  "Hunter|Marksmanship": "ability_hunter_focusedaim",
  "Hunter|Survival": "ability_hunter_camouflage",
  "Mage|Arcane": "spell_holy_magicalsentry",
  "Mage|Fire": "spell_fire_firebolt02",
  "Mage|Frost": "spell_frost_frostbolt02",
  "Monk|Brewmaster": "spell_monk_brewmaster_spec",
  "Monk|Mistweaver": "spell_monk_mistweaver_spec",
  "Monk|Windwalker": "spell_monk_windwalker_spec",
  "Paladin|Holy": "spell_holy_holybolt",
  "Paladin|Protection": "ability_paladin_shieldofthetemplar",
  "Paladin|Retribution": "spell_holy_auraoflight",
  "Priest|Discipline": "spell_holy_powerwordshield",
  "Priest|Holy": "spell_holy_guardianspirit",
  "Priest|Shadow": "spell_shadow_shadowwordpain",
  "Rogue|Assassination": "ability_rogue_eviscerate",
  "Rogue|Outlaw": "ability_rogue_waylay",
  "Rogue|Subtlety": "ability_stealth",
  "Shaman|Elemental": "spell_nature_lightning",
  "Shaman|Enhancement": "spell_shaman_improvedstormstrike",
  "Shaman|Restoration": "spell_nature_magicimmunity",
  "Warlock|Affliction": "spell_shadow_deathcoil",
  "Warlock|Demonology": "spell_shadow_metamorphosis",
  "Warlock|Destruction": "spell_shadow_rainoffire",
  "Warrior|Arms": "ability_warrior_savageblow",
  "Warrior|Fury": "ability_warrior_innerrage",
  "Warrior|Protection": "ability_warrior_defensivestance",
};

const CDN = "https://render.worldofwarcraft.com/us/icons/56";
/** The icon of a spec on the public CDN: its known file name, else its file id read from Blizzard once (icon-ids.ts), so no spec is ever without one. */
export const specIconUrl = (cls: string, spec: string): string | null => {
  const f = SPEC_ICON_FILES[`${cls}|${spec}`];
  if (f) return `${CDN}/${f}.jpg`;
  const id = SPEC_ICON_IDS[`${cls}|${spec}`];
  return id ? `${CDN}/${id}.jpg` : null;
};
/** The icon of a class on the public CDN, from its file id (icon-ids.ts). */
export const classIconUrl = (cls: string): string | null => {
  const id = CLASS_ICON_IDS[cls];
  return id ? `${CDN}/${id}.jpg` : null;
};

/** Two-letter label for the fallback badge: "Fire" -> "Fi", "Beast Mastery" -> "BM". Pure. */
export function initials(spec: string | null | undefined, cls: string): string {
  const words = (spec || cls).split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? "?").slice(0, 2).replace(/^./, (c) => c.toUpperCase());
}
