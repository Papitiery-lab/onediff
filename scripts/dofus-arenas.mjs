// Builds src/games/dofus/data/arenas.json from DofusDB: the cells of the Kolizeum duel arenas (where one stands, what blocks, where each side starts).
// Only the plan of the cells is kept, no picture: the board is drawn by 1DIFF. Run: node scripts/dofus-arenas.mjs
import { writeFileSync } from "node:fs";

const API = "https://api.beta.dofusdb.fr";
const get = async (path) => {
  for (let k = 0; ; k++) {
    const r = await fetch(`${API}${path}`, { headers: { "User-Agent": "1DIFF data snapshot (onediff.app)" } });
    if (r.ok) return r.json();
    if (k === 3) throw new Error(`${r.status} ${path}`);
    await new Promise((f) => setTimeout(f, 1000 * 2 ** k));
  }
};

const COLS = 14;
const cellOf = (i) => { const r = Math.floor(i / COLS), c = i % COLS, odd = r % 2; return [(r + 2 * c + odd) / 2, (r - 2 * c - odd) / 2]; };
const idOf = new Map(Array.from({ length: 560 }, (_, i) => [cellOf(i).join(), i]));
const next = (i, steps) => steps.map(([dx, dy]) => { const [x, y] = cellOf(i); return idOf.get([x + dx, y + dy].join()); }).filter((j) => j !== undefined);
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AROUND = [...SIDES, [1, 1], [-1, -1], [1, -1], [-1, 1]];

const list = await get("/map-positions?name.fr%5B%24regex%5D=Koliz%C3%A9um%20duel&%24limit=50");
const arenas = [];
const missing = [];
for (const m of list.data) {
  const roman = m.name.fr.match(/([IVX]+)$/)?.[1];
  // Some arenas have no plan in the source: left out, and listed below.
  const map = (await get(`/maps/?id=${m.id}`)).data?.[0];
  if (!map) { missing.push(roman); continue; }
  const at = (k) => map.cells.flatMap((c, i) => (c[k] ? [i] : []));
  const [blue, red] = [at("blue"), at("red")];
  const open = (i) => map.cells[i].mov && !map.cells[i].nonWalkableDuringFight;
  // The cells a fighter can reach: the rest is scenery.
  const field = new Set([blue[0]]);
  for (const i of field) for (const j of next(i, SIDES)) if (open(j)) field.add(j);
  if (!field.has(red[0])) throw new Error(`${roman}: the two sides cannot meet`);
  const wall = map.cells.flatMap((c, i) => (!c.los && !field.has(i) && next(i, AROUND).some((j) => field.has(j)) ? [i] : []));
  const rows = Array.from({ length: 40 }, (_, r) => Array.from({ length: COLS }, (_, c) => { const i = r * COLS + c; return field.has(i) ? "." : wall.includes(i) ? "#" : " "; }).join("").trimEnd());
  while (!rows.at(-1)) rows.pop();
  arenas.push({ id: m.id, name: roman, read: map.updatedAt.slice(0, 10), blue, red, rows });
}
const value = (r) => [...r].reduce((n, c, i, a) => { const v = { I: 1, V: 5, X: 10 }; return n + (v[c] < (v[a[i + 1]] ?? 0) ? -v[c] : v[c]); }, 0);
arenas.sort((a, b) => value(a.name) - value(b.name));
writeFileSync(new URL("../src/games/dofus/data/arenas.json", import.meta.url), `${JSON.stringify(arenas, null, 1)}\n`);
console.log(`${arenas.length} arenas: ${arenas.map((a) => a.name).join(", ")}. No plan for ${missing.join(", ")}.`);
