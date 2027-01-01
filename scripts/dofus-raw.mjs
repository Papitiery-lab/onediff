// Reads the raw game files that dofusdude publishes with each version (github.com/dofusdude/dofus3-main, release of the game version):
// spells, spell_levels, spell_variants, spell_states, breeds, monsters, items, item_types, recipes, jobs, fr, en (.json).
// The folder holding them comes from DOFUS_RAW. Everything 1DIFF needs beyond the public dofusdude API is read here, offline.
import { readFileSync } from "node:fs";

const RAW = process.env.DOFUS_RAW;
if (!RAW) throw new Error("DOFUS_RAW: the folder holding the raw dofusdude files");
const read = (f) => JSON.parse(readFileSync(`${RAW}/${f}.json`, "utf8"));
const TEXT = Object.fromEntries(["fr", "en"].map((l) => [l, read(l).entries]));
/** "[!]" marks a text the game has not translated yet. */
export const text = (id) => ({ fr: (TEXT.fr[id] ?? "").replace(/^\[!\]\s*/, ""), en: (TEXT.en[id] ?? "").replace(/^\[!\]\s*/, "") });

/** What the bits of `m_flags` say, checked one by one against what is known of the game. */
const FLAGS = {
  spell_levels: { castInLine: 0, castInDiagonal: 1, castTestLos: 2, needFreeCell: 3, needTakenCell: 4, rangeCanBeBoosted: 6, needCellWithoutPortal: 11, portalProjectionForbidden: 12 },
  effect: { forClientOnly: 4 },
  items: { isSaleable: 10 },
  monsters: { useSummonSlot: 0, useBombSlot: 1, canPlay: 6, canTackle: 7, canBePushed: 8, canSwitchPos: 9 },
};
const flags = (o, map) => { if (map) for (const [k, bit] of Object.entries(map)) o[k] = !!((o.m_flags >> bit) & 1); return o; };

/** Lists come wrapped as { Array: [...] }, pairs as { values: { Array: [...] } }. */
const plain = (x) => {
  if (Array.isArray(x)) return x.map(plain);
  if (!x || typeof x !== "object") return x;
  const keys = Object.keys(x);
  if (keys.length === 1 && keys[0] === "Array") return x.Array.map(plain);
  if (keys.length === 1 && keys[0] === "values") return plain(x.values);
  return Object.fromEntries(keys.map((k) => [k, plain(x[k])]));
};
const tables = new Map();
/** All rows of a file, names and descriptions in both languages. */
export function table(name) {
  if (!tables.has(name)) {
    tables.set(name, read(name).references.RefIds.flatMap(({ data }) => {
      if (!data || data.id === undefined && data.resultId === undefined) return [];
      const o = flags(plain(data), FLAGS[name]);
      for (const k of ["name", "description", "shortName", "gameplayDescription"]) if (o[`${k}Id`] !== undefined) o[k] = text(o[`${k}Id`]);
      for (const e of [...(name === "spell_levels" ? [...o.effects, ...o.criticalEffect] : [])]) {
        flags(e, FLAGS.effect);
        // "imp": on a few lines that bounce or spread. Nothing says what it stands for, and the lines read right without it.
        e.targetMask = e.targetMask.split(",").filter((m) => m !== "imp").join(",");
      }
      return [o];
    }));
  }
  return tables.get(name);
}
const indexes = new Map();
/** Rows whose `field` is one of these, in the order of their ids. */
export function rowsOf(name, field, ids) {
  const key = `${name}.${field}`;
  if (!indexes.has(key)) indexes.set(key, Map.groupBy(table(name), (r) => r[field]));
  return [...new Set(ids.map(Number))].flatMap((i) => indexes.get(key).get(i) ?? []).sort((a, b) => a.id - b.id);
}
