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
/** The raid top of a spec: Warcraft Logs writes class and spec names without spaces. */
export const raidHref = (cls: string, spec: string) => `/wow/guides/builds?${new URLSearchParams({ classe: cls.replace(/\s+/g, ""), spec: spec.replace(/\s+/g, "") })}`;
export const specSlug = (spec: string) => spec.toLowerCase().replace(/\s+/g, "-");
export const specFromSlug = (cls: string, slug: string): string | null => CLASS_SPECS[cls]?.find((s) => specSlug(s) === slug) ?? null;
/** The page between a spec and its two worlds: Mythic+ (PvE) or PvP. Nothing is fetched there. */
export const specHref = (cls: string, spec: string) => `/wow/classe/${classSlug(cls)}/${specSlug(spec)}`;
export const pvpHref = (cls: string, spec: string, mode = "shuffle") => `/wow/pvp?${new URLSearchParams({ mode, classe: cls, spec })}`;

/** Blizzard's id of each specialization (stable game constants), keyed "Class|Spec" in English: to read a spec's talent tree without an index lookup. */
const SPEC_IDS: Record<string, number> = {
  "Death Knight|Blood": 250, "Death Knight|Frost": 251, "Death Knight|Unholy": 252,
  "Demon Hunter|Havoc": 577, "Demon Hunter|Vengeance": 581, "Demon Hunter|Devourer": 1480,
  "Druid|Balance": 102, "Druid|Feral": 103, "Druid|Guardian": 104, "Druid|Restoration": 105,
  "Evoker|Devastation": 1467, "Evoker|Preservation": 1468, "Evoker|Augmentation": 1473,
  "Hunter|Beast Mastery": 253, "Hunter|Marksmanship": 254, "Hunter|Survival": 255,
  "Mage|Arcane": 62, "Mage|Fire": 63, "Mage|Frost": 64,
  "Monk|Brewmaster": 268, "Monk|Windwalker": 269, "Monk|Mistweaver": 270,
  "Paladin|Holy": 65, "Paladin|Protection": 66, "Paladin|Retribution": 70,
  "Priest|Discipline": 256, "Priest|Holy": 257, "Priest|Shadow": 258,
  "Rogue|Assassination": 259, "Rogue|Outlaw": 260, "Rogue|Subtlety": 261,
  "Shaman|Elemental": 262, "Shaman|Enhancement": 263, "Shaman|Restoration": 264,
  "Warlock|Affliction": 265, "Warlock|Demonology": 266, "Warlock|Destruction": 267,
  "Warrior|Arms": 71, "Warrior|Fury": 72, "Warrior|Protection": 73,
};
/** Every spec id the site knows. */
export const SPEC_ID_LIST: number[] = Object.values(SPEC_IDS);
export const specIdOf = (cls: string, spec: string): number | null => SPEC_IDS[`${cls}|${spec}`] ?? null;

const CLASS_FR: Record<string, string> = {
  "Death Knight": "Chevalier de la mort",
  "Demon Hunter": "Chasseur de démons",
  Druid: "Druide",
  Evoker: "Évocateur",
  Hunter: "Chasseur",
  Mage: "Mage",
  Monk: "Moine",
  Paladin: "Paladin",
  Priest: "Prêtre",
  Rogue: "Voleur",
  Shaman: "Chaman",
  Warlock: "Démoniste",
  Warrior: "Guerrier",
};
/** Class name for display: French on the French site (audit 23/12), the English one elsewhere. Data and links keep the English name. */
export const classLabel = (cls: string, lang: string): string => (lang === "fr" ? CLASS_FR[cls] ?? cls : cls);
const SPEC_FR: Record<string, string> = {
  Blood: "Sang", Frost: "Givre", Unholy: "Impie", Havoc: "Dévastation", Vengeance: "Vengeance", Devourer: "Dévoreur",
  Balance: "Équilibre", Feral: "Farouche", Guardian: "Gardien", Restoration: "Restauration",
  Devastation: "Dévastation", Preservation: "Préservation", Augmentation: "Augmentation",
  "Beast Mastery": "Maîtrise des bêtes", Marksmanship: "Précision", Survival: "Survie",
  Arcane: "Arcanes", Fire: "Feu",
  Brewmaster: "Maître brasseur", Windwalker: "Marche-vent", Mistweaver: "Tisse-brume",
  Holy: "Sacré", Protection: "Protection", Retribution: "Vindicte",
  Discipline: "Discipline", Shadow: "Ombre",
  Assassination: "Assassinat", Outlaw: "Hors-la-loi", Subtlety: "Finesse",
  Elemental: "Élémentaire", Enhancement: "Amélioration",
  Affliction: "Affliction", Demonology: "Démonologie", Destruction: "Destruction",
  Arms: "Armes", Fury: "Fureur", Combat: "Combat",
};
/** Spec name for display: French on the French site, the English one elsewhere. */
export const specLabel = (spec: string, lang: string): string => (lang === "fr" ? SPEC_FR[spec] ?? spec : spec);
const RACE_FR: Record<string, string> = {
  Human: "Humain", Dwarf: "Nain", "Night Elf": "Elfe de la nuit", Gnome: "Gnome", Draenei: "Draeneï", Worgen: "Worgen",
  Pandaren: "Pandaren", Orc: "Orc", Undead: "Mort-vivant", Tauren: "Tauren", Troll: "Troll", "Blood Elf": "Elfe de sang", Goblin: "Gobelin",
  "Void Elf": "Elfe du Vide", "Lightforged Draenei": "Draeneï sancteforge", "Dark Iron Dwarf": "Nain sombrefer", "Kul Tiran": "Kultirassien",
  Mechagnome: "Mécagnome", Nightborne: "Sacrenuit", "Highmountain Tauren": "Tauren de Haut-Roc", "Mag'har Orc": "Orc mag'har",
  "Zandalari Troll": "Troll zandalari", Vulpera: "Vulpérin", Dracthyr: "Dracthyr", Earthen: "Terrestre",
};
/** Race name for display. Raider.io sends it in English; a name that is not in the list (Blizzard already sends the French one) stays as it is. */
export const raceLabel = (race: string, lang: string): string => (lang === "fr" ? RACE_FR[race] ?? race : race);
/** "hyjal" or "ysondre" shown with capitals ("Hyjal", "Aggra (Português)" untouched when already capitalised). */
export const realmLabel = (realm: string): string => realm.replace(/(^|[\s-])(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
