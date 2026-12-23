/**
 * The nine classes of WoW Forever (a Classic-era game: no Death Knight, Demon Hunter, Evoker or Monk) and the three talent trees of each,
 * which are its "specializations". Sources: the Classic-era talent trees, and Warcraft Logs, which names the Classic specs the same way
 * (Rogue "Combat" rather than retail "Outlaw", Druid has no Guardian: bears are Feral). English names, the ones the icons are keyed by.
 */
export const FOREVER_SPECS: Record<string, string[]> = {
  Druid: ["Balance", "Feral", "Restoration"],
  Hunter: ["Beast Mastery", "Marksmanship", "Survival"],
  Mage: ["Arcane", "Fire", "Frost"],
  Paladin: ["Holy", "Protection", "Retribution"],
  Priest: ["Discipline", "Holy", "Shadow"],
  Rogue: ["Assassination", "Combat", "Subtlety"],
  Shaman: ["Elemental", "Enhancement", "Restoration"],
  Warlock: ["Affliction", "Demonology", "Destruction"],
  Warrior: ["Arms", "Fury", "Protection"],
};
export const FOREVER_CLASSES = Object.keys(FOREVER_SPECS);
export const foreverSpecs = (cls: string): string[] => FOREVER_SPECS[cls] ?? [];
/** Retail spec names that tips and icons may carry, as the Forever spec they stand for (Outlaw is Combat, Guardian is Feral). Pure. */
export const foreverSpecName = (spec: string): string => (spec === "Outlaw" ? "Combat" : spec === "Guardian" ? "Feral" : spec);
/** The icon to draw for a Forever spec: Combat has no icon of its own, Outlaw's stands in. */
export const foreverIconSpec = (spec: string): string => (spec === "Combat" ? "Outlaw" : spec);
/** The way Warcraft Logs spells a spec: no space ("BeastMastery"). */
export const wclSpecName = (spec: string): string => spec.replace(/\s+/g, "");
