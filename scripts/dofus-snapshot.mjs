// Builds src/games/dofus/data/*.json from the public dofusdude API (items, sets) and DofusDB (classes).
// Run: node scripts/dofus-snapshot.mjs   (a few MB downloaded; rerun after a Dofus patch).
// Both are unofficial extractions of Ankama's game data: see the project note "dofus-pvp-etude" before opening the pages to the public.
import { writeFileSync, mkdirSync } from "node:fs";

const OUT = new URL("../src/games/dofus/data/", import.meta.url);
const API = "https://api.dofusdu.de/dofus3/v1";
const UA = { "User-Agent": "1DIFF data snapshot (onediff.app)" };
mkdirSync(OUT, { recursive: true });
const get = async (url) => {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};

/** Slot of an item type (French name from the API). Types missing here (tax collector gear, tools, companions) are left out. */
const SLOT = {
  Amulette: "amulet", Anneau: "ring", Ceinture: "belt", Bottes: "boots", Chapeau: "hat", Cape: "cloak", Bouclier: "shield",
  Familier: "pet", Montilier: "pet", Dragodinde: "mount", Muldo: "mount", Volkorne: "mount", Dofus: "dofus", "Trophée": "trophy",
  "Épée": "weapon", "Marteau": "weapon", "Bâton": "weapon", Dague: "weapon", Baguette: "weapon", Arc: "weapon", Hache: "weapon", Pelle: "weapon", Lance: "weapon", Faux: "weapon",
};

/** Equip conditions kept: AP, MP and the base characteristics, as a tree [id, op, value] or ["and"|"or", ...]. Others (set bonuses, subscription...) are left out. */
const KEEP = new Set([12, 8, 45, 13, 36, 22, 9, 10]);
const cond = (n) => {
  if (!n) return null;
  if (n.is_operand) return KEEP.has(n.condition.element.id) ? [n.condition.element.id, n.condition.operator, n.condition.int_value] : null;
  const ch = (n.children ?? []).map(cond).filter(Boolean);
  return ch.length > 1 ? [n.relation, ...ch] : (ch[0] ?? null);
};

const [fr, en, setsFr, setsEn] = await Promise.all([
  get(`${API}/fr/items/equipment/all`),
  get(`${API}/en/items/equipment/all`),
  get(`${API}/fr/sets/all`),
  get(`${API}/en/sets/all`),
]);
const version = (await get(`${API}/meta/version`)).version;

const statNames = {}; // effect id -> [fr, en]
const typeNames = {}; // type id -> [fr, en]
const enById = new Map(en.items.map((i) => [i.ankama_id, i]));
const items = [];
for (const it of fr.items) {
  const slot = SLOT[it.type.name];
  if (!slot) continue;
  const e = enById.get(it.ankama_id);
  typeNames[it.type.id] = [it.type.name, e?.type.name ?? it.type.name];
  const f = [];
  const x = [];
  (it.effects ?? []).forEach((ef, idx) => {
    const id = ef.type.id;
    if (!statNames[id]) statNames[id] = [ef.type.name, e?.effects?.[idx]?.type?.name ?? ef.type.name];
    f.push([id, ef.int_minimum, ef.ignore_int_max ? ef.int_minimum : ef.int_maximum]);
  });
  const row = {
    i: it.ankama_id, n: it.name, e: e?.name ?? it.name, k: slot, t: it.type.id, l: it.level,
    ic: Number(/item\/(\d+)-/.exec(it.image_urls?.icon ?? "")?.[1] ?? 0),
    f,
  };
  if (it.parent_set?.id) row.s = it.parent_set.id;
  const q = cond(it.conditions);
  if (q) row.q = q;
  if (it.is_weapon) row.w = { ap: it.ap_cost, r: [it.range?.min ?? 0, it.range?.max ?? 0], c: it.critical_hit_probability ?? 0, cb: it.critical_hit_bonus ?? 0, m: it.max_cast_per_turn ?? 0 };
  void x;
  items.push(row);
}
items.sort((a, b) => b.l - a.l || a.n.localeCompare(b.n, "fr"));

const enSet = new Map(setsEn.sets.map((s) => [s.ankama_id, s]));
const sets = setsFr.sets
  .filter((s) => items.some((i) => i.s === s.ankama_id))
  .map((s) => {
    const bonus = {};
    for (const [n, list] of Object.entries(s.effects ?? {})) {
      if (!list) continue;
      bonus[n] = list.map((ef) => {
        if (!statNames[ef.type.id]) statNames[ef.type.id] = [ef.type.name, ef.type.name];
        return [ef.type.id, ef.int_minimum, ef.ignore_int_max ? ef.int_minimum : ef.int_maximum];
      });
    }
    return { i: s.ankama_id, n: s.name, e: enSet.get(s.ankama_id)?.name ?? s.name, l: s.level, b: bonus };
  })
  .sort((a, b) => b.l - a.l);

