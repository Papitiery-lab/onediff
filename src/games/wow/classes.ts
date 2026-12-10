/** The 13 classes and their specializations, in English like Raider.io and Blizzard name them. Pure data used by the class cards and pages. */
export const CLASS_SPECS: Record<string, string[]> = {
  "Death Knight": ["Blood", "Frost", "Unholy"],
  "Demon Hunter": ["Havoc", "Vengeance", "Devourer"],
  Druid: ["Balance", "Feral", "Guardian", "Restoration"],
  Evoker: ["Devastation", "Preservation", "Augmentation"],
  Hunter: ["Beast Mastery", "Marksmanship", "Survival"],
  Mage: ["Arcane", "Fire", "Frost"],
  Monk: ["Brewmaster", "Windwalker", "Mistweaver"],
  Paladin: ["Holy", "Protection", "Retribution"],
  Priest: ["Discipline", "Holy", "Shadow"],
  Rogue: ["Assassination", "Outlaw", "Subtlety"],
  Shaman: ["Elemental", "Enhancement", "Restoration"],
  Warlock: ["Affliction", "Demonology", "Destruction"],
  Warrior: ["Arms", "Fury", "Protection"],
};
export const CLASSES = Object.keys(CLASS_SPECS);
export const classSlug = (cls: string) => cls.toLowerCase().replace(/\s+/g, "-");
export const classFromSlug = (slug: string): string | null => CLASSES.find((c) => classSlug(c) === slug) ?? null;
export const buildHref = (cls: string, spec: string) => `/wow/mythique-plus/builds?${new URLSearchParams({ classe: cls, spec })}`;
export const specSlug = (spec: string) => spec.toLowerCase().replace(/\s+/g, "-");
export const specFromSlug = (cls: string, slug: string): string | null => CLASS_SPECS[cls]?.find((s) => specSlug(s) === slug) ?? null;
/** The page between a spec and its two worlds: Mythic+ (PvE) or PvP. Nothing is fetched there. */
export const specHref = (cls: string, spec: string) => `/wow/classe/${classSlug(cls)}/${specSlug(spec)}`;
export const pvpHref = (cls: string, spec: string, mode = "shuffle") => `/wow/pvp?${new URLSearchParams({ mode, classe: cls, spec })}`;
