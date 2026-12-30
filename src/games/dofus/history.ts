/** The searches of La Forge, kept in the browser so that a good build is never lost. Pure, so the tests use the same code. */
import { openedAs, type Draft } from "./forge";
import { decodeBuild, encodeBuild, type Build, type ClassInfo } from "./model";
import type { Objective } from "./solver";

export const HISTORY_KEY = "1diff:dofus:forge:history";
/** As many as the browser holds without weighing: a search is under 1 KB. */
export const MAX_SEARCHES = 500;
export type Search = {
  at: string;
  /** The best build found, or the player's own one that the search was about to replace. */
  code: string; own?: true;
  objectives: Objective[];
  /** How many goals with a number were reached. */
  met: [n: number, of: number];
};

export const searchOf = (b: Build, objectives: Objective[], met: { n: number; of: number }, at: string, own = false): Search =>
  ({ at, code: encodeBuild({ ...b, note: "" }), objectives, met: [met.n, met.of], ...(own ? { own: true as const } : {}) });
/** The latest first, never the same build twice. */
export const withSearches = (list: Search[], more: Search[]): Search[] => {
  const seen = new Set<string>();
  return [...more, ...list].filter((s) => !seen.has(s.code) && seen.add(s.code)).slice(0, MAX_SEARCHES);
};
export function readSearches(raw: string | null): Search[] {
  try {
    const l = JSON.parse(raw ?? "[]") as Search[];
    return Array.isArray(l) ? l.filter((s) => s && typeof s.code === "string" && typeof s.at === "string" && Array.isArray(s.objectives) && Array.isArray(s.met)).slice(0, MAX_SEARCHES) : [];
  } catch {
    return [];
  }
}
/** Writes them, with fewer when the browser has no room left. */
export function storeSearches(list: Search[], put: (text: string) => void): Search[] {
  for (let l = list; l.length; l = l.slice(0, Math.floor(l.length / 2))) try { put(JSON.stringify(l)); return l; } catch { /* no room: half as many */ }
  try { put("[]"); } catch { /* nothing can be kept */ }
  return [];
}
/** Back to a search: its build and its goals, as a new build that leaves the saved ones alone. */
export function reopened(d: Draft, s: Search, id: string, classOf: (slug: string) => ClassInfo | undefined): Draft | null {
  const b = decodeBuild(s.code, id);
  if (!b) return null;
  const sex = d.build.cls === b.cls ? d.build.sex : undefined;
  return { ...openedAs(d, { ...b, source: "editor", ...(sex ? { sex } : {}) }, classOf(b.cls)), objectives: s.objectives };
}
