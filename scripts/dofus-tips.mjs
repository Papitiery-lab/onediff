// Class tips from the videos of "Dans la tête du TOP 1", read and checked in knowledge/ (branch savoir-dofus-top1-2026-12-28).
// node scripts/dofus-tips.mjs <folder of the lot-*.json files>
// Tips marked doubtful by the check are left out. Prints what it kept.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("Folder of the lots?");
const slugs = JSON.parse(readFileSync("src/games/dofus/data/classes.json", "utf8")).map((c) => c.s);
const KIND = { build: "stuff", plan: "plan", counter: "matchup", reflex: "reflex", tip: "tip" };
/** Who each video is about. */
const VIDEO = {
  "2rDmzHa96-A": "sacrieur", qR1br4pcafg: "iop", Eha3pUkTKbE: "steamer", wY8SX1klpds: "steamer", cIS7xEml1Ac: "huppermage", hgJZg0BITIM: "pandawa",
  "tDXep87-ngA": "zobal", kjX0fqFH_fg: "sram", Jz8firCH_7c: "cra", LQW2GN9w3JI: "sadida", "e-Btg9h9JCo": "xelor",
};
const LEVEL = { low: 0, mid: 1, high: 2 };
const out = {};
let left = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort())
  for (const x of JSON.parse(readFileSync(join(dir, f), "utf8"))) {
    if (x.verif === "douteux") { left++; continue; }
    const cls = VIDEO[x.video];
    if (!cls) throw new Error(`Unknown video ${x.video}`);
    // "Sacrieur (1v1) : la voie terre" becomes "La voie terre": the page already names the class.
    const bare = x.title.replace(/^[^:]*\(1v1\) : /, "");
    const others = [...new Set(x.tags)].filter((t) => slugs.includes(t) && t !== cls);
    const mirror = x.tags.includes("miroir");
    const vs = x.kind === "counter" ? (others.length === 1 ? others[0] : mirror && !others.length ? cls : undefined) : undefined;
    const kind = x.tags.includes("erreur") ? "mistake" : x.kind === "counter" && !vs ? "tip" : KIND[x.kind];
    (out[cls] ??= []).push({
      kind, title: bare[0].toUpperCase() + bare.slice(1), text: { fr: x.fr, en: x.en }, ...(x.steps.length ? { steps: x.steps } : {}), level: LEVEL[x.level],
      ...(kind === "matchup" ? { vs } : {}), source: { video: x.video, creator: x.channel, player: x.invite },
    });
  }
writeFileSync("src/games/dofus/data/advice.json", JSON.stringify(out) + "\n");
console.log(Object.entries(out).map(([c, l]) => `${c} ${l.length}`).join(", "), `; left out: ${left}`);
