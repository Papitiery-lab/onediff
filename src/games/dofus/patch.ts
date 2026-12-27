/**
 * What changed between two versions of the game: compares two snapshots of our own data (spells, items, sets).
 * Pure functions: scripts/dofus-patch.mjs runs them after a snapshot, the page only shows the result.
 */
import { STAT_BY_ID, type Effect as StatLine, type Item, type ItemSet } from "./model";

export type Verdict = "buff" | "nerf" | "mixed" | "change";
export type Mark = "buff" | "nerf" | "change";
/** One change. `el` is the element of a damage line, `stat` the effect id of an item line, `pieces` the size of a set bonus. */
export type PatchChange = { k: string; a?: string; b?: string; m: Mark; el?: string; stat?: number; pieces?: number };
export type Changed = { i: number; n: string; e: string; v: Verdict; l: PatchChange[] };
export type ChangedSpell = Changed & { c: number; img: string };
export type NewThing = { i: number; n: string; e: string };
export type Patch = {
  version: string;
  from: string;
  /** Day our snapshot saw the new version (YYYY-MM-DD). */
  date: string;
  spells: ChangedSpell[];
  items: (Changed & { ic: number; lvl: number })[];
  sets: Changed[];
  added: { spells: (NewThing & { c: number; img: string })[]; items: (NewThing & { ic: number })[]; sets: NewThing[] };
  removed: { spells: (NewThing & { c: number })[]; items: NewThing[]; sets: NewThing[] };
};

export type SpellRow = { i: number; c: number; n: string; e: string; d: [string, string]; img: string; ap: number; r: [number, number]; cr: number; pt: number; cd: number; line: boolean; los: boolean };
type DamageRow = [string, string, number, number, number, number, number];
type DamageEntry = { s: string; pg?: number; ms?: number; ic?: number; r: [number, number, DamageRow[], DamageRow[], unknown[]][] };
export type Snapshot = { version: string; spells: SpellRow[]; damage: Record<string, DamageEntry>; items: Item[]; sets: ItemSet[] };

const mark = (delta: number): Mark => (delta > 0 ? "buff" : delta < 0 ? "nerf" : "change");
export function verdictOf(l: PatchChange[]): Verdict {
  const up = l.some((x) => x.m === "buff");
  const down = l.some((x) => x.m === "nerf");
  return up && down ? "mixed" : up ? "buff" : down ? "nerf" : "change";
}
const span = (min: number, max: number) => (min === max ? `${min}` : `${min}–${max}`);

/** A number that moved. `good` says which way helps the player who uses it. */
function num(k: string, a: number, b: number, good: 1 | -1, unit = ""): PatchChange[] {
  return a === b ? [] : [{ k, a: `${a}${unit}`, b: `${b}${unit}`, m: mark((b - a) * good) }];
}
/** A limit where 0 means "no limit": having none is the best case. */
function limit(k: string, a: number, b: number): PatchChange[] {
  if (a === b) return [];
  const v = (n: number) => n || Infinity;
  return [{ k, a: a ? `${a}` : "∞", b: b ? `${b}` : "∞", m: mark(v(b) > v(a) ? 1 : -1) }];
}

/** Damage lines at the highest rank. Same number of lines with the same elements: compared one by one; otherwise only "changed". */
function damage(k: string, a: DamageRow[], b: DamageRow[]): PatchChange[] {
  const same = a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1]);
  if (!same) {
    const text = (l: DamageRow[]) => l.map((x) => span(x[2], x[3])).join(" + ") || "0";
    return [{ k, a: text(a), b: text(b), m: "change" }];
  }
  return a.flatMap((x, i) => {
    const y = b[i];
    const out: PatchChange[] = [];
    if (x[2] !== y[2] || x[3] !== y[3]) out.push({ k, el: x[1], a: span(x[2], x[3]), b: span(y[2], y[3]), m: mark(y[2] + y[3] - x[2] - x[3]) });
    if (k === "damage" && (x[4] !== y[4] || x[5] !== y[5] || x[6] !== y[6])) out.push({ k: "zone", el: x[1], m: "change" });
    return out;
  });
}

