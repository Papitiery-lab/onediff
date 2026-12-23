/**
 * Pure model of the WoW Forever auction house page: which Blizzard house a player means, how items are sorted into categories
 * (item class + subclass + slot, the way the game's own auction house does), and the filters/sorts of the table.
 */
export type Lang = "fr" | "en";
type Bi = { fr: string; en: string };

/**
 * The 15 houses Blizzard lists are 3 houses (Alliance, Horde, Blackwater = the neutral one) for each of 5 server types.
 * Mapping published by the community on the Blizzard API forum (ids 110-125; 122 unused); the Hardcore set (112, 115, 118) is empty.
 */
export type Camp = "alliance" | "horde" | "neutral";
export type Mode = "normal" | "pvp" | "rp" | "rppvp";
export const CAMPS: Camp[] = ["alliance", "horde", "neutral"];
export const MODES: Mode[] = ["normal", "pvp", "rp", "rppvp"];
const HOUSES: Record<Mode, Record<Camp, number>> = {
  pvp: { alliance: 110, horde: 113, neutral: 116 },
  normal: { alliance: 111, horde: 114, neutral: 117 },
  rp: { alliance: 119, horde: 120, neutral: 121 },
  rppvp: { alliance: 123, horde: 124, neutral: 125 },
};
export const houseId = (camp: Camp, mode: Mode): number => HOUSES[mode][camp];
export const parseCamp = (v: string): Camp => (CAMPS as string[]).includes(v) ? (v as Camp) : "alliance";
export const parseMode = (v: string): Mode => ((MODES as string[]).includes(v) ? (v as Mode) : "normal");
export const CAMP_LABEL: Record<Camp, Bi> = {
  alliance: { fr: "Alliance", en: "Alliance" },
  horde: { fr: "Horde", en: "Horde" },
  neutral: { fr: "Neutre", en: "Neutral" },
};
export const CAMP_CITIES: Record<Camp, Bi> = {
  alliance: { fr: "Hurlevent, Forgefer, Darnassus", en: "Stormwind, Ironforge, Darnassus" },
  horde: { fr: "Orgrimmar, Les Pitons du Tonnerre, Fossoyeuse", en: "Orgrimmar, Thunder Bluff, Undercity" },
  neutral: { fr: "Baie-du-Butin, Gadgetzan, Everlook (ouvert aux deux camps)", en: "Booty Bay, Gadgetzan, Everlook (open to both factions)" },
};
export const MODE_LABEL: Record<Mode, Bi> = {
  normal: { fr: "Normal", en: "Normal" },
  pvp: { fr: "JcJ", en: "PvP" },
  rp: { fr: "Jeu de rôle", en: "Roleplay" },
  rppvp: { fr: "Jeu de rôle JcJ", en: "Roleplay PvP" },
};

/** What the page needs to know about an item to file it. inv = Blizzard inventory type ("HEAD", "ROBE"…), "" when none. */
export type ItemMeta = { cls: number; sub: number; inv: string };

export type Category = { key: string; label: Bi; cls: number[]; subs?: { sub: number[]; key: string; label: Bi }[]; slots?: boolean };
const b = (fr: string, en: string): Bi => ({ fr, en });

