// Composes the gears the computer wears in a Kolizeum fight (src/games/dofus/data/rivals.json).
// Each starts from what a creator names in a video; what the video leaves out is filled by our own gear search, and `filled` says which places.
// All get the same means (exotic AP and MP, the Dofus and the prysmaradite of a real Kolizeum), so that no class starts a fight poorer than another. Run it again after a new items.json: node scripts/dofus-rivals.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const DATA = new URL("../src/games/dofus/data/", import.meta.url);
const read = (n) => JSON.parse(readFileSync(new URL(n, DATA), "utf8"));
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
const { solve, distributePoints } = await vite.ssrLoadModule("/src/games/dofus/solver.ts");
const { FULL_MAGE } = await vite.ssrLoadModule("/src/games/dofus/mage.ts");
const { weighed, goal, raise } = await vite.ssrLoadModule("/src/games/dofus/forge.ts");

const { wearable } = await vite.ssrLoadModule("/src/games/dofus/gallery.ts");
const { computeBuild } = await vite.ssrLoadModule("/src/games/dofus/model.ts");

const items = read("items.json");
const classes = read("classes.json");
const byId = new Map(items.map((i) => [i.i, i]));
const setsById = new Map(read("sets.json").map((s) => [s.i, s]));
const DMG = { int: "dmgFire", cha: "dmgWater", str: "dmgEarth", agi: "dmgAir" };

