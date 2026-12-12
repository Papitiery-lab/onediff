import { METABOT_BUILDINGS, METABOT_DATE, METABOT_UNITS, type MetabotCost } from "./metabot";
import type { Building, Commander, Cost, Entry, Unit } from "./types";

/** "Assault Intercessor Squad" and "Assault Intercessors" are the same unit: compare names without the squad word and the plural. */
const key = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b(squad|maniple|horde|veteran|veterans|robot|robots|tactical)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w))
    .join(" ");

/** Names that differ between our codex and metabot.gg beyond what `key` smooths out. */
const ALIAS = new Map(
  Object.entries({
    "Captain Cyrus": "Captain",
    Armory: "Armoury",
    "Mek Boy": "Mekboy",
    "Storm Boyz": "Stormboyz",
    "Squig Hog Riders": "Squighog Boyz",
    "Deff Koptas": "Deffkoptas",
    "Gun Wagon": "Gunwagon",
    "Sicarian Rust Stalkers": "Sicarian Ruststalkers",
    "Scorpius Disintegrator": "Skorpius Disintegrator",
    "War Boss": "Warboss",
    "Beast Boss": "Beastboss",
    "Squiggosaur Beast Boss": "Beastboss on Squigosaur",
    "Techno-Archeologist": "Technoarcheologist",
    "Auspex Shrine": "Auspex Shrine II",
    "Mega Boss Bunker": "Mega Bossbunka",
    Scrapyard: "Scrap 'Eap",
    "Listenin’ Shack": "Listenin' Shack II",
    "Mek Boyz Shop": "Mekboy Workshop",
    "Tomb Citadel": "Tomb Citadel I",
    "Protocol Relay": "Protocol Relay II",
    Sensorium: "Sensorium II",
  }).map(([a, b]) => [key(a), b]),
);
const canon = (name: string) => key(ALIAS.get(key(name)) ?? name);

const num = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const costOf = (c: MetabotCost, pop?: number): Cost => ({ ...c, ...(pop ? { pop } : {}) });

const BY_KEY = (rows: { faction: string; name: string }[]) => new Map(rows.map((r) => [`${r.faction}:${key(r.name)}`, r]));
const UNITS = BY_KEY(METABOT_UNITS);
const BUILDINGS = BY_KEY(METABOT_BUILDINGS);
const HQ: Record<string, string> = { sm: "Chapter Keep", ork: "Mega Bossbunka", nec: "Tomb Citadel I", adm: "Dominus Forgeshrine" };

/** Puts the numbers read on metabot.gg on an entry (hit points, armour, cost, population, damage per second). */
export function withMetabot<T extends Entry>(e: T): T {
  if (e.kind === "building") {
    const name = e.bk === "hq" && e.name === "Headquarters" ? HQ[e.faction] : e.name;
    const k = canon(name);
    const m = BUILDINGS.get(`${e.faction}:${k}`) as (typeof METABOT_BUILDINGS)[number] | undefined;
    if (!m) return e;
    const b: Building = { ...(e as Building), hp: m.hp.replace("-", " à ").replace(/\d{4,}/g, (d) => num(Number(d))), armor: String(m.armor), cost: Object.keys(m.cost).length ? { ...m.cost } : e.cost, mb: { cls: m.type, units: m.units, armed: m.armed }, ver: "1.0.5", date: METABOT_DATE };
    b.unc = (b.unc ?? []).filter((s) => s !== "hp" && s !== "armor" && s !== "cost");
    return b as T;
  }
  const k = canon(e.name);
  const m = UNITS.get(`${e.faction}:${k}`) as (typeof METABOT_UNITS)[number] | undefined;
  if (!m) return e;
  const out = { ...e, hp: num(m.hp), armor: String(m.armor), cost: costOf(m.cost, m.pop), mb: { cls: m.cls, build: m.build, dpsRanged: m.dpsRanged, dpsMelee: m.dpsMelee, invuln: m.invuln }, ver: "1.0.5", date: METABOT_DATE } as Unit | Commander;
  out.unc = (out.unc ?? []).filter((s) => s !== "hp" && s !== "armor" && s !== "cost");
  return out as T;
}
