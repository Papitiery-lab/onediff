import raw from "./units.json";
import type { Lang } from "@/i18n/format";

// Units and buildings of the three races, from BurnySc2/sc2-techtree (MIT, https://github.com/BurnySc2/sc2-techtree),
// limited to what exists in ranked 1v1, with the official French names. Times and speeds are converted to the
// "Faster" game speed used on ladder (seconds, distance per second). Base values: upgrades and patches can move them.

export type Sc2Race = "terran" | "protoss" | "zerg";
export const SC2_RACES: Sc2Race[] = ["terran", "protoss", "zerg"];
export const isSc2Race = (v: unknown): v is Sc2Race => typeof v === "string" && (SC2_RACES as string[]).includes(v);

export type Weapon = {
  target: "ground" | "air" | "any";
  damage: number;
  attacks: number;
  range: number;
  cooldown: number;
  bonuses: { against: string; damage: number }[];
};

export type Sc2Entry = {
  id: string;
  key: string;
  race: Sc2Race;
  kind: "unit" | "building";
  fr: string;
  en: string;
  minerals: number;
  gas: number;
  /** Build time in seconds; 0 when it isn't built directly (Archon, Larva, MULE…). */
  time: number;
  /** Supply used; negative for what provides supply. */
  supply: number;
  health: number;
  shield: number;
  armor: number;
  speed: number | null;
  sight: number | null;
  attributes: string[];
  flying: boolean;
  weapons: Weapon[];
};

export const SC2_ENTRIES = raw as Sc2Entry[];

export const entryName = (e: Sc2Entry, lang: Lang) => (lang === "en" ? e.en : e.fr);

export const sc2Entry = (id: string) => SC2_ENTRIES.find((e) => e.id === id) ?? null;

export const entriesOf = (race: Sc2Race, kind: Sc2Entry["kind"]) => SC2_ENTRIES.filter((e) => e.race === race && e.kind === kind);

/** Damage per second of a weapon at Faster speed, bonus included when given. */
export const dps = (w: Weapon, bonus = 0) => (w.cooldown > 0 ? ((w.damage + bonus) * w.attacks) / w.cooldown : 0);