/** Named by the creators, item by item. `want`: what they say they look for, when it is more than their element. */
const NAMED = [
  { id: "cra-goatesque", cls: "cra", el: ["int", "str"], by: "GOATESQUE", yt: "Ph0fbPRNO3w", at: "2026-12-25", t: ["Feu et terre, critique", "Fire and Earth, critical"], want: { crit: 3, critDmg: 2 }, slots: { hat: 15431, cloak: 31797, amulet: 15433, ring1: 14092, ring2: 8714, belt: 15432, boots: 14093, weapon: 31800, shield: 18718, d1: 8698, d2: 7754, d3: 739 } },
  { id: "enutrof-himala", cls: "enutrof", el: ["int"], by: "himaladofus", yt: "-I1RoiiIV7w", at: "2026-12-23", t: ["Feu, gros coup d’arme", "Fire, big weapon hit"], slots: { hat: 31798, cloak: 15747, amulet: 15746, ring1: 22192, ring2: 31799, belt: 34737, boots: 32121, weapon: 34739, shield: 22191, mount: 33031, d1: 739, d2: 7114, d3: 29136, d4: 7754, d5: 12720 } },
  { id: "huppermage-maoy", cls: "huppermage", el: ["agi"], by: "Maoy_YT", yt: "m9NPpGg91Bs", at: "2026-12-23", t: ["Air, mobilité et retrait de PA", "Air, mobility and AP removal"], slots: { hat: 19600, cloak: 20362, amulet: 32118, ring1: 32243, ring2: 32119, belt: 19599, boots: 32121, weapon: 32244, shield: 32245, pet: 11966, d1: 20286, d2: 694, d3: 7115, d4: 7114, d5: 29136 } },
  { id: "sacrieur-himala", cls: "sacrieur", el: ["str"], by: "himaladofus", yt: "C8lX7GjxNT4", at: "2026-12-26", t: ["Terre, Marteau R’ture", "Earth, Marteau R’ture"], slots: { hat: 20359, cloak: 20361, amulet: 32118, ring1: 32119, boots: 15692, weapon: 18018, shield: 20357, mount: 33044, d1: 694, d2: 7114, d3: 737, d4: 20286, d5: 18043 } },
  { id: "sacrieur-spitfire", cls: "sacrieur", el: ["int"], by: "Spitfire", yt: "A7HY76e8PW0", at: "2026-12-26", t: ["Feu de zone", "Fire, area hits"], slots: { hat: 22190, cloak: 20362, amulet: 14169, ring1: 22192, ring2: 30943, belt: 14162, boots: 22189, weapon: 30861, mount: 33161, d1: 20286, d2: 19398, d3: 7114, d4: 694 } },
  { id: "roublard-himala", cls: "roublard", el: ["agi", "int"], by: "himaladofus", yt: "zmsLofamDDk", at: "2026-12-17", t: ["Air et feu", "Air and Fire"], slots: { hat: 14883, cloak: 14885, amulet: 33608, ring1: 12114, ring2: 12113, belt: 30856, boots: 30857, weapon: 33607, shield: 18715, d1: 23237 } },
  { id: "xelor-himala", cls: "xelor", el: ["str", "cha"], by: "himaladofus", yt: "CCLXzHiDs8Y", at: "2026-12-22", t: ["Terre et eau, dommages fixes", "Earth and Water, flat damage"], want: { crit: 2, critDmg: 1 }, slots: { hat: 9461, cloak: 14937, amulet: 31761, ring1: 12114, ring2: 12113, belt: 31762, boots: 8861, weapon: 22213, shield: 18670, pet: 13465, d1: 739, d2: 23237, d3: 7043, d4: 17078 } },
  { id: "ecaflip-himala", cls: "ecaflip", el: ["int"], by: "himaladofus", yt: "9Wlh0PLxsiA", at: "2026-12-24", t: ["Feu critique et résistant", "Fire, critical and sturdy"], want: { crit: 2 }, slots: { hat: 31798, cloak: 15747, amulet: 15746, ring1: 22192, ring2: 31799, belt: 34737, boots: 32121, weapon: 34739, shield: 22191, mount: 33035, d1: 694, d2: 17078, d3: 20286, d4: 7114 } },
  { id: "ecaflip-timtoobias", cls: "ecaflip", el: ["cha"], by: "Timtoobias", yt: "D1t_u9dcY9k", at: "2026-12-23", t: ["Eau, dommages critiques", "Water, critical damage"], want: { crit: 2, critDmg: 1 }, slots: { hat: 34330, cloak: 34332, amulet: 14090, ring1: 14089, ring2: 32234, belt: 34753, boots: 34752, weapon: 32235, shield: 32236, pet: 13465 } },
  { id: "pandawa-sapeuh", cls: "pandawa", el: ["cha"], by: "SAPEUH1", yt: "Gb3S-67FQjk", at: "2026-12-12", t: ["Eau, à distance", "Water, from afar"], slots: { hat: 15436, cloak: 14168, amulet: 32118, ring1: 32231, ring2: 12113, belt: 15434, boots: 20363, weapon: 32232, shield: 32233, d1: 26066, d2: 29136, d3: 7114 } },
  { id: "ouginak-infiniteaz", cls: "ouginak", el: ["cha"], by: "infiniteaz", yt: "-QIwC0WDsig", at: "2026-11-20", t: ["Eau, Mille Lieues et Ganymède", "Water, Mille Lieues and Ganymede"], slots: { hat: 20360, cloak: 22201, amulet: 22200, ring1: 32119, ring2: 32231, belt: 20365, boots: 20363, weapon: 32232, shield: 32233, mount: 33037, d1: 7754, d2: 7115, d3: 18043, d4: 29136, d5: 694 } },
  { id: "eliotrope-timtoobias", cls: "eliotrope", el: ["int"], by: "Timtoobias", yt: "gTtdcN3M0SE", at: "2026-11-12", t: ["Feu", "Fire"], slots: { hat: 19595, cloak: 31797, amulet: 14080, ring1: 22192, ring2: 31799, belt: 14081, boots: 22189, weapon: 19594, shield: 22191, pet: 11971 } },
  { id: "feca-tetra", cls: "feca", el: ["str", "int"], by: "Tetrapleg-Hic", yt: "0CqIVoclSAk", at: "2026-11-04", t: ["Terre et feu, Mekamouth", "Earth and Fire, Mekamouth"], slots: { hat: 20359, cloak: 20361, amulet: 32118, ring1: 32240, ring2: 32241, belt: 22429, boots: 32121, weapon: 32242, shield: 20357, d1: 19398, d2: 7114 } },
  { id: "sadida-sapeuh", cls: "sadida", el: ["agi", "cha"], by: "SAPEUH1", yt: "bBDZNGCHpSs", at: "2026-08-01", t: ["Eau et air, dommages fixes", "Water and Air, flat damage"], slots: { hat: 19262, cloak: 22412, amulet: 19261, ring1: 12113, ring2: 26007, belt: 14098, boots: 14099, weapon: 31785, shield: 19263, pet: 18088, d1: 7754, d2: 7115, d3: 31794, d4: 23237, d5: 7114, d6: 29136 } },
  { id: "eniripsa-timtoobias", cls: "eniripsa", el: ["str"], by: "Timtoobias", yt: "Ldl6H2P6xX8", at: "2026-11-13", t: ["Terre et poussée", "Earth and push"], want: { pushDmg: 2 }, slots: { hat: 20360, amulet: 32118, ring1: 14067, ring2: 14068, belt: 20365, boots: 20364, weapon: 32116, shield: 18692, pet: 15133, d1: 34613 } },
];
// Those of the "Builds seen in videos" page: every place is named there, only the exotic AP and MP may be missing.
/** Ours from end to end, for the classes that lost most of their fights with those of the videos: the best of twelve found by our search, over 60 fights against the 20 classes. They come first. */
const OWN = [
  {"id": "1diff-cra-air", "cls": "cra", "el": ["agi"], "at": "2026-12-30", "t": ["Air, repousse et garde ses distances", "Air, pushes away and keeps its distance"], "slots": {"amulet": 19609, "ring1": 32243, "ring2": 19608, "belt": 19599, "boots": 18007, "hat": 19600, "cloak": 19601, "shield": 32245, "weapon": 32244, "mount": 33023, "d1": 7115, "d2": 7754, "d3": 20286, "d4": 694, "d5": 13828, "d6": 7043}, "points": {"vit": 100, "wis": 0, "str": 0, "int": 0, "cha": 0, "agi": 373}, "exo": {"ring1": "ap"}},
  {"id": "1diff-pandawa-eau", "cls": "pandawa", "el": ["cha"], "at": "2026-12-30", "t": ["Eau, poison et coups au contact", "Water, poison and blows up close"], "slots": {"amulet": 14097, "ring1": 32234, "ring2": 19985, "belt": 14098, "boots": 14099, "hat": 34330, "cloak": 34332, "shield": 32236, "weapon": 34331, "mount": 33037, "d1": 7754, "d2": 694, "d3": 13830, "d4": 7043, "d5": 12716, "d6": 20286}, "points": {"vit": 100, "wis": 0, "str": 0, "int": 0, "cha": 373, "agi": 0}, "exo": {"amulet": "mp", "ring1": "ap"}},
  {"id": "1diff-pandawa-air", "cls": "pandawa", "el": ["agi"], "at": "2026-12-30", "t": ["Air, dégâts et mobilité", "Air, damage and mobility"], "slots": {"amulet": 19609, "ring1": 32243, "ring2": 19608, "belt": 19599, "boots": 18007, "hat": 19600, "cloak": 19601, "shield": 32245, "weapon": 32244, "mount": 33023, "d1": 7115, "d2": 7754, "d3": 20286, "d4": 694, "d5": 13828, "d6": 7043}, "points": {"vit": 100, "wis": 0, "str": 0, "int": 0, "cha": 0, "agi": 373}, "exo": {"ring1": "ap"}},
];
/** Of two gears of a class, the one that wins more in the hands of the computer comes first, however old. */
const BEST = ["ouginak-tetrapleg-i2"];
const SEEN = read("video-builds.json").filter((v) => v.level >= 199).map((v) => ({ id: v.id, cls: v.cls, el: [v.el], by: v.by, yt: v.yt, at: v.at, t: v.t, slots: v.slots, points: v.points, exo: v.exo, draco: v.draco }));

