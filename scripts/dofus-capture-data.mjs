/**
 * Small pictures of the class heads, for the reading of the end screens (src/games/dofus/capture/heads.json).
 * Usage: node scripts/dofus-capture-data.mjs <folder of class_head_images_64, files of dofusdude>
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const classes = new Map(JSON.parse(readFileSync("src/games/dofus/data/classes.json", "utf8")).map((c) => [c.i, c.s]));
const dir = process.argv[2];
const out = [];
for (const f of readdirSync(dir).filter((x) => /^Head_\d+-64\.png$/.test(x)).sort()) {
  const n = Number(f.match(/_(\d+)/)[1]);
  const cls = classes.get(Math.floor(n / 10));
  if (!cls) throw new Error(`No class for ${f}`);
  out.push({ c: cls, p: (await sharp(join(dir, f)).resize(16, 16, { kernel: "cubic" }).ensureAlpha().raw().toBuffer()).toString("base64") });
}
writeFileSync("src/games/dofus/capture/heads.json", `[\n${out.map((x) => JSON.stringify(x)).join(",\n")}\n]\n`);
console.log(out.length, "heads");
