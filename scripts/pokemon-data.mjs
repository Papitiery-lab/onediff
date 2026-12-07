// Génère src/games/pokemon/data/*.json à partir des données publiques de Pokémon Showdown (mod « champions »,
// licence MIT) et des noms français de PokeAPI (CSV, licence BSD-3). À relancer quand le jeu change de règlement :
//   node scripts/pokemon-data.mjs
// Les fichiers téléchargés ne sont JAMAIS exécutés : on lit seulement les littéraux de leur arbre syntaxique
// (objets, listes, textes, nombres) et on ignore tout le reste (fonctions, appels).
import { writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const ts = require("typescript");

const SD = "https://raw.githubusercontent.com/smogon/pokemon-showdown/master/";
const PA = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/";
const OUT = new URL("../src/games/pokemon/data/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const get = async (u) => {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r.text();
};

const SKIP = Symbol("skip");
/** Valeur d'un littéral TypeScript, ou SKIP si ce n'est pas une donnée simple. */
function lit(n) {
  switch (n.kind) {
    case ts.SyntaxKind.StringLiteral:
    case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
      return n.text;
    case ts.SyntaxKind.NumericLiteral:
      return Number(n.text);
    case ts.SyntaxKind.TrueKeyword:
      return true;
    case ts.SyntaxKind.FalseKeyword:
      return false;
    case ts.SyntaxKind.NullKeyword:
      return null;
    case ts.SyntaxKind.PrefixUnaryExpression: {
      const v = lit(n.operand);
      return typeof v === "number" && n.operator === ts.SyntaxKind.MinusToken ? -v : SKIP;
    }
    case ts.SyntaxKind.ParenthesizedExpression:
      return lit(n.expression);
    case ts.SyntaxKind.ArrayLiteralExpression: {
      const out = [];
      for (const e of n.elements) {
        const v = lit(e);
        if (v !== SKIP) out.push(v);
      }
      return out;
    }
    case ts.SyntaxKind.ObjectLiteralExpression: {
      const out = {};
      for (const p of n.properties) {
        if (p.kind !== ts.SyntaxKind.PropertyAssignment) continue;
        const k = p.name.kind === ts.SyntaxKind.ComputedPropertyName ? null : p.name.text;
        if (k === null) continue;
        const v = lit(p.initializer);
        if (v !== SKIP) out[k] = v;
      }
      return out;
    }
    default:
      return SKIP;
  }
}
/** La table exportée sous ce nom dans le fichier Showdown. */
async function load(path, name) {
  const sf = ts.createSourceFile(path, await get(SD + path), ts.ScriptTarget.ES2022, true);
  for (const st of sf.statements) {
    if (st.kind !== ts.SyntaxKind.VariableStatement) continue;
    for (const d of st.declarationList.declarations) if (d.name.text === name && d.initializer) return lit(d.initializer);
  }
  throw new Error(`${name} introuvable dans ${path}`);
}

const csv = (t) => t.trim().split("\n").slice(1).map((l) => l.split(","));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const [dex, fmt, cMoves, bMoves, cItems, bItems, learn, bAbil, tMoves, tItems, tAbil, chart] = await Promise.all([
  load("data/pokedex.ts", "Pokedex"),
  load("data/mods/champions/formats-data.ts", "FormatsData"),
  load("data/mods/champions/moves.ts", "Moves"),
  load("data/moves.ts", "Moves"),
  load("data/mods/champions/items.ts", "Items"),
  load("data/items.ts", "Items"),
  load("data/mods/champions/learnsets.ts", "Learnsets"),
  load("data/abilities.ts", "Abilities"),
  load("data/text/moves.ts", "MovesText"),
  load("data/text/items.ts", "ItemsText"),
  load("data/text/abilities.ts", "AbilitiesText"),
  load("data/typechart.ts", "TypeChart"),
]);

// Noms français (PokeAPI) indexés par le nom anglais normalisé.
const frMap = async (names) => {
  const en = new Map(), fr = new Map();
  for (const [id, lang, name] of csv(await get(PA + names))) {
    if (lang === "9") en.set(id, name);
    if (lang === "5") fr.set(id, name);
  }
  const out = new Map();
  for (const [id, n] of en) if (fr.has(id)) out.set(norm(n), fr.get(id));
  return out;
};
const [frSpecies, frMoves, frItems, frAbil] = await Promise.all([
  frMap("pokemon_species_names.csv"),
  frMap("move_names.csv"),
  frMap("item_names.csv"),
  frMap("ability_names.csv"),
]);

// PokeAPI numbers (pictures of every form, Méga included): identifier without punctuation = Showdown id.
const pokeApiIds = new Map();
for (const l of csv(await get(PA + "pokemon.csv"))) pokeApiIds.set(norm(l[1]), Number(l[0]));

const FORME_FR = { Alola: "d'Alola", Galar: "de Galar", Hisui: "de Hisui", Paldea: "de Paldea" };
const frSpeciesName = (s) => {
  const base = frSpecies.get(norm(s.baseSpecies ?? s.name)) ?? s.baseSpecies ?? s.name;
  if (!s.forme) return base;
  if (s.forme.startsWith("Mega")) return `Méga-${base}${s.forme.slice(4).replace("-", " ")}`;
  return FORME_FR[s.forme] ? `${base} ${FORME_FR[s.forme]}` : `${base} (${s.forme})`;
};

/** Légal dans le jeu : la valeur du mod Champions l'emporte sur celle de Showdown de base. */
const legal = (base, mod, id) => {
  const m = mod[id];
  const v = m && "isNonstandard" in m ? m.isNonstandard : base[id]?.isNonstandard;
  return !!base[id] && !v;
};

const species = [];
for (const [id, f] of Object.entries(fmt)) {
  const s = dex[id];
  if (!s || f.isNonstandard || !(s.num > 0)) continue;
  if (s.battleOnly && !s.requiredItem && !s.requiredItems) continue; // formes de combat (Aegislash lame…)
  if (/^(gourgeist|tatsugiri|squawkabilly|castform|floetteeternal)/.test(id) && s.forme && !s.forme.startsWith("Mega")) continue;
  species.push({
    id,
    num: s.num,
    name: s.name,
    fr: frSpeciesName(s),
    base: s.baseSpecies ?? s.name,
    forme: s.forme ?? "",
    types: s.types,
    stats: ["hp", "atk", "def", "spa", "spd", "spe"].map((k) => s.baseStats[k]),
    abilities: Object.values(s.abilities),
    mega: !!(s.requiredItem || s.requiredItems),
    pid: pokeApiIds.get(id) ?? s.num,
    tier: f.doublesTier ?? f.tier ?? "",
  });
}

const moveIds = new Set();
const learnsets = {};
for (const sp of species) {
  const l = learn[sp.id]?.learnset ?? learn[norm(sp.base)]?.learnset ?? {};
  const ids = Object.keys(l).filter((m) => legal(bMoves, cMoves, m));
  learnsets[sp.id] = ids.sort();
  ids.forEach((m) => moveIds.add(m));
}
const moves = {};
for (const id of [...moveIds].sort()) {
  const b = { ...bMoves[id], ...(cMoves[id] ?? {}) };
  moves[id] = {
    name: b.name,
    fr: frMoves.get(norm(b.name)) ?? b.name,
    type: b.type,
    cat: b.category,
    bp: b.basePower,
    acc: b.accuracy === true ? 0 : b.accuracy,
    pp: Math.min(b.pp ?? 20, 20),
    prio: b.priority || 0,
    desc: tMoves[id]?.shortDesc ?? "",
    // Fields of the damage calculator.
    spread: b.target === "allAdjacentFoes" || b.target === "allAdjacent",
    hits: b.multihit ?? undefined,
    crit: b.willCrit ? 2 : (b.critRatio ?? 1) > 1 ? 1 : 0,
    flags: ["contact", "punch", "bite", "slicing", "pulse", "sound", "wind"].filter((f) => b.flags?.[f]),
    offStat: b.overrideOffensiveStat,
    defStat: b.overrideDefensiveStat,
    offTarget: b.overrideOffensivePokemon === "target" || undefined,
    fixed: b.damage === "level" ? 50 : typeof b.damage === "number" ? b.damage : undefined,
    ohko: b.ohko ? true : undefined,
  };
  // Moves whose power depends on the situation (weight, speed, HP…) have no fixed power in the data.
  if (b.category !== "Status" && !b.basePower && moves[id].fixed === undefined && !b.ohko) moves[id].varBp = true;
}
const items = {};
for (const id of Object.keys(bItems)) {
  if (!legal(bItems, cItems, id)) continue;
  const b = bItems[id];
  items[id] = { name: b.name, fr: frItems.get(norm(b.name)) ?? b.name, desc: tItems[id]?.shortDesc ?? "", mega: !!b.megaStone };
}
const abilities = {};
const used = new Set(species.flatMap((s) => s.abilities));
for (const [id, a] of Object.entries(bAbil)) {
  if (!used.has(a.name)) continue;
  abilities[a.name] = { fr: frAbil.get(norm(a.name)) ?? a.name, desc: tAbil[id]?.shortDesc ?? "" };
}
// Table des types : défenseur -> attaquant -> multiplicateur (0 = immunité).
const types = {};
for (const [k, v] of Object.entries(chart)) {
  const name = k[0].toUpperCase() + k.slice(1);
  types[name] = Object.fromEntries(Object.entries(v.damageTaken ?? {}).filter(([a]) => /^[A-Z]/.test(a)).map(([a, c]) => [a, [1, 2, 0.5, 0][c]]));
}

const w = (n, d) => writeFileSync(OUT + n, JSON.stringify(d));
w("species.json", species);
w("moves.json", moves);
w("items.json", items);
w("learnsets.json", learnsets);
w("abilities.json", abilities);
w("types.json", types);
console.log({ species: species.length, moves: Object.keys(moves).length, items: Object.keys(items).length, abilities: Object.keys(abilities).length });
