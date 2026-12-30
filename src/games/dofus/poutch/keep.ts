/** Spells and items changed without leaving the fight: which build receives the change. */
import { newBuild, type Build } from "../model";
import { PASTED } from "../pasted";
import type { AnyBuild } from "./setup";

/** As many builds as an account keeps. */
export const MAX_BUILDS = 60;
/** `saved`: one of the player's builds is updated. `copy`: a new one joins them. `trial`: it lasts as long as the page. */
export type Changed = { build: Build; how: "saved" | "copy" | "trial" };

export function changed(build: AnyBuild | null, cls: string, patch: Partial<Build>, { saved, id, now, name }: {
  saved: readonly AnyBuild[]; /** The id, date and name of a copy. */ id: string; now: string; name: string;
}): Changed {
  const same = !!build && (!build.cls || build.cls === cls);
  const next: Build = { ...newBuild(id), ...(build as Build | null), ...(build && !same ? { spells: undefined, deck: undefined } : {}), ...patch, cls, at: now };
  if (build?.id === PASTED) return { build: next, how: "trial" };
  if (same && saved.some((b) => b.id === build.id)) return { build: next, how: "saved" };
  const copy: Build = { ...next, id, name, source: undefined, craft: undefined };
  // Nothing worn is not a build to keep, and a full list would lose its oldest one.
  return Object.values(copy.slots).some((x) => x != null) && saved.length < MAX_BUILDS ? { build: copy, how: "copy" } : { build: { ...copy, id: PASTED }, how: "trial" };
}

/** Where the cross of a fight leads: the build it was opened from (`?b=`), else the home of the game. */
export function backTo(search: string): string {
  const b = new URLSearchParams(search).get("b");
  // The trial comes from the draft La Forge still holds.
  return !b ? "/dofus" : b === "essai" ? "/dofus/la-forge" : `/dofus/la-forge?b=${encodeURIComponent(b)}`;
}