/** Those that win enough against the others: 420 fights between all of them on 30/12/2026, computer against computer. Left out: the weak ones of a class that has better. */
const KEPT = new Set(["bellaphone-maoy-h1", "cra-goatesque", "ecaflip-himala", "ecaflip-timtoobias", "eliotrope-timtoobias", "eniripsa-infi-050-1", "eniripsa-infi-050-2", "enutrof-infi-air-1v1", "enutrof-tetra-feu-1v1", "feca-tetra", "feca-tetra-srambad-1v1", "forgelance-infiniteaz-1", "forgelance-nevalon-1", "huppermage-maoy", "iop-infiniteaz-1", "iop-infiniteaz-2", "osamodas-infi-air-1v1", "ouginak-infiniteaz", "ouginak-tetrapleg-i2", "pandawa-infiniteaz-p1", "roublard-infi-r1", "sacrieur-himala", "sacrieur-spitfire", "sacrieur-infi-1", "sadida-infi-terre-1v1", "sram-infiniteaz-i1", "steamer-infiniteaz-i1", "steamer-infiniteaz-i3", "xelor-infiniteaz-i1", "xelor-infiniteaz-i3", "zobal-infi-1"]);

/**
 * What a level 200 player brings to a real Kolizeum, whatever their class: Ocre, Ivoire, Argenté Scintillant, and a prysmaradite, which most videos leave out.
 * Without them the computer starts about 600 life short. Trophies go first, then the Dofus that matter least to it; those of KEEP go last, the first of the list the very last.
 */