export const CATEGORIES: Category[] = [
  {
    key: "weapon",
    label: b("Armes", "Weapons"),
    cls: [2],
    subs: [
      { key: "sword1", sub: [7], label: b("Épées à une main", "One-handed swords") },
      { key: "sword2", sub: [8], label: b("Épées à deux mains", "Two-handed swords") },
      { key: "axe1", sub: [0], label: b("Haches à une main", "One-handed axes") },
      { key: "axe2", sub: [1], label: b("Haches à deux mains", "Two-handed axes") },
      { key: "mace1", sub: [4], label: b("Masses à une main", "One-handed maces") },
      { key: "mace2", sub: [5], label: b("Masses à deux mains", "Two-handed maces") },
      { key: "dagger", sub: [15], label: b("Dagues", "Daggers") },
      { key: "fist", sub: [13], label: b("Armes de pugilat", "Fist weapons") },
      { key: "polearm", sub: [6], label: b("Armes d'hast", "Polearms") },
      { key: "staff", sub: [10], label: b("Bâtons", "Staves") },
      { key: "bow", sub: [2, 18], label: b("Arcs et arbalètes", "Bows and crossbows") },
      { key: "gun", sub: [3], label: b("Armes à feu", "Guns") },
      { key: "wand", sub: [19], label: b("Baguettes", "Wands") },
      { key: "thrown", sub: [16], label: b("Armes de jet", "Thrown") },
      { key: "other", sub: [14, 20], label: b("Divers", "Miscellaneous") },
    ],
  },
  {
    key: "armor",
    label: b("Armures", "Armor"),
    cls: [4],
    slots: true,
    subs: [
      { key: "cloth", sub: [1], label: b("Tissu", "Cloth") },
      { key: "leather", sub: [2], label: b("Cuir", "Leather") },
      { key: "mail", sub: [3], label: b("Mailles", "Mail") },
      { key: "plate", sub: [4], label: b("Plaques", "Plate") },
      { key: "shield", sub: [6], label: b("Boucliers", "Shields") },
      { key: "jewelry", sub: [0], label: b("Bijoux, anneaux, cape, cou", "Trinkets, rings, cloaks, necks") },
      { key: "relic", sub: [7, 8, 9, 10], label: b("Reliques", "Relics") },
    ],
  },
  { key: "container", label: b("Sacs", "Containers"), cls: [1, 11] },
  {
    key: "consumable",
    label: b("Consommables", "Consumables"),
    cls: [0],
    subs: [
      { key: "potion", sub: [1], label: b("Potions", "Potions") },
      { key: "elixir", sub: [2, 3], label: b("Élixirs et flacons", "Elixirs and flasks") },
      { key: "food", sub: [5], label: b("Nourriture et boissons", "Food and drink") },
      { key: "bandage", sub: [7], label: b("Bandages", "Bandages") },
      { key: "scroll", sub: [4], label: b("Parchemins", "Scrolls") },
      { key: "enhance", sub: [6], label: b("Améliorations d'objet", "Item enhancements") },
      { key: "other", sub: [0, 8], label: b("Autres", "Other") },
    ],
  },
  {
    key: "tradegoods",
    label: b("Matériaux", "Trade goods"),
    cls: [7],
    subs: [
      { key: "cloth", sub: [5], label: b("Tissu", "Cloth") },
      { key: "leather", sub: [6], label: b("Cuir", "Leather") },
      { key: "metal", sub: [7], label: b("Métal et pierre", "Metal and stone") },
      { key: "herb", sub: [9], label: b("Herbes", "Herbs") },
      { key: "cooking", sub: [8], label: b("Viande et cuisine", "Meat and cooking") },
      { key: "enchant", sub: [12], label: b("Enchantement", "Enchanting") },
      { key: "elemental", sub: [10], label: b("Élémentaires", "Elemental") },
      { key: "parts", sub: [1, 2], label: b("Pièces et explosifs", "Parts and explosives") },
      { key: "jewel", sub: [4], label: b("Joaillerie", "Jewelcrafting") },
      { key: "other", sub: [11, 0], label: b("Autres", "Other") },
    ],
  },
  {
    key: "recipe",
    label: b("Recettes", "Recipes"),
    cls: [9],
    subs: [
      { key: "alchemy", sub: [6], label: b("Alchimie", "Alchemy") },
      { key: "blacksmith", sub: [4], label: b("Forge", "Blacksmithing") },
      { key: "enchanting", sub: [8], label: b("Enchantement", "Enchanting") },
      { key: "engineering", sub: [3], label: b("Ingénierie", "Engineering") },
      { key: "leatherwork", sub: [1], label: b("Travail du cuir", "Leatherworking") },
      { key: "tailoring", sub: [2], label: b("Couture", "Tailoring") },
      { key: "cooking", sub: [5], label: b("Cuisine", "Cooking") },
      { key: "firstaid", sub: [7], label: b("Secourisme", "First aid") },
      { key: "other", sub: [0, 9, 10], label: b("Autres", "Other") },
    ],
  },
  { key: "projectile", label: b("Projectiles", "Projectiles"), cls: [6] },
  { key: "misc", label: b("Divers", "Miscellaneous"), cls: [3, 5, 12, 15] },
];