export function diffSpell(a: SpellRow, b: SpellRow, da?: DamageEntry, db?: DamageEntry): PatchChange[] {
  const out = [
    ...num("ap", a.ap, b.ap, -1),
    ...num("rangeMin", a.r[0], b.r[0], -1),
    ...num("rangeMax", a.r[1], b.r[1], 1),
    ...num("crit", a.cr, b.cr, 1, " %"),
    ...limit("perTurn", a.pt, b.pt),
    ...num("cooldown", a.cd, b.cd, -1),
  ];
  if (a.line !== b.line) out.push({ k: b.line ? "lineOn" : "lineOff", m: b.line ? "nerf" : "buff" });
  if (a.los !== b.los) out.push({ k: b.los ? "losOn" : "losOff", m: b.los ? "nerf" : "buff" });
  if (da && db) {
    out.push(...limit("perTarget", da.pg ?? 0, db.pg ?? 0), ...num("firstTurn", da.ic ?? 0, db.ic ?? 0, -1));
    const [ra, rb] = [da.r.at(-1), db.r.at(-1)];
    // Damage we cannot state on one side is not compared: a number against nothing would read as a buff or a nerf.
    if (ra && rb && da.s !== "x" && db.s !== "x") {
      out.push(...damage("damage", ra[2], rb[2]), ...damage("critDamage", ra[3], rb[3]));
      if (JSON.stringify(ra[4]) !== JSON.stringify(rb[4])) out.push({ k: "bonus", m: "change" });
    }
  }
  if (!out.length && a.d[0] !== b.d[0]) out.push({ k: "text", m: "change" });
  return out;
}

function diffStats(a: StatLine[], b: StatLine[], pieces?: number): PatchChange[] {
  const by = (l: StatLine[]) => new Map(l.map((e) => [e[0], e]));
  const [x, y] = [by(a), by(b)];
  return [...new Set([...x.keys(), ...y.keys()])].flatMap((id) => {
    const [p, q] = [x.get(id), y.get(id)];
    if (p && q && p[1] === q[1] && p[2] === q[2]) return [];
    const sum = (e?: StatLine) => (e ? e[1] + e[2] : 0);
    // Only the statistics we know the meaning of can be called a buff or a nerf.
    const m: Mark = STAT_BY_ID[id] ? mark(sum(q) - sum(p)) : "change";
    return [{ k: "stat", stat: id, a: p ? span(p[1], p[2]) : "0", b: q ? span(q[1], q[2]) : "0", m, ...(pieces ? { pieces } : {}) }];
  });
}

export function diffItem(a: Item, b: Item): PatchChange[] {
  const out = [...num("level", a.l, b.l, -1), ...diffStats(a.f, b.f)];
  if (a.w && b.w) out.push(...num("ap", a.w.ap, b.w.ap, -1), ...num("rangeMin", a.w.r[0], b.w.r[0], -1), ...num("rangeMax", a.w.r[1], b.w.r[1], 1), ...num("crit", a.w.c, b.w.c, 1, " %"), ...limit("perTurn", a.w.m, b.w.m));
  if (JSON.stringify(a.q ?? null) !== JSON.stringify(b.q ?? null)) out.push({ k: "condition", m: "change" });
  return out;
}

export const diffSet = (a: ItemSet, b: ItemSet): PatchChange[] => [...new Set([...Object.keys(a.b), ...Object.keys(b.b)])].flatMap((n) => diffStats(a.b[n] ?? [], b.b[n] ?? [], Number(n)));

function compare<T extends NewThing>(a: T[], b: T[], diff: (x: T, y: T) => PatchChange[]) {
  const [x, y] = [new Map(a.map((t) => [t.i, t])), new Map(b.map((t) => [t.i, t]))];
  return {
    changed: b.flatMap((t) => {
      const old = x.get(t.i);
      const l = old ? diff(old, t) : [];
      return l.length ? [{ t, l, v: verdictOf(l) }] : [];
    }),
    added: b.filter((t) => !x.has(t.i)),
    removed: a.filter((t) => !y.has(t.i)),
  };
}

export function makePatch(a: Snapshot, b: Snapshot, date: string): Patch {
  const thing = ({ i, n, e }: NewThing) => ({ i, n, e });
  const sp = compare(a.spells, b.spells, (x, y) => diffSpell(x, y, a.damage[x.i], b.damage[y.i]));
  const it = compare(a.items, b.items, diffItem);
  const st = compare(a.sets, b.sets, diffSet);
  return {
    version: b.version, from: a.version, date,
    spells: sp.changed.map(({ t, l, v }) => ({ ...thing(t), c: t.c, img: t.img, v, l })),
    items: it.changed.map(({ t, l, v }) => ({ ...thing(t), ic: t.ic, lvl: t.l, v, l })).sort((p, q) => q.lvl - p.lvl),
    sets: st.changed.map(({ t, l, v }) => ({ ...thing(t), v, l })),
    added: { spells: sp.added.map((t) => ({ ...thing(t), c: t.c, img: t.img })), items: it.added.map((t) => ({ ...thing(t), ic: t.ic })), sets: st.added.map(thing) },
    removed: { spells: sp.removed.map((t) => ({ ...thing(t), c: t.c })), items: it.removed.map(thing), sets: st.removed.map(thing) },
  };
}

/** A class is buffed when only buffs touch its spells, nerfed when only nerfs do, adjusted when both do. */
export const classVerdict = (spells: Pick<Changed, "v">[]): Verdict => {
  const has = (v: Verdict) => spells.some((s) => s.v === v);
  return has("mixed") || (has("buff") && has("nerf")) ? "mixed" : has("buff") ? "buff" : has("nerf") ? "nerf" : "change";
};
