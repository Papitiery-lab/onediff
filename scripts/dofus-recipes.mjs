// Builds src/games/dofus/data/recipes.json from the raw dofusdude files: how each item of our catalog is crafted, and how its craftable ingredients are.
// Run: DOFUS_RAW=/folder/of/the/raw/files node scripts/dofus-recipes.mjs   (after dofus-snapshot.mjs, at each Dofus update).
import { readFileSync, writeFileSync } from "node:fs";
import { table } from "./dofus-raw.mjs";

const DATA = new URL("../src/games/dofus/data/", import.meta.url);
const all = new Map(table("recipes").map((r) => [r.resultId, r]));
const thing = new Map(table("items").filter((x) => x.typeId !== undefined).map((x) => [x.id, x]));
const typeOf = new Map(table("item_types").map((x) => [x.id, x]));
const jobOf = new Map(table("jobs").map((x) => [x.id, x]));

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
  jobs[r.jobId] = [jobOf.get(r.jobId).name.fr, jobOf.get(r.jobId).name.en];
  for (const x of r.ingredientIds) {
    const g = thing.get(x);
    if (!g) throw new Error(`Ingredient ${x} of ${id} has no name`);
    things[x] = [g.name.fr, g.name.en, g.iconId, g.level, g.typeId];
    types[g.typeId] = [typeOf.get(g.typeId).name.fr, typeOf.get(g.typeId).name.en];
    todo.push(x);
  }
}
writeFileSync(new URL("recipes.json", DATA), JSON.stringify({ jobs, types, things, recipes }));
console.log({ recipes: Object.keys(recipes).length, things: Object.keys(things).length, catalog: catalog.length, crafted: catalog.filter((i) => recipes[i.i]).length });
