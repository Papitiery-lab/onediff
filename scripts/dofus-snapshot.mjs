// Builds src/games/dofus/data/*.json from the public dofusdude API (items, sets) and DofusDB (classes).
// Run: node scripts/dofus-snapshot.mjs   (a few MB downloaded; rerun after a Dofus patch).
// Then node scripts/dofus-cape-tints.mjs for the colours of the new capes.
// Both are unofficial extractions of Ankama's game data: see the project note "dofus-pvp-etude" before opening the pages to the public.
import { writeFileSync, mkdirSync } from "node:fs";
import { weaponRules } from "./dofus-weapon-rules.mjs";
import { osaExtras, fecaExtras, fecaMoves, iopExtras, sacExtras, sacGlyphs, lanced, lanceExtras, lanceMore, lanceMoves, lanceOf, barredBy, firmOf, extras, glyphs, atOnce, decode, dependsOn, dies, gifts, moves, perHead, READ, FRESH, ONE_LINE, oneLine, settle, stays, summons, sureBuffs, trap, verdict, DMG, SCALING, LAUNCH } from "./dofus-spell-decode.mjs";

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
  Familier: "pet", Montilier: "pet", Dragodinde: "mount", Muldo: "mount", Volkorne: "mount", Dofus: "dofus", "Trophée": "trophy", Prysmaradite: "prysma",
  "Épée": "weapon", "Marteau": "weapon", "Bâton": "weapon", Dague: "weapon", Baguette: "weapon", Arc: "weapon", Hache: "weapon", Pelle: "weapon", Lance: "weapon", Faux: "weapon",
};

/** Equip conditions kept: AP, MP, the characteristics and the number of set bonuses (72), as a tree [id, op, value] or ["and"|"or", ...]. Others (subscription, alignment...) are left out. */
const KEEP = new Set([12, 8, 45, 13, 36, 22, 9, 10, 72]);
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
  // Items of the game masters ("(MJ)", "GM") and the prop set of the publisher ("Ankarton"): no player can own them.
  if (/\bMJ\b|\bGM\b|Ankarton/.test(it.name)) continue;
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
// Items nobody can get. DofusDB says where each one comes from; the ones that are not sold, crafted, dropped or given are kept
// but flagged (La Forge never proposes them), and the level 1 ones are the game masters' own gear: removed.
const passiveOf = new Map(); // item id -> passive spell id
for (let k = 0; k < items.length; k += 50) {
  const page = await get(`https://api.beta.dofusdb.fr/items?%24limit=50&${items.slice(k, k + 50).map((i) => `id%5B%24in%5D%5B%5D=${i.i}`).join("&")}`);
  for (const d of page.data) {
    const known = d.isSaleable || d.hasRecipe || [d.dropMonsterIds, d.dropTemporisMonsterIds, d.questsThatReward, d.achievementsThatReward].some((l) => l?.length);
    const mine = items.find((i) => i.i === d.id);
    if (!known) mine.u = 1;
    // How a weapon aims: in a line, in diagonal, and the zone of its type ("T1,10,1" -> "T1"; "P", one cell, is left out).
    if (mine.w) weaponRules(mine.w, d);
    // Effect 1175: the item gives its wearer a passive spell (the Dofus, the legendary items).
    const passive = (d.possibleEffects ?? []).find((x) => x.effectId === 1175);
    if (passive) passiveOf.set(d.id, passive.diceNum);
  }
}
for (let k = items.length - 1; k >= 0; k--) if (items[k].u && items[k].l === 1) items.splice(k, 1);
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
// The spells every class shares (Flamèche/Flamiche, Cawotte, Arakne...): DofusDB files them as spell pairs of "class" 19.
const COMMON = [];
/** The row of six is the Bellaphone's: one spell per lineage. */
const BELLAPHONE = 21;
const lineage = new Set();
for (const r of (await get("https://api.beta.dofusdb.fr/spell-variants?breedId=19&%24limit=50")).data) {
  if (r.spellIds.length !== 2) {
    for (const id of r.spellIds) { breedOfSpell.set(id, BELLAPHONE); lineage.add(id); }
    continue;
  }
  COMMON.push(...r.spellIds);
  variantOf.set(r.spellIds[1], r.spellIds[0]);
}
const ids = [...breedOfSpell.keys(), ...COMMON];
const spells = [];
const damage = {};
const ranksOf = new Map(); // spell id -> raw ranks (class spells, common spells, and the sub-spells they cast)
/** All ranks of these spells. The API serves 50 rows at most whatever $limit says: page through them, in a stable order. */
async function levels(part) {
  const url = `https://api.beta.dofusdb.fr/spell-levels?${part.map((id) => `spellId%5B%24in%5D%5B%5D=${id}`).join("&")}&%24limit=50&%24sort%5Bid%5D=1`;
  const out = [];
  for (;;) {
    const page = await get(`${url}&%24skip=${out.length}`);
    out.push(...page.data);
    if (!page.data.length || out.length >= page.total) return out;
  }
}
/** Spells with their ranks. `creature`: spells of the creatures, kept apart; `cap`: the rank they know them at. */
const creatureSpells = [];
async function loadSpells(ids, creature = false, cap = new Map()) {
  for (let k = 0; k < ids.length; k += 30) {
    const part = ids.slice(k, k + 30);
    const q = part.map((id) => `id%5B%24in%5D%5B%5D=${id}`).join("&");
    const sp = (await get(`https://api.beta.dofusdb.fr/spells?${q}&%24limit=50`)).data;
    const lv = await levels(part);
    for (const x of sp) {
      const ranks = lv.filter((l) => l.spellId === x.id && l.grade <= (cap.get(x.id) ?? 99)).sort((a, b) => a.grade - b.grade);
      const top = ranks[ranks.length - 1];
      if (!top) continue;
      ranksOf.set(x.id, ranks);
      (creature ? creatureSpells : spells).push({
        i: x.id, c: creature ? -1 : (breedOfSpell.get(x.id) ?? 0), ...(variantOf.has(x.id) ? { v: variantOf.get(x.id) } : {}), ...(lineage.has(x.id) ? { g: 1 } : {}),
        n: x.name.fr, e: x.name.en, d: [strip(x.description?.fr), strip(x.description?.en)],
        img: x.img, ap: top.apCost, r: [top.minRange, top.range], cr: top.criticalHitProbability,
        lvl: ranks[0].minPlayerLevel, pt: top.maxCastPerTurn, cd: top.minCastInterval, line: !!top.castInLine, los: !!top.castTestLos,
      });
    }
  }
}
await loadSpells(ids);

