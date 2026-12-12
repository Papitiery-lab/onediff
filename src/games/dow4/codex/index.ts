import { ADM_BUILDINGS, ADM_COMMANDERS, ADM_UNITS } from "./adm";
import { NEC_BUILDINGS, NEC_COMMANDERS, NEC_UNITS } from "./nec";
import { ORK_BUILDINGS, ORK_COMMANDERS, ORK_UNITS } from "./ork";
import { SM_BUILDINGS, SM_COMMANDERS, SM_UNITS } from "./sm";
import { withMetabot } from "./apply-metabot";
import type { Building, BuildingKind, Commander, Entry, FactionId, RoleId, Unit } from "./types";

export * from "./types";
export { METABOT_BUILD, METABOT_DATE, METABOT_URL } from "./metabot";

export const UNIT_LIST: Unit[] = [...SM_UNITS, ...ORK_UNITS, ...NEC_UNITS, ...ADM_UNITS].map(withMetabot);
export const COMMANDER_LIST: Commander[] = [...SM_COMMANDERS, ...ORK_COMMANDERS, ...NEC_COMMANDERS, ...ADM_COMMANDERS].map(withMetabot);
export const BUILDING_LIST: Building[] = [...SM_BUILDINGS, ...ORK_BUILDINGS, ...NEC_BUILDINGS, ...ADM_BUILDINGS].map(withMetabot);
export const ALL_ENTRIES: Entry[] = [...UNIT_LIST, ...COMMANDER_LIST, ...BUILDING_LIST];

export const BY_ID = new Map<string, Entry>(ALL_ENTRIES.map((e) => [e.id, e]));
export const KIND_SLUG = { unit: "unite", commander: "commandant", building: "batiment" } as const;
export type KindSlug = (typeof KIND_SLUG)[keyof typeof KIND_SLUG];
export const SLUG_KIND: Record<string, Entry["kind"]> = { unite: "unit", commandant: "commander", batiment: "building" };

export const entryHref = (e: Entry) => `/dow4/encyclopedie/${KIND_SLUG[e.kind]}/${e.id}`;
export const entryById = (id: string, kind?: Entry["kind"]) => {
  const e = BY_ID.get(id);
  return e && (!kind || e.kind === kind) ? e : undefined;
};

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Finds an entry from a name as a tier list or a creator writes it (name or another name the sources use). */
export const entryByName = (name: string, faction?: FactionId) => {
  const n = fold(name);
  return ALL_ENTRIES.find((e) => (!faction || e.faction === faction) && (fold(e.name) === n || e.aka?.some((a) => fold(a) === n)));
};

export const ROLES: RoleId[] = ["line", "melee", "ranged", "harass", "armor", "support", "ultimate"];
export const BUILDING_KINDS: BuildingKind[] = ["hq", "production", "economy", "defense", "tech"];

/** Cost brackets compare what a unit costs in its main currency: Dominion for the Necrons, Requisition for the others. */
export type CostBracket = "low" | "mid" | "high" | "unknown";
export const COST_BRACKETS: CostBracket[] = ["low", "mid", "high", "unknown"];
export const mainCost = (e: Entry): { value: number; unit: "R" | "D" } | undefined => {
  if (!e.cost) return undefined;
  if (e.faction === "nec") return e.cost.dominion != null ? { value: e.cost.dominion, unit: "D" } : undefined;
  return e.cost.req != null ? { value: e.cost.req, unit: "R" } : undefined;
};
export const costBracket = (e: Entry): CostBracket => {
  const c = mainCost(e);
  if (!c) return "unknown";
  const [lo, hi] = c.unit === "D" ? [30, 60] : [200, 400];
  return c.value <= lo ? "low" : c.value <= hi ? "mid" : "high";
};

export const unitsOf = (f: FactionId) => UNIT_LIST.filter((u) => u.faction === f);
export const commandersOf = (f: FactionId) => COMMANDER_LIST.filter((u) => u.faction === f);
export const buildingsOf = (f: FactionId) => BUILDING_LIST.filter((u) => u.faction === f);
export const producedBy = (b: Building) => b.produces.map((id) => BY_ID.get(id)).filter((e): e is Unit | Commander => !!e && e.kind !== "building");
export const madeIn = (u: Unit) => BY_ID.get(u.building);

/** Sources are written in French; these are the few that need another spelling in English. */
const SOURCE_EN: Record<string, string> = {
  "Revue de toutes les unités": "All-units review",
  "Revue complète de la faction": "Full faction overview",
  "Partie classée SM vs Mechanicus": "Ranked SM vs Mechanicus game",
  "Joueur top 3 mondial": "Top-3 world player",
  "Patch 1.0.5": "Patch 1.0.5 notes",
};
export const sourceLabel = (by: string, lang: "fr" | "en") => (lang === "en" ? (SOURCE_EN[by] ?? by) : by);
