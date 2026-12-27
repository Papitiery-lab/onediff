/** Items a player imposes on La Forge: where they go, and why a choice can never be worn. Pure, so the tests use the same code. */
import { CAPS, holds, slotsFor, withExo, type Build, type ClassInfo, type Cond, type Item, type SlotId } from "./model";
import { distributePoints, type Objective, type PointsPlan } from "./solver";

export type Locked = Partial<Record<SlotId, number>>;

/** Imposes an item, on a given place or on the first free one. A pet and a mount replace each other. Null when both rings (or the six relic places) are taken. */
export function addLock(locked: Locked, item: Item, at?: SlotId): { locked: Locked; slot: SlotId } | null {
  const already = (Object.keys(locked) as SlotId[]).find((s) => locked[s] === item.i);
  if (already && !at) return { locked, slot: already };
  const places = slotsFor(item.k);
  const slot = at && places.includes(at) ? at : (places.find((s) => locked[s] == null) ?? (places.length === 1 ? places[0] : undefined));
  if (!slot) return null;
  const next = { ...locked, [slot]: item.i };
  if (already && already !== slot) delete next[already];
  if (slot === "pet") delete next.mount;
  if (slot === "mount") delete next.pet;
  return { locked: next, slot };
}
export function dropLock(locked: Locked, exo: Build["exo"], slot: SlotId): { locked: Locked; exo: Build["exo"] } {
  const next = { ...locked };
  delete next[slot];
  return { locked: next, exo: withExo(exo, slot, null) };
}

/** What La Forge starts from when a player wants to keep pieces of a build: its items, its exos and its points. */
export function fromBuild(b: Build): { cls: string; level: number; roll: Build["roll"]; scrolls: boolean; plan: PointsPlan; locked: Locked; exo: Build["exo"] } {
  const element = (["int", "str", "cha", "agi"] as const).reduce((a, k) => ((b.points[k] || 0) > (b.points[a] || 0) ? k : a));
  return { cls: b.cls, level: b.level, roll: b.roll, scrolls: b.scrolls, plan: { element, vit: b.points.vit || 0 }, locked: { ...b.slots }, exo: b.exo };
}

export type LockIssue =
  /** Items above the character's level, and the level they need. */
  | { kind: "level"; items: Item[]; level: number }
  /** The characteristic points planned do not meet the item's equip condition. */
  | { kind: "points"; items: Item[] }
  /** The AP or MP conditions of these items cannot hold together with the mandatory goals. */
  | { kind: "goals"; items: Item[] }
  | { kind: "prysma"; items: Item[] };

/** Why the imposed items can never be worn as asked. Empty when a search makes sense. */
export function lockIssues(o: { level: number; cls?: ClassInfo; plan: PointsPlan; scrolls: boolean; locked: Locked; objectives: Objective[] }, byId: Map<number, Item>): LockIssue[] {
  const items = Object.values(o.locked).flatMap((id) => byId.get(id as number) ?? []);
  const out: LockIssue[] = [];
  const high = items.filter((i) => i.l > o.level);
  if (high.length) out.push({ kind: "level", items: high, level: Math.max(...high.map((i) => i.l)) });
  const prysma = items.filter((i) => i.k === "prysma");
  if (prysma.length > 1) out.push({ kind: "prysma", items: prysma });

  const points = distributePoints(o.level, o.cls, o.plan);
  const own = (k: keyof typeof points) => points[k] + (o.scrolls ? 100 : 0);
  const base = { 45: own("str"), 13: own("int"), 36: own("agi"), 22: own("cha"), 9: own("vit"), 10: own("wis") };
  const floor = (stat: string) => Math.max(0, ...o.objectives.filter((x) => x.stat === stat && x.mode === "atLeast" && x.strict).map((x) => x.value));
  const possible = (conds: Cond[], ap: number, mp: number) => {
    for (let a = ap; a <= CAPS.ap; a++) for (let m = mp; m <= CAPS.mp; m++) if (conds.every((q) => holds(q, { ...base, 12: a, 8: m }))) return true;
    return false;
  };
  const asking = items.filter((i) => i.q);
  const never = asking.filter((i) => !possible([i.q!], 0, 0));
  if (never.length) out.push({ kind: "points", items: never });
  const rest = asking.filter((i) => !never.includes(i));
  const [ap, mp] = [Math.min(CAPS.ap, floor("ap")), Math.min(CAPS.mp, floor("mp"))];
  if (rest.length && !possible(rest.map((i) => i.q!), ap, mp)) {
    const alone = rest.filter((i) => !possible([i.q!], ap, mp));
    out.push({ kind: "goals", items: alone.length ? alone : rest });
  }
  return out;
}

const KEY: Record<number, string> = { 12: "ap", 8: "mp", 45: "str", 13: "int", 36: "agi", 22: "cha", 9: "vit", 10: "wis" };
/** An equip condition in words: "au moins 300 Force et moins de 12 PA". */
export function conditionText(c: Cond, name: (stat: string) => string, lang: "fr" | "en"): string {
  if (c[0] === "and" || c[0] === "or") {
    const parts = (c.slice(1) as Cond[]).map((x) => ((x[0] === "and" || x[0] === "or") && x[0] !== c[0] ? `(${conditionText(x, name, lang)})` : conditionText(x, name, lang)));
    return parts.join(c[0] === "and" ? (lang === "en" ? " and " : " et ") : lang === "en" ? " or " : " ou ");
  }
  const [id, op, v] = c as [number, "<" | ">" | "=", number];
  const what = name(KEY[id] ?? String(id));
  if (op === ">") return `${lang === "en" ? "at least" : "au moins"} ${v + 1} ${what}`;
  if (op === "<") return `${lang === "en" ? "fewer than" : "moins de"} ${v} ${what}`;
  return `${v} ${what}`;
}