const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const strip = (s) => (s ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const breeds = (await get("https://api.beta.dofusdb.fr/breeds?%24limit=40")).data;
const classes = breeds
  .map((b) => ({
    i: Number(b.id), s: slug(b.shortName.fr), n: b.shortName.fr, e: b.shortName.en,
    d: [strip(b.description?.fr), strip(b.description?.en)],
    g: [strip(b.gameplayDescription?.fr), strip(b.gameplayDescription?.en)],
    img: b.img,
    cost: { vit: b.statsPointsForVitality, wis: b.statsPointsForWisdom, str: b.statsPointsForStrength, int: b.statsPointsForIntelligence, cha: b.statsPointsForChance, agi: b.statsPointsForAgility },
  }))
  .sort((a, b) => a.i - b.i);

// Spells of each class (DofusDB): name, description, icon and the stats of the highest rank.
// Each of a class's 22 spell slots holds TWO spells in Dofus 3: the spell and its variant (spell-variants, 22 rows per class).
const variantOf = new Map(); // variant spell id -> base spell id
const breedOfSpell = new Map();
for (const b of breeds) {
  for (const id of b.breedSpellsId ?? []) breedOfSpell.set(id, b.id);
  const rows = [];
  for (;;) {
    const page = await get(`https://api.beta.dofusdb.fr/spell-variants?breedId=${b.id}&%24limit=50&%24skip=${rows.length}`);
    rows.push(...page.data);
    if (!page.data.length || rows.length >= page.total) break;
  }
  for (const r of rows) {
    const base = r.spellIds.find((id) => (b.breedSpellsId ?? []).includes(id));
    for (const id of r.spellIds) if (id !== base && base != null) { variantOf.set(id, base); breedOfSpell.set(id, b.id); }
  }
}
const ids = [...breedOfSpell.keys()];
const spells = [];
// Base damage per spell rank, decoded from the effect lines (our own reading of DofusDB's raw data).
// 96-100 = damage Water/Earth/Air/Fire/Neutral, 91-95 = life steal in the same order. Anything that scales on life, states
// or other spells is NOT turned into a number: the spell is flagged "partial" instead.
const DMG = { 96: ["w", "d"], 97: ["e", "d"], 98: ["a", "d"], 99: ["f", "d"], 100: ["n", "d"], 91: ["w", "s"], 92: ["e", "s"], 93: ["a", "s"], 94: ["f", "s"], 95: ["n", "s"] };
const COMPLEX = new Set([89, 90, 1048, 1118, 2822, 792]);
const damage = {};
const readEffects = (list) => {
  const out = [];
  let complex = false;
  for (const e of list ?? []) {
    const d = DMG[e.actionId];
    if (d) out.push([d[1], d[0], e.diceNum, e.diceSide > e.diceNum ? e.diceSide : e.diceNum, e.zoneDescr?.shape ?? 0, e.zoneDescr?.param1 ?? 0, e.zoneDescr?.param2 ?? 0, e.targetMask ?? "", e.duration ?? 0]);
    else if (COMPLEX.has(e.actionId)) complex = true;
  }
  return { out, complex };
};
for (let k = 0; k < ids.length; k += 30) {
  const part = ids.slice(k, k + 30);
  const q = part.map((id) => `id%5B%24in%5D%5B%5D=${id}`).join("&");
  const sp = (await get(`https://api.beta.dofusdb.fr/spells?${q}&%24limit=50`)).data;
  // The API serves 50 rows at most whatever $limit says (a bigger limit is silently cut): page through them all, or spells lose their ranks and drop out.
  const lvUrl = `https://api.beta.dofusdb.fr/spell-levels?${part.map((id) => `spellId%5B%24in%5D%5B%5D=${id}`).join("&")}&%24limit=50`;
  const lv = [];
  for (;;) {
    const page = await get(`${lvUrl}&%24skip=${lv.length}`);
    lv.push(...page.data);
    if (!page.data.length || lv.length >= page.total) break;
  }
  for (const x of sp) {
    const ranks = lv.filter((l) => l.spellId === x.id).sort((a, b) => a.grade - b.grade);
    const top = ranks[ranks.length - 1];
    if (!top) continue;
    {
      let complex = false;
      const byRank = ranks.map((l) => {
        const n = readEffects(l.effects);
        const c = readEffects(l.criticalEffect);
        complex ||= n.complex || c.complex;
        return [l.grade, l.apCost, n.out, c.out];
      });
      const any = byRank.some((r) => r[2].length);
      damage[x.id] = { s: !any ? (complex ? "x" : "u") : complex ? "p" : "ok", r: byRank };
    }
    spells.push({
      i: x.id, c: breedOfSpell.get(x.id), ...(variantOf.has(x.id) ? { v: variantOf.get(x.id) } : {}),
      n: x.name.fr, e: x.name.en, d: [strip(x.description?.fr), strip(x.description?.en)],
      img: x.img, ap: top.apCost, r: [top.minRange, top.range], cr: top.criticalHitProbability,
      lvl: ranks[0].minPlayerLevel, pt: top.maxCastPerTurn, cd: top.minCastInterval, line: !!top.castInLine, los: !!top.castTestLos,
    });
  }
}
// Per class: the slots in level order, each base spell followed by its variant.
const slotKey = (x) => x.v ?? x.i;
const baseLvl = new Map(spells.filter((x) => x.v == null).map((x) => [x.i, x.lvl]));
spells.sort((a, b) => a.c - b.c || (baseLvl.get(slotKey(a)) ?? 0) - (baseLvl.get(slotKey(b)) ?? 0) || slotKey(a) - slotKey(b) || (a.v ? 1 : 0) - (b.v ? 1 : 0));

const write = (name, data) => writeFileSync(new URL(name, OUT), JSON.stringify(data));
// ONLY_SPELLS=1 keeps the other files as they are (a patch of the spells without touching items).
const onlySpells = !!process.env.ONLY_SPELLS;
if (!onlySpells) {
write("items.json", items);
write("sets.json", sets);
write("classes.json", classes);
}
write("spells.json", spells);
write("spell-damage.json", damage);
if (!onlySpells) write("meta.json", { version, statNames, typeNames, at: new Date().toISOString().slice(0, 10) });
console.log({ version, items: items.length, sets: sets.length, classes: classes.length, spells: spells.length });
