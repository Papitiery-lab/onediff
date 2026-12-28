// Composes the "1DIFF" builds of the gallery (src/games/dofus/data/starters.json) with our own gear search.
// Run it again after a new items.json: node scripts/dofus-starters.mjs
// The names, styles and levels are ours; the search is seeded, so the same data gives the same builds.
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const DATA = new URL("../src/games/dofus/data/", import.meta.url);
const read = (n) => JSON.parse(readFileSync(new URL(n, DATA), "utf8"));
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
const { solve, distributePoints } = await vite.ssrLoadModule("/src/games/dofus/solver.ts");
const { wearable } = await vite.ssrLoadModule("/src/games/dofus/gallery.ts");

const items = read("items.json");
const classes = read("classes.json");
const byId = new Map(items.map((i) => [i.i, i]));
const setsById = new Map(read("sets.json").map((s) => [s.i, s]));
const old = read("starters.json");

const least = (stat, value) => ({ stat, mode: "atLeast", value, weight: 1, strict: true });
const best = (stat, weight) => ({ stat, mode: "maximize", value: 0, weight, strict: false });
const DMG = { int: "dmgFire", cha: "dmgWater", str: "dmgEarth", agi: "dmgAir" };
/** What each style looks for. AP and MP goals follow the level: a level 100 character cannot wear what a level 200 one does. */
const goals = (style, el, level) => {
  const [ap, mp] = level >= 199 ? [11, 5] : level >= 150 ? [10, 5] : [9, 4];
  const hit = (w) => [best(el, 2 * w), best("power", 2 * w), best("dmg", 8 * w), best(DMG[el], 8 * w)];
  // Nobody plays with less range or less critical chance than a bare character.
  const floor = [least("range", level >= 199 ? 3 : 1), least("crit", 0)];
  const own = {
    mobile: [least("ap", ap), least("mp", level >= 150 ? 6 : 5), best("surv", 1), ...hit(1)],
    ap12: [least("ap", 12), least("mp", mp), best("surv", 1), ...hit(1)],
    tank: [least("ap", ap - 1), least("mp", mp), best("surv", 4), ...hit(0.5)],
    damage: [least("ap", ap), least("mp", mp), best("surv", 0.3), ...hit(3)],
    crit: [least("ap", ap), least("mp", mp), best("crit", 60), best("critDmg", 16), best("surv", 0.3), ...hit(1.5)],
    retrait: [least("ap", ap), least("mp", mp), best("apLoss", 40), best("mpLoss", 40), best("wis", 3), best("surv", 1), ...hit(0.5)],
    distance: [least("ap", ap), least("mp", mp), least("range", 5), best("rangedDmg", 80), best("surv", 0.5), ...hit(2)],
  }[style];
  return [...own, ...floor.filter((f) => !own.some((o) => o.stat === f.stat))];
};

const seen = new Set();
const out = [];
for (const b of old) {
  const cls = classes.find((c) => c.s === b.cls);
  const plan = { element: b.element, vit: b.points.vit };
  const points = distributePoints(b.level, cls, plan);
  let next;
  // A few seeds: one search in twenty misses a goal another one reaches.
  for (let seed = 7; seed < 12 && !next; seed++) {
    const it = solve({ level: b.level, roll: "max", scrolls: true, cls, plan, locked: {}, banned: new Set(), objectives: goals(b.style, b.element, b.level), items, byId, setsById, generations: 120, population: 100, seed });
    let r;
    do r = it.next();
    while (!r.done);
    next = r.value
      .filter((x) => !x.unmet.length && !seen.has(Object.values(x.slots).sort().join()))
      .map((x) => ({ x, b: { ...b, roll: "max", scrolls: true, slots: x.slots, points, at: "2026-12-27T00:00:00.000Z" } }))
      .find(({ b: c }) => wearable(c, byId, setsById, cls) === null);
  }
  if (!next) {
    throw new Error(`no wearable build for ${b.id}`);
  }
  seen.add(Object.values(next.x.slots).sort().join());
  const s = next.x.stats;
  console.log(b.id.padEnd(30), `PA ${s.ap} PM ${s.mp} PO ${s.range} vit ${s.vit} ${b.element} ${s[b.element]} pui ${s.power} dmg ${s.dmg}+${s[DMG[b.element]]} crit ${s.crit}`, Object.keys(next.x.slots).length);
  // The mode the site filters by: the element it was made for, and its style when it has one.
  const st = { tank: "tank", retrait: "removal" }[b.style];
  out.push({ ...next.b, mode: { el: [b.element], ...(st ? { st: [st] } : {}) } });
}
writeFileSync(new URL("starters.json", DATA), JSON.stringify(out));
await vite.close();
