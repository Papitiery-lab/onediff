import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { getFrench } from "../data/catalog";
import { applyPatchFixes } from "../data/patch-fixes";
import { getToolUnits } from "../tools/units";
import type { QuizCosts, QuizFacts, QuizItem, QuizUnit } from "./types";

/**
 * The game data the quiz asks about, from https://data.aoe4world.com (MIT licence): units, buildings and the
 * technologies that matter (shared by most civilizations, or an age-up). Questions are generated from it, so they
 * follow each patch with no extra work. Cached for days and small (only the numbers asked).
 */

type RawItem = {
  id: string;
  baseId: string;
  name: string;
  age: number;
  civs: string[];
  displayClasses?: string[];
  costs?: Partial<QuizCosts> & { total?: number };
  hitpoints?: number;
  icon?: string;
};

const costsOf = (c: RawItem["costs"]): QuizCosts => ({
  food: c?.food ?? 0, wood: c?.wood ?? 0, gold: c?.gold ?? 0, stone: c?.stone ?? 0, oliveoil: c?.oliveoil ?? 0, time: c?.time ?? 0,
});

/** "Advance to Age III" or "Age III - Military Landmark": the age this item leads to. */
export function ageUpTarget(classes: string[] = []): number | undefined {
  for (const c of classes) {
    const m = /(?:Advance to Age|^Age) (II|III|IV)\b/.exec(c);
    if (m) return { II: 2, III: 3, IV: 4 }[m[1]];
  }
  return undefined;
}

async function rawItems(file: "buildings" | "technologies"): Promise<RawItem[]> {
  const res = await fetch(`https://data.aoe4world.com/${file}/all-unified.json`, { cache: "no-store", headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
  const data = (await res.json()) as { data: { variations: RawItem[] }[] };
  return applyPatchFixes(data.data.flatMap((d) => d.variations));
}

/** "logistique (Aile…)" → "Logistique (Aile…)". */
const cap = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Variations with the same numbers are merged (civs added up), like the tools do for units. */
function mergeItems(items: QuizItem[]): QuizItem[] {
  const out = new Map<string, QuizItem>();
  for (const it of items) {
    const key = JSON.stringify([it.kind, it.baseId, it.age, it.costs, it.hp ?? 0]);
    const seen = out.get(key);
    if (seen) seen.civs = [...new Set([...seen.civs, ...it.civs])];
    else out.set(key, { ...it, civs: [...it.civs] });
  }
  return [...out.values()];
}

export function toQuizItems(kind: QuizItem["kind"], raw: RawItem[], names: Record<string, { name?: string }>): QuizItem[] {
  const items: QuizItem[] = [];
  for (const r of raw) {
    if (!r.costs || !r.civs?.length) continue;
    const ageUp = ageUpTarget(r.displayClasses);
    const landmark = kind === "building" && (r.displayClasses ?? []).some((c) => /landmark/i.test(c));
    // Technologies: only the ones most civilizations share, and the age-ups (Ayyubid wings, Templar commanderies, Golden Horde).
    if (kind === "tech" && !ageUp && r.civs.length < 10) continue;
    if (r.baseId === "capital-town-center") continue;
    const fr = cap(names[r.baseId]?.name?.replace(/\s*\n\s*/g, " "));
    items.push({
      kind, baseId: r.baseId, name: fr ?? r.name, nameEn: r.name, age: r.age, civs: r.civs, costs: costsOf(r.costs),
      hp: kind === "building" ? r.hitpoints : undefined, ageUp, landmark, icon: r.icon ?? "",
    });
  }
  return mergeItems(items);
}

export function toQuizUnits(units: Awaited<ReturnType<typeof getToolUnits>>): QuizUnit[] {
  return units.map((u) => ({
    baseId: u.baseId, name: u.name, nameEn: u.nameEn ?? u.name, age: u.age, civs: u.civs, hp: u.hitpoints, armor: u.armor,
    weapons: u.weapons.map((w) => ({ type: w.type, damage: w.damage, range: w.range, mods: w.modifiers.map((m) => ({ classes: m.classes, value: m.value })) })),
    costs: { food: u.costs.food, wood: u.costs.wood, gold: u.costs.gold, stone: u.costs.stone, oliveoil: u.costs.oliveoil, time: u.costs.time },
    icon: u.icon,
  }));
}

/** Downloads and trims the data (called once a day by questions.ts, which keeps the result in memory). */
export async function loadQuizFacts(): Promise<QuizFacts> {
  const [units, buildings, techs, fr] = await Promise.all([
    getToolUnits(), rawItems("buildings"), rawItems("technologies"), getFrench().catch(() => ({ units: {}, buildings: {}, technologies: {} })),
  ]);
  return {
    units: toQuizUnits(units),
    items: [...toQuizItems("building", buildings, fr.buildings), ...toQuizItems("tech", techs, fr.technologies)],
  };
}
