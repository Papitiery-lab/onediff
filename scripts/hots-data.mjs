// Builds src/games/hots/data/heroes.json and public/hots/heroes/*.png from a clone of
// https://github.com/heroespatchnotes/heroes-talents (MIT):  node scripts/hots-data.mjs /path/to/heroes-talents
import { readFileSync, readdirSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("usage: node scripts/hots-data.mjs <heroes-talents clone>");
mkdirSync("public/hots/heroes", { recursive: true });
const heroes = [];
for (const file of readdirSync(join(src, "hero")).filter((f) => f.endsWith(".json")).sort()) {
  const d = JSON.parse(readFileSync(join(src, "hero", file), "utf8"));
  const abilities = Object.values(d.abilities)
    .flat()
    .map((a) => ({ name: a.name, text: a.description, key: a.hotkey ?? null, cd: a.cooldown ?? null, mana: a.manaCost ?? null, kind: a.type, icon: a.icon ?? null }));
  const talents = Object.entries(d.talents).map(([level, list]) => ({
    level: Number(level),
    list: list.map((t) => ({ name: t.name, text: t.description, key: t.type, cd: t.cooldown ?? null, icon: t.icon ?? null })),
  }));
  heroes.push({ slug: d.shortName, name: d.name, role: d.role, sub: d.expandedRole, melee: d.type === "Melee", released: d.releaseDate, abilities, talents });
  copyFileSync(join(src, "images", "heroes", d.icon), `public/hots/heroes/${d.shortName}.png`);
}
// Ability and talent icons, shrunk to 48 px WebP (about 1.5 KB each) under public/hots/icons.
mkdirSync("public/hots/icons", { recursive: true });
const icons = new Set(heroes.flatMap((h) => [...h.abilities.map((a) => a.icon), ...h.talents.flatMap((t) => t.list.map((x) => x.icon))]).filter(Boolean));
let missing = 0;
for (const f of icons) {
  try {
    await sharp(join(src, "images", "talents", f)).resize(48, 48).webp({ quality: 80 }).toFile(`public/hots/icons/${f.replace(/\.png$/, "")}.webp`);
  } catch {
    missing++;
  }
}
console.log(icons.size, "icons,", missing, "missing");
writeFileSync("src/games/hots/data/heroes.json", JSON.stringify(heroes));
console.log(heroes.length, "heroes");