// The creatures the spells put on the board, with the spells they know; some of them summon others in turn.
const CHARS = { strength: "str", intelligence: "int", chance: "cha", agility: "agi", percentDamageBonus: "power", damageBonus: "dmg", neutralDamageBonus: "dmgNeutral", earthDamageBonus: "dmgEarth", fireDamageBonus: "dmgFire", waterDamageBonus: "dmgWater", airDamageBonus: "dmgAir",
  criticalDamageBonus: "critDmg", criticalHitBonus: "crit", pushDamageBonus: "pushDmg", rangeBonus: "range",
  wisdom: "wis", healBonus: "heal", paLostDodge: "apDodge", mpLostDodge: "mpDodge", apAttack: "apLoss", mpAttack: "mpLoss", tackleBonus: "lock", tackleEvade: "flee" };
const chars = (o) => Object.fromEntries(Object.entries(CHARS).filter(([k]) => o?.[k]).map(([k, v]) => [v, o[k]]));
const creatures = {};
const usedRanks = new Map(); // creature id -> ranks used
let fresh = [...ids];
// Laid by a spell that another one sets off: the pillars of Piliers de la Terre.
const apart = [[8434, 1]];
while (fresh.length) {
  const wanted = new Set();
  for (const id of fresh) {
    const s = summons(ranksOf.get(id)?.at(-1).effects);
    for (const [m, g] of [...(s?.rows ?? []), ...(s?.then ? [s.then] : [])]) if (m) {
      if (!creatures[m]) wanted.add(m);
      usedRanks.set(m, (usedRanks.get(m) ?? new Set()).add(g));
    }
  }
  for (const [m, g] of apart.splice(0)) { wanted.add(m); usedRanks.set(m, new Set([g])); }
  const cap = new Map();
  const list = [...wanted];
  for (let k = 0; k < list.length; k += 30) for (const m of (await get(`https://api.beta.dofusdb.fr/monsters?${list.slice(k, k + 30).map((id) => `id%5B%24in%5D%5B%5D=${id}`).join("&")}&%24limit=50`)).data) {
    // Each spell comes with "rank,level" for each rank of the creature.
    const top = Math.max(...usedRanks.get(m.id));
    const known = (m.spells ?? []).map((sp, i) => [sp, Number((m.spellGrades?.[i] ?? "").split(";")[top - 1]?.split(",")[0]) || 1]);
    for (const [sp, g] of known) cap.set(sp, Math.max(cap.get(sp) ?? 0, g));
    creatures[m.id] = { n: [m.name.fr, m.name.en], ...(m.useSummonSlot ? { slot: Math.max(1, m.summonCost) } : {}), ...(m.useBombSlot ? { bomb: 1 } : {}), ...(m.canTackle ? {} : { nt: 1 }), ...(m.canBePushed ? {} : { np: 1 }), ...(m.canSwitchPos ? {} : { ns: 1 }), s: known.map(([sp]) => sp), grades: m.grades };
  }
  fresh = [...cap.keys()].filter((id) => !ranksOf.has(id));
  await loadSpells(fresh, true, cap);
}
// What Éclipse casts by itself at the next turn: Disque de Sigel, Croissant de Mani.
await loadSpells([23836, 23837], true);
// A creature: life in % of its summoner's, AP, MP, its own characteristics (b), what it takes from its summoner's, in % (p), and its % resistances (r: neutral, earth, fire, water, air).
// nt, np, ns: it does not tackle, cannot be pushed, cannot swap places.
// A spell can ask for a rank the creature does not have: it comes at its last one.
for (const [id, c] of Object.entries(creatures)) {
  const { grades, ...rest } = c;
  creatures[id] = { ...rest, g: Object.fromEntries([...usedRanks.get(Number(id))].sort().map((r) => [r, grades.find((g) => g.grade === r) ?? grades.at(-1)]).map(([r, g]) => [r, { hp: g.bonusCharacteristics?.lifePoints ?? 0, ap: g.actionPoints, mp: Math.max(0, g.movementPoints), b: chars(g), p: chars(g.bonusCharacteristics), r: [g.reductionNeutral, g.reductionEarth, g.reductionFire, g.reductionWater, g.reductionAir] }])) };
}
// Sub-spells (traps, glyphs, chained spells), so that a spell whose damage hides there is never called "no damage".
let todo = [...ranksOf.keys()];
while (todo.length) {
  const next = new Set();
  for (const id of todo) for (const l of ranksOf.get(id)) for (const e of l.effects) if (LAUNCH.has(e.actionId ?? e.effectId) && e.diceNum && !ranksOf.has(e.diceNum)) next.add(e.diceNum);
  todo = [...next];
  for (const id of todo) ranksOf.set(id, []);
  for (let k = 0; k < todo.length; k += 30) for (const l of await levels(todo.slice(k, k + 30))) ranksOf.get(l.spellId)?.push(l);
}
const subDamage = (id, seen = new Set()) => {
  if (seen.has(id)) return false;
  seen.add(id);
  return (ranksOf.get(id) ?? []).some((l) => l.effects.some((e) => { const a = e.actionId ?? e.effectId; return DMG[a] || SCALING.has(a) || (LAUNCH.has(a) && subDamage(e.diceNum, seen)); }));
};
/** Their bonus counts the enemies around: read apart (perHead, extras). */
const PER_ENEMY = new Set(["Muspel", "Terre du Milieu"]);
/** The state a creature must be in to cast: 135 = a turret at its last stage, 4168 = a Lapino as it comes, 4169 = once changed. */
const needs = (l) => { const m = (l.statesCriterion ?? "").match(/HS=(135|4168|4169)\b/); return m ? Number(m[1]) : 0; };
for (const x of [...spells, ...creatureSpells]) {
  const creature = x.c === -1;
  const raw = ranksOf.get(x.i);
  const lance = lanceOf(x.n, raw.at(-1).effects, raw.at(-1).statesCriterion);
  const ranks = lance ? raw.map((l) => ({ ...l, effects: lanced(l.effects), criticalEffect: lanced(l.criticalEffect) })) : raw;
  const top = ranks.at(-1);
  const text = (x.d[0] ?? "").replace(/\{\{[^}]*::([^}]*)\}\}/g, "$1");
  const lines = (l) => {
    const d = decode(l, subDamage, creature || FRESH.has(x.n), x.c === BELLAPHONE, !!lance);
    return creature ? d : ONE_LINE[x.n] !== undefined ? { ...d, hits: oneLine(l, ONE_LINE[x.n]), random: [], other: true } : FRESH.has(x.n) ? { ...d, other: true } : d;
  };
  // The text of a spell of the Lance says "if" about the Lance alone.
  const settled = (l, t) => (lance ? l : settle(l, t));
  const crit = settled(ranks.map((l) => lines(l.criticalEffect)), text);
  const read = settled(ranks.map((l, i) => ({ g: l.grade, ap: l.apCost, ...lines(l.effects), c: crit[i] })), text);
  const s = verdict(read, text);
  const counted = (b) => (lance ? (PER_ENEMY.has(x.n) ? [] : b) : sureBuffs(b, text, x.n));
  const unsure = read.some((r) => r.drawn || counted(r.buffs) === null);
  const known = read.map((r) => (unsure ? [] : counted(r.buffs)));
  const mv = lance ? { moves: lanceMoves(x.n, moves(top.effects, x.n).moves), other: false } : fecaMoves(x.n, moves(top.effects, x.n));
  const su = summons(top.effects);
  // The stronger Lance is a plain one again a turn later.
  if (su && x.n === "Poinçon") su.then = [su.rows[0][0], 1, 1];
  const gv = gifts(top.effects);
  const pe = perHead(top.effects, x.n);
  // What it deals to summons, when it is not what it deals to players: [hits, critical hits].
  const mates = read.at(-1).mates && !read.at(-1).other ? [read.at(-1).mates, read.at(-1).c.mates ?? []] : null;
  const tr = trap(top.effects, (i) => ranksOf.get(i));
  const xt = osaExtras(x.n, top.effects, sacExtras(x.n, top.effects, iopExtras(x.n, top.effects, fecaExtras(x.n, top.effects, lanceExtras(x.n, top.effects, extras(top.effects, x.n))))));
  const more = lanceMore(x.n, raw.at(-1).effects, (i) => ranksOf.get(i));
  const ln = lance && [lance.use, lance.back, lance.ban ? 1 : 0, lance.blind ? 1 : 0, lance.first ? 1 : 0];
  const no = barredBy(top.statesCriterion);
  const firm = firmOf(top.effects);
  const gl = sacGlyphs(x.n, glyphs(top.effects, (i) => ranksOf.get(i), x.n));
  // Trailing zeros say nothing (bonus on the caster, at once, for every spell).
  const short = (b) => { const r = [...b]; while (r.length > 4 && !r.at(-1)) r.pop(); return r; };
  const shown = s !== "x" && s !== "u";
  damage[x.i] = {
    s,
    ...((unsure && !pe) || (!lance && READ[x.n] && known.at(-1).length && dependsOn(text)) ? { bu: 1 } : {}), // has bonuses that depend on something: not stated
    ...(top.rangeCanBeBoosted ? { rb: 1 } : {}), ...(top.needFreeCell ? { fc: 1 } : {}), ...(top.needTakenCell ? { tc: 1 } : {}), ...(ln ? { ln } : {}), ...(Object.keys(more).length ? { ld: more } : {}),
    ...(top.maxCastPerTarget > 0 ? { pg: top.maxCastPerTarget } : {}), ...(top.maxStack > 0 ? { ms: top.maxStack } : {}), ...(top.initialCooldown > 0 ? { ic: top.initialCooldown } : {}),
    // [rank, AP, hits (or the random alternatives when s = "r"), the same on a critical hit, bonuses on the caster]
    ...(mv.moves.length ? { mv: mv.moves } : {}), ...(mv.other ? { mx: 1 } : {}), ...(tr ? { tr } : {}), ...(xt.length ? { xt } : {}), ...(gl.length ? { gl } : {}), ...(no.length ? { no } : {}), ...(firm.length ? { fm: firm } : {}),
    // su: [creatures, what takes their place later, turns they stay, how many at once, 1 = one more AP for each already there]
    ...(su ? { su: [su.rows, su.then, stays(text), atOnce(text) || (su.rows.length === 1 && su.rows[0][2] === 1 ? 1 : 0), /augmente de 1 pour chaque/.test(text) ? 1 : 0] } : {}),
    ...(gv.length ? { gv } : {}), ...(pe ? { pe } : {}), ...(mates && shown ? { j: mates } : {}), ...(creature && dies(top.effects) ? { die: 1 } : {}), ...(creature && needs(top) ? { st: needs(top) } : {}),
    r: read.map((r, i) => [r.g, r.ap, shown ? (s === "r" ? r.random : r.hits) : [], shown ? (s === "r" ? r.c.random : r.c.hits) : [], known[i].map(short)]),
  };
}
// How many of a creature can stand at once: said by some of the spells that bring it, true for all.
for (const { su } of Object.values(damage)) for (const [m] of su?.[0] ?? []) if (m && su[3]) creatures[m].max = Math.max(creatures[m].max ?? 0, su[3]);
// Per class: the slots in level order, each base spell followed by its variant.
const slotKey = (x) => x.v ?? x.i;
const baseLvl = new Map(spells.filter((x) => x.v == null).map((x) => [x.i, x.lvl]));
spells.sort((a, b) => a.c - b.c || (a.g ?? 0) - (b.g ?? 0) || (baseLvl.get(slotKey(a)) ?? 0) - (baseLvl.get(slotKey(b)) ?? 0) || slotKey(a) - slotKey(b) || (a.v ? 1 : 0) - (b.v ? 1 : 0));

