import { CLASSES, CLASS_SPECS } from "@/games/wow/classes";
import { classify, type Effect, type PatchDay, type PatchLine } from "./parse";

export type Change = {
  text: string;
  notes: string[];
  effect: Effect;
  /** Group headers between the class (or section) and the line: a spec, a talent tree, a boss. */
  context: string[];
  /** A developers' note among the changes: shown muted, never counted. */
  dev?: boolean;
  /** Blizzard's French wording of the same line (text, notes, and the headers after the class and spec). */
  fr?: { text: string; notes: string[]; context: string[] };
};
export type SpecChanges = { spec: string | null; changes: Change[] };
export type ClassChanges = { cls: string; specs: SpecChanges[]; verdict: "buff" | "nerf" | "mixed" | "change" | "fix" };
export type OtherSection = { name: string; frName?: string; changes: Change[] };
export type DayChanges = { date: string | null; general: Change[]; classes: ClassChanges[]; others: OtherSection[]; counts: Record<Effect, number> };

const CLASS_SECTION = /^(classes?|class (?:tuning|changes|balance)|class and specialization changes|class & specialization changes|class tuning)$/i;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const CLASS_BY_NORM = new Map(CLASSES.map((c) => [norm(c), c]));

const toChange = (l: PatchLine, context: string[]): Change => ({
  text: l.text,
  notes: l.notes,
  effect: l.dev ? "change" : classify(l.text),
  context,
  ...(l.dev ? { dev: true } : {}),
  ...(l.fr ? { fr: { text: l.fr.text, notes: l.fr.notes, context: l.fr.path.slice(l.fr.path.length - context.length) } } : {}),
});
/** Outside the class changes a "reduced" or "increased" is about a monster or an item, not about player power: only fixes are told apart. */
const toOther = (l: PatchLine): Change => ({ ...toChange(l, l.path), effect: !l.dev && classify(l.text) === "fix" ? "fix" : "change" });

function verdictOf(all: Change[]): ClassChanges["verdict"] {
  const changes = all.filter((c) => !c.dev);
  const b = changes.filter((c) => c.effect === "buff").length;
  const n = changes.filter((c) => c.effect === "nerf").length;
  if (b && n) return "mixed";
  if (b) return "buff";
  if (n) return "nerf";
  return changes.some((c) => c.effect === "change") ? "change" : "fix";
}

/** One day of a post sorted for reading: class changes by class and specialization, the rest by section. Pure. */
export function groupDay(day: PatchDay): DayChanges {
  const general: Change[] = [];
  const byClass = new Map<string, Map<string | null, Change[]>>();
  const others: OtherSection[] = [];
  for (const s of day.sections) {
    const isClass = CLASS_SECTION.test(s.name);
    const rest: Change[] = [];
    for (const l of s.lines) {
      const cls = isClass || !s.name ? CLASS_BY_NORM.get(norm(l.path[0] ?? "")) : undefined;
      if (cls) {
        const specNorm = norm(l.path[1] ?? "");
        const spec = CLASS_SPECS[cls]?.find((x) => norm(x) === specNorm) ?? null;
        const context = l.path.slice(spec ? 2 : 1);
        const specs = byClass.get(cls) ?? new Map<string | null, Change[]>();
        specs.set(spec, [...(specs.get(spec) ?? []), toChange(l, context)]);
        byClass.set(cls, specs);
      } else if (isClass) general.push(toChange(l, l.path));
      else rest.push(toOther(l));
    }
    if (rest.length) others.push({ name: s.name, frName: s.frName, changes: rest });
  }
  const classes: ClassChanges[] = CLASSES.filter((c) => byClass.has(c)).map((cls) => {
    const specs = [...(byClass.get(cls) ?? [])].sort(([a], [b]) => (a === null ? -1 : b === null ? 1 : (CLASS_SPECS[cls]?.indexOf(a) ?? 0) - (CLASS_SPECS[cls]?.indexOf(b) ?? 0))).map(([spec, changes]) => ({ spec, changes }));
    return { cls, specs, verdict: verdictOf(specs.flatMap((x) => x.changes)) };
  });
  const all = [...general, ...classes.flatMap((c) => c.specs.flatMap((s) => s.changes))].filter((c) => !c.dev);
  const fixesElsewhere = others.flatMap((o) => o.changes).filter((c) => c.effect === "fix").length;
  const counts: Record<Effect, number> = { buff: 0, nerf: 0, fix: 0, change: 0 };
  for (const c of all) counts[c.effect]++;
  counts.fix += fixesElsewhere;
  return { date: day.date, general, classes, others, counts };
}
