/**
 * Dawn of War IV codex: the shape of the hand-entered encyclopedia (units, commanders, buildings).
 * Every number comes from a named creator or from the studio and is dated: `ver` says which game version the
 * numbers describe, and anything a source contradicts or only guessed is listed in `unc` and shown with a "?".
 */
export type Bilingual = { fr: string; en: string };
export type FactionId = "sm" | "ork" | "nec" | "adm";
export type Tier = "S" | "A" | "B" | "C" | "D";
/** "beta": numbers of the closed beta / early access, may have changed. "1.0.5": checked after the patch of 4 December. */
export type Version = "beta" | "1.0.5";
export type RoleId = "line" | "melee" | "ranged" | "harass" | "armor" | "support" | "ultimate";
export type BuildingKind = "hq" | "production" | "economy" | "defense" | "tech";
export type Stat = "hp" | "armor" | "cost";

export type Cost = {
  /** Requisition, Power, Dominion (Necrons) and upkeep (per minute, the drain of a big army). */
  req?: number;
  power?: number;
  dominion?: number;
  upkeep?: number;
  /** Orks only: the Waaagh! points a unit or building also costs. */
  waaagh?: number;
  /** Population (what the unit takes of the army cap). */
  pop?: number;
  /** Command points (stratagems and commander calls). */
  cp?: number;
  note?: Bilingual;
};
export type Weapon = { name: string; kind: "ranged" | "melee"; fr: string; en: string };
/** A counter is either the id of another entry or a free sentence. */
export type Ref = string | Bilingual;
export type Opinion = { by: string; v: Version; fr: string; en: string };

type Base = {
  id: string;
  faction: FactionId;
  name: string;
  /** Short label of the role, in both languages. */
  label: Bilingual;
  tier?: Tier;
  hp?: string;
  armor?: string;
  cost?: Cost;
  opinions: Opinion[];
  /** Game version of the numbers, and the day they were written down. */
  ver: Version;
  date: string;
  /** Numbers that sources contradict or only estimate. */
  unc?: Stat[];
  /** Other names the sources use for it (searchable). */
  aka?: string[];
  /** Figures read on metabot.gg: when present, the page shows the credit with a link. */
  mb?: { cls: string; build?: number; dpsRanged?: number; dpsMelee?: number; invuln?: number; units?: string; armed?: boolean };
};
export type Unit = Base & {
  kind: "unit";
  role: RoleId;
  /** Id of the building that produces it, or "commander" / "hq" when it comes from the headquarters. */
  building: string;
  squad?: string;
  weapons: Weapon[];
  strong: Ref[];
  weak: Ref[];
};
export type Commander = Base & {
  kind: "commander";
  invuln?: string;
  weapons: Weapon[];
  gear: Bilingual[];
  stratagem: Bilingual;
  strong: Ref[];
  weak: Ref[];
};
export type Building = Base & {
  kind: "building";
  bk: BuildingKind;
  /** What it needs before it can be built (tech level, network strength...). */
  requires?: Bilingual;
  produces: string[];
  researches: Bilingual[];
};
export type Entry = Unit | Commander | Building;

export const L = (fr: string, en: string): Bilingual => ({ fr, en });
export const DATE = "2026-12-10";
/** An opinion: creator, version of the game it describes, French, English. */
export const o = (by: string, v: Version, fr: string, en: string): Opinion => ({ by, v, fr, en });
export const w = (name: string, kind: Weapon["kind"], fr: string, en: string): Weapon => ({ name, kind, fr, en });

type Fill<T> = Omit<T, "kind" | "date" | "ver" | "faction"> & { ver?: Version };
/** Builders: every entry is dated and, unless said otherwise, written from the beta numbers. */
export const unit = (faction: FactionId, x: Fill<Unit>): Unit => ({ kind: "unit", faction, date: DATE, ver: "beta", ...x });
export const commander = (faction: FactionId, x: Fill<Commander>): Commander => ({ kind: "commander", faction, date: DATE, ver: "beta", ...x });
export const building = (faction: FactionId, x: Fill<Building>): Building => ({ kind: "building", faction, date: DATE, ver: "beta", ...x });
