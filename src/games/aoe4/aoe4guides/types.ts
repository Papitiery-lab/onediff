// Shapes returned by the aoe4guides public API (native format, not the overlay one).
// Spec: https://aoe4guides.com/api/api-docs/

export interface BuildStepDetail {
  age?: number;
  time?: string;
  villagers?: string;
  builders?: string;
  food?: string;
  wood?: string;
  gold?: string;
  stone?: string;
  /** HTML with <img> icons and <br>, written by the build's author. */
  description?: string;
  /** HTML note between steps. */
  gameplan?: string;
}

export interface BuildSection {
  /** "age" while playing in an age, "ageUp" while aging up. */
  type: string;
  age?: number;
  gameplan?: string;
  steps: BuildStepDetail[];
}

export interface AgeTiming {
  /** Seconds since the start of the game. */
  t: number;
  /** Estimated rather than measured. */
  e?: boolean;
}

export interface BuildOrder {
  id: string;
  title: string;
  description?: string;
  author?: string;
  authorUid: string;
  civ?: string;
  strategy?: string;
  season?: string;
  map?: string;
  video?: string;
  creatorName?: string;
  views: number;
  likes?: number;
  score: number;
  /** When aoe4guides received it (builds written on 1DIFF carry none). */
  timeCreated?: { _seconds: number };
  ageTimings?: { feudal?: AgeTiming; castle?: AgeTiming; imperial?: AgeTiming };
  steps: BuildSection[];
  /** A build of the 1DIFF editor started from another build: the build it copies, named on its page. */
  remixOf?: { id: string; title: string; author?: string };
  /** Written on 1DIFF from a creator's video (local-builds.ts), not an aoe4guides build. */
  local?: true;
}