const MUST = [32164, 20286, 7115, 7754];
/** Dofus Vulbis, kept by who has it, and worn by who would start with 5 MP. */
const VULBIS = 6980;
const KEEP = [VULBIS, 694, 739, 7114, 29136, 18043];
const PLACES = ["d1", "d2", "d3", "d4", "d5", "d6"];
function arm(slots, must = MUST) {
  const s = { ...slots };
  const added = [];
  for (const id of must) {
    if (PLACES.some((d) => s[d] === id)) continue;
    const kind = (d) => byId.get(s[d])?.k;
    const cost = (d) => (s[d] == null ? 0 : kind(d) === "trophy" ? 1 : KEEP.includes(s[d]) ? 9 - KEEP.indexOf(s[d]) : 2);
    // One prysmaradite, never two.
    if (byId.get(id).k === "prysma" && PLACES.some((d) => kind(d) === "prysma")) continue;
    const at = PLACES.filter((d) => !MUST.includes(s[d]) && (kind(d) !== "prysma")).sort((a, b) => cost(a) - cost(b))[0];
    s[at] = id;
    added.push(at);
  }
  return { slots: s, added };
}

const MAGE = { ...FULL_MAGE, transcend: false, exo: { ...FULL_MAGE.exo, range: false, max: 2 }, dracoAttack: false, dracoIvory: false, dracoMax: 0 };
const out = [];
// "all": to choose again among all of them.
const all = process.argv[2] === "all";
for (const b of [...NAMED, ...SEEN].filter((x) => all || KEPT.has(x.id)).sort((x, y) => (x.at < y.at ? 1 : -1))) {
  const cls = classes.find((c) => c.s === b.cls);
  const plan = { element: b.el[0], vit: 100 };
  const points = b.points ?? distributePoints(200, cls, plan);
  const hits = b.el.flatMap((el, i) => [raise(el, i ? 1 : 2), raise(DMG[el], i ? 1 : 2)]);
  const objectives = weighed([goal("ap", 12), goal("mp", 5), goal("mp", 6, false), goal("range", 3, false), ...hits, raise("power", 2), raise("dmg", 2), raise("surv", 2), ...Object.entries(b.want ?? {}).map(([k, w]) => raise(k, w))]);
  let best;
  for (let seed = 7; seed < 10; seed++) {
    const it = solve({ level: 200, roll: "max", scrolls: true, cls, points, locked: b.slots, exo: b.exo, draco: b.draco, mage: MAGE, banned: new Set(), objectives, items, byId, setsById, generations: 120, population: 100, seed });
    let r;
    do r = it.next();
    while (!r.done);
    for (const x of r.value) if (!best || x.unmet.length < best.unmet.length || (x.unmet.length === best.unmet.length && x.score > best.score)) best = x;
    if (Object.keys(b.slots).length > 15) break;
  }
  const filled = Object.keys(best.slots).filter((s) => b.slots[s] == null);
  console.log(b.id.padEnd(28), `PA ${best.stats.ap} PM ${best.stats.mp} vit ${best.stats.vit}`, best.unmet.join(), best.blocked.map((i) => `BLOQUÉ ${byId.get(i).n}`).join(), JSON.stringify(best.exo ?? {}), filled.map((s) => byId.get(best.slots[s]).n).join(", "));
  out.push({ id: b.id, cls: b.cls, el: b.el, by: b.by, yt: b.yt, at: b.at, t: b.t, slots: best.slots, points, exo: best.exo, draco: best.draco, ...(filled.length && { filled }), ...((filled.length > 0 || Object.keys(best.exo ?? {}).some((k) => best.exo[k] !== b.exo?.[k])) && { ours: 1 }) });
}
const armed = [...OWN, ...out.filter((b) => BEST.includes(b.id)), ...out.filter((b) => !BEST.includes(b.id))].map((b) => {
  let { slots, added } = arm(b.slots);
  const cls = classes.find((c) => c.s === b.cls);
  const worn = (slots) => ({ id: "g", at: "", note: "", name: b.t[0], level: 200, roll: "max", scrolls: true, cls: b.cls, points: b.points, exo: b.exo, draco: b.draco, slots });
  if (computeBuild(worn(slots), byId, setsById, cls).stats.mp < 6) {
    const quick = arm(b.slots, [...MUST, VULBIS]);
    // Some pieces refuse a sixth MP.
    if (wearable(worn(quick.slots), byId, setsById, cls) === null) ({ slots, added } = quick);
  }
  const filled = [...new Set([...(b.filled ?? []), ...added])];
  return { ...b, slots, ...(b.by && filled.length && { filled, ours: 1 }) };
});
writeFileSync(process.env.OUT ?? new URL("rivals.json", DATA), JSON.stringify(armed));
await vite.close();