export const SLOTS: { key: string; inv: string[]; label: Bi }[] = [
  { key: "head", inv: ["HEAD"], label: b("Tête", "Head") },
  { key: "shoulder", inv: ["SHOULDER"], label: b("Épaules", "Shoulders") },
  { key: "back", inv: ["CLOAK"], label: b("Dos", "Back") },
  { key: "chest", inv: ["CHEST", "ROBE"], label: b("Torse", "Chest") },
  { key: "wrist", inv: ["WRIST"], label: b("Poignets", "Wrists") },
  { key: "hands", inv: ["HAND"], label: b("Mains", "Hands") },
  { key: "waist", inv: ["WAIST"], label: b("Ceinture", "Waist") },
  { key: "legs", inv: ["LEGS"], label: b("Jambes", "Legs") },
  { key: "feet", inv: ["FEET"], label: b("Pieds", "Feet") },
  { key: "neck", inv: ["NECK"], label: b("Cou", "Neck") },
  { key: "finger", inv: ["FINGER"], label: b("Doigt", "Finger") },
  { key: "trinket", inv: ["TRINKET"], label: b("Bijou", "Trinket") },
];

/** The top category an item belongs to (null when its class is unknown). */
export function categoryOf(m: ItemMeta): Category | null {
  return CATEGORIES.find((c) => c.cls.includes(m.cls)) ?? null;
}

/** Does an item match the picked category / subcategory / slot? Pure. */
export function matches(m: ItemMeta | undefined, f: { cat: string; sub: string; slot: string }): boolean {
  if (!f.cat) return true;
  if (!m) return false;
  const c = CATEGORIES.find((x) => x.key === f.cat);
  if (!c || !c.cls.includes(m.cls)) return false;
  if (f.sub) {
    const s = c.subs?.find((x) => x.key === f.sub);
    if (s && !s.sub.includes(m.sub)) return false;
  }
  if (f.slot && c.slots) {
    const sl = SLOTS.find((x) => x.key === f.slot);
    if (sl && !sl.inv.includes(m.inv)) return false;
  }
  return true;
}

/** Items per category key and per "category/sub" key, for the numbers beside the filters. */
export function countCategories(metas: Iterable<ItemMeta>): Map<string, number> {
  const out = new Map<string, number>();
  const bump = (k: string) => out.set(k, (out.get(k) ?? 0) + 1);
  for (const m of metas) {
    const c = categoryOf(m);
    if (!c) continue;
    bump(c.key);
    const s = c.subs?.find((x) => x.sub.includes(m.sub));
    if (s) bump(`${c.key}/${s.key}`);
  }
  return out;
}

export type SortKey = "offres" | "prix";
export type Row = { id: number; min: number; qty: number; listings: number };
export function sortRows<T extends Row>(rows: T[], by: SortKey, dir: "asc" | "desc"): T[] {
  const k = (r: T) => (by === "prix" ? r.min : r.qty);
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b2) => sign * (k(a) - k(b2)) || b2.qty - a.qty);
}

/** Copper to gold / silver / copper parts. */
export function splitMoney(c: number): { g: number; s: number; k: number } {
  return { g: Math.floor(c / 10000), s: Math.floor((c % 10000) / 100), k: c % 100 };
}