const write = (name, data) => writeFileSync(new URL(name, OUT), JSON.stringify(data));
// ONLY_SPELLS=1 keeps the other files as they are (a patch of the spells without touching items).
const onlySpells = !!process.env.ONLY_SPELLS;
if (!onlySpells) {
write("items.json", items);
write("sets.json", sets);
write("classes.json", classes);
// What the passive spells do, as the game words it: { itemId: [name fr, name en, lines fr, lines en] }.
const wanted = [...new Set(passiveOf.values())];
const told = new Map();
for (let k = 0; k < wanted.length; k += 40) for (const x of (await get(`https://api.beta.dofusdb.fr/spells?%24limit=50&${wanted.slice(k, k + 40).map((i) => `id%5B%24in%5D%5B%5D=${i}`).join("&")}`)).data) told.set(x.id, x);
const lines = (text) => (text ?? "").replace(/<br ?\/?>/g, "\n").replace(/<[^>]*>/g, "").replace(/^\{\{[^}]*\}\}\s*:?\s*/, "").replace(/\{\{[^:]*::([^}]*)\}\}/g, "$1").replace(/[^\S\n]+/g, " ").split("\n").map((l) => l.replace(/^\s*•\s*/, "").trim()).filter(Boolean);
write("passives.json", Object.fromEntries([...passiveOf].filter(([id, x]) => told.has(x) && lines(told.get(x).description?.fr).length && !told.get(x).description.fr.replace(/\{\{[^}]*\}\}/g, "").includes("{") && items.some((i) => i.i === id)).map(([id, x]) => [id, [told.get(x).name.fr, told.get(x).name.en, lines(told.get(x).description?.fr), lines(told.get(x).description?.en)]])));
}
write("spells.json", spells.filter((x) => x.c !== 0));
write("common-spells.json", spells.filter((x) => x.c === 0));
write("creatures.json", creatures);
write("creature-spells.json", creatureSpells.sort((a, b) => a.i - b.i));
write("spell-damage.json", damage);
if (!onlySpells) write("meta.json", { version, statNames, typeNames, at: new Date().toISOString().slice(0, 10) });
console.log({ version, items: items.length, sets: sets.length, classes: classes.length, spells: spells.length });
