// Builds src/games/dofus/data/recipes.json from DofusDB: how each item of our catalog is crafted, and how its craftable ingredients are.
// Run: node scripts/dofus-recipes.mjs   (after dofus-snapshot.mjs, at each Dofus update).
import { readFileSync, writeFileSync } from "node:fs";

const DATA = new URL("../src/games/dofus/data/", import.meta.url);
const API = "https://api.beta.dofusdb.fr";
const get = async (url) => {
  for (let k = 0; ; k++) {
    const r = await fetch(url, { headers: { "User-Agent": "1DIFF data snapshot (onediff.app)" } });
    if (r.ok) return r.json();
    if (k === 3) throw new Error(`${r.status} ${url}`);
    await new Promise((f) => setTimeout(f, 1000 * 2 ** k));
  }
};

const all = new Map();
const { total } = await get(`${API}/recipes?%24limit=0`);
const starts = Array.from({ length: Math.ceil(total / 50) }, (_, i) => i * 50);
// Four at a time: enough to be done in a minute, gentle enough for a community service.
const worker = async () => {
  for (let s = starts.shift(); s !== undefined; s = starts.shift()) for (const r of (await get(`${API}/recipes?%24limit=50&%24skip=${s}&%24sort%5Bid%5D=1`)).data) all.set(r.resultId, r);
};
await Promise.all([1, 2, 3, 4].map(worker));
if (all.size !== total) throw new Error(`${all.size} recipes read, ${total} announced`);

const catalog = JSON.parse(readFileSync(new URL("items.json", DATA), "utf8"));
const jobs = {}; // job -> [fr, en]
const types = {}; // type -> [fr, en]
const things = {}; // ingredient -> [fr, en, icon, level, type]
const recipes = {}; // item -> [job, ingredient, quantity, ingredient, quantity...]
const todo = catalog.map((i) => i.i);
while (todo.length) {
  const id = todo.pop();
  const r = all.get(id);
  if (!r || recipes[id]) continue;
  recipes[id] = [r.jobId, ...r.ingredientIds.flatMap((x, k) => [x, r.quantities[k]])];
  jobs[r.jobId] = [r.job.name.fr, r.job.name.en];
  for (const x of r.ingredientIds) {
    const g = r.ingredients.find((y) => y.id === x);
    if (!g) throw new Error(`Ingredient ${x} of ${id} has no name`);
    things[x] = [g.name.fr, g.name.en, g.iconId, g.level, g.typeId];
    types[g.typeId] = [g.type.name.fr, g.type.name.en];
    todo.push(x);
  }
}
writeFileSync(new URL("recipes.json", DATA), JSON.stringify({ jobs, types, things, recipes }));
console.log({ recipes: Object.keys(recipes).length, things: Object.keys(things).length, catalog: catalog.length, crafted: catalog.filter((i) => recipes[i.i]).length });
