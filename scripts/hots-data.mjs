// Builds src/games/hots/data/heroes.json and public/hots/heroes/*.png from a clone of
// https://github.com/heroespatchnotes/heroes-talents (MIT):  node scripts/hots-data.mjs /path/to/heroes-talents
import { readFileSync, readdirSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const src = process.argv[2];
if (!src) throw new Error("usage: node scripts/hots-data.mjs <heroes-talents clone>");
mkdirSync("public/hots/heroes", { recursive: true });
const heroes = [];
for (const file of readdirSync(join(src, "hero")).filter((f) => f.endsWith(".json")).sort()) {
  const d = JSON.parse(readFileSync(join(src, "hero", file), "utf8"));
  const abilities = Object.values(d.abilities)
    .flat()
    .map((a) => ({ name: a.name, text: a.description, key: a.hotkey ?? null, cd: a.cooldown ?? null, mana: a.manaCost ?? null, kind: a.type }));
  const talents = Object.entries(d.talents).map(([level, list]) => ({
    level: Number(level),
    list: list.map((t) => ({ name: t.name, text: t.description, key: t.type, cd: t.cooldown ?? null })),
  }));
  heroes.push({ slug: d.shortName, name: d.name, role: d.role, sub: d.expandedRole, melee: d.type === "Melee", released: d.releaseDate, abilities, talents });
  copyFileSync(join(src, "images", "heroes", d.icon), `public/hots/heroes/${d.shortName}.png`);
}
writeFileSync("src/games/hots/data/heroes.json", JSON.stringify(heroes));
console.log(heroes.length, "heroes");
