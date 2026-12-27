// Writes the "Patchs" page of Dofus: what changed between the last committed snapshot and the new one.
// Run, after a game update: node scripts/dofus-snapshot.mjs && node scripts/dofus-patch.mjs   (before committing the new data)
// The page and its menu entry appear with the first patch. Nothing is written when the game version did not move.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const DIR = "src/games/dofus/data/";
const now = (n) => JSON.parse(readFileSync(new URL(`../${DIR}${n}`, import.meta.url), "utf8"));
const before = (n) => JSON.parse(execFileSync("git", ["show", `HEAD:${DIR}${n}`], { maxBuffer: 1 << 28, encoding: "utf8" }));
const load = (read) => ({ version: read("meta.json").version, spells: [...read("spells.json"), ...read("common-spells.json")], damage: read("spell-damage.json"), items: read("items.json"), sets: read("sets.json") });

const [a, b] = [load(before), load(now)];
if (a.version === b.version) {
  console.log(`Same game version (${a.version}): nothing to write.`);
  process.exit(0);
}
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
const { makePatch } = await vite.ssrLoadModule("/src/games/dofus/patch.ts");
await vite.close();
const patch = makePatch(a, b, new Date().toISOString().slice(0, 10));
const all = [patch, ...now("patches.json").filter((p) => p.version !== b.version)].slice(0, 12);
const write = (n, v) => writeFileSync(new URL(`../${DIR}${n}`, import.meta.url), JSON.stringify(v) + "\n");
write("patches.json", all);
write("patch-versions.json", all.map((p) => p.version));
console.log(`${a.version} -> ${b.version}: ${patch.spells.length} spells, ${patch.items.length} items, ${patch.sets.length} sets changed.`);
