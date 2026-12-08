import { tl, analysisLang, lz } from "@/i18n/analysis-lang";
import type { BuildOrder, BuildStepDetail } from "@/games/aoe4/aoe4guides/types";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";

/**
 * A player's game against a reference build order (aoe4guides), minute by minute.
 *
 * Build orders give villager counts per step (food, wood, gold, stone, builders) and a
 * time on some steps only. Steps without a time get one by linear interpolation on the
 * villager count between timed steps (from 0:00 with the starting villagers). The game
 * gives every villager's production time. Villager deaths are not in the summary, so the
 * player's count is the number produced: a raid can make it look higher than it was.
 */

export type Checkpoint = { t: number; villagers: number; estimated: boolean };
export type MinuteRow = { minute: number; reference: number; mine: number; diff: number };
export type AgeRow = { age: 2 | 3 | 4; label: string; reference: number | null; mine: number | null; diff: number | null };
export type BuildComparison = {
  minutes: MinuteRow[];
  ages: AgeRow[];
  /** Minute with the largest villager deficit, if any is 2 or more. */
  worst: MinuteRow | null;
  verdict: string;
};

const START_VILLAGERS = 6;
/** Typical villager production time, used before the first timed step. */
const VILLAGER_TIME = 20;

const parseTime = (s?: string): number | null => {
  const m = s?.trim().match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const num = (s?: string) => {
  const m = s?.match(/\d+/);
  return m ? Number(m[0]) : 0;
};

/** Total villagers a step asks for: its own count, else the sum of the workers per task. */
export function stepVillagers(step: BuildStepDetail): number {
  const explicit = num(step.villagers);
  if (explicit) return explicit;
  return num(step.builders) + num(step.food) + num(step.wood) + num(step.gold) + num(step.stone);
}

type TimedStep = Checkpoint & { index: number };

/** Every step of a build, flattened across age sections, with the age it belongs to. */
function flatSteps(build: BuildOrder) {
  return build.steps.flatMap((sec) => sec.steps.map((st) => ({ st, age: st.age ?? sec.age })));
}

/** Time of each step that asks for villagers: the author's time, else an interpolated one. */
function timeSteps(build: BuildOrder): { start: number; timed: TimedStep[] } {
  const raw = flatSteps(build).map(({ st }, index) => ({ t: parseTime(st.time), villagers: stepVillagers(st), index }));
  const steps = raw.filter((s) => s.villagers > 0);
  const timed: TimedStep[] = [];
  // The first step gives the starting villagers (3 mounted ones for the Jin, 6 for most civs).
  const start = steps[0] && (steps[0].t ?? 0) === 0 ? steps[0].villagers : START_VILLAGERS;
  let prev = { t: 0, villagers: start };
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (s.t !== null) {
      timed.push({ t: s.t, villagers: s.villagers, estimated: false, index: s.index });
      prev = { t: s.t, villagers: s.villagers };
      continue;
    }
    // Next timed step, to interpolate between prev and it on the villager count.
    const next = steps.slice(i + 1).find((x) => x.t !== null && x.villagers > prev.villagers);
    let t: number;
    if (next && next.t !== null && next.villagers !== prev.villagers) {
      t = prev.t + ((s.villagers - prev.villagers) / (next.villagers - prev.villagers)) * (next.t - prev.t);
    } else {
      t = prev.t + Math.max(0, s.villagers - prev.villagers) * VILLAGER_TIME;
    }
    t = Math.max(prev.t, Math.round(t));
    timed.push({ t, villagers: s.villagers, estimated: true, index: s.index });
    prev = { t, villagers: Math.max(prev.villagers, s.villagers) };
  }
  return { start, timed };
}

/** Villager count over time in a build order, sorted by time. */
export function referenceCheckpoints(build: BuildOrder): Checkpoint[] {
  const { start, timed } = timeSteps(build);
  // Keep the count non-decreasing in time: a step that moves villagers lowers no total.
  let max = start;
  return timed
    .sort((a, b) => a.t - b.t)
    .map(({ t, villagers, estimated }) => ({ t, estimated, villagers: (max = Math.max(max, villagers)) }));
}

export type ReferenceStep = {
  t: number;
  /** The author gave no time: it is estimated from the villager count. */
  estimated: boolean;
  /** Villagers the build has at this step (never lower than at the step before). */
  villagers: number;
  age?: number;
  /** aoe4guides HTML: render it with RichText, never as raw HTML. */
  description?: string;
};

/** The steps of a build order in reading order, each with a time, to set next to the game. */
export function referenceSteps(build: BuildOrder): ReferenceStep[] {
  const { start, timed } = timeSteps(build);
  const byIndex = new Map(timed.map((x) => [x.index, x]));
  let t = 0;
  let villagers = start;
  return flatSteps(build)
    .map(({ st, age }, index) => {
      const x = byIndex.get(index);
      const own = x?.t ?? parseTime(st.time);
      // A step without villagers or time happens with the step before it.
      t = Math.max(t, own ?? t);
      villagers = Math.max(villagers, x?.villagers ?? 0);
      return { t, estimated: x ? x.estimated : own === null, villagers, age, description: st.description };
    })
    .filter((s) => s.description?.trim());
}

/** Reference villager count at time t (step function: the last checkpoint reached). */
function referenceAt(points: Checkpoint[], t: number): number {
  let v = points[0]?.villagers ?? START_VILLAGERS;
  for (const p of points) if (p.t <= t) v = p.villagers;
  return v;
}

/** When each villager came out (the starting ones at 0), sorted. Deaths are not in the summary. */
export function villagerTimes(player: SummaryPlayer): number[] {
  return player.buildOrder
    .filter((b) => b.type === "Unit" && /\/units\/(mounted_|gilded_)?villager$/.test(b.icon))
    .flatMap((b) => b.finished)
    .sort((a, b) => a - b);
}

function villagersAt(player: SummaryPlayer, t: number): number {
  return villagerTimes(player).filter((x) => x <= t).length;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const AGE_LABEL = lz(() => ({ 2: tl("Féodal", "Feudal"), 3: tl("Château", "Castle"), 4: tl("Impérial", "Imperial") }) as const);

export function compareToBuild(player: SummaryPlayer, build: BuildOrder, duration: number): BuildComparison | null {
  const points = referenceCheckpoints(build);
  const facts = computeFacts(player);
  const lastRef = Math.max(0, ...points.map((p) => p.t), build.ageTimings?.castle?.t ?? 0);
  const end = Math.min(duration, lastRef + 60);

  const minutes: MinuteRow[] = [];
  for (let m = 1; m * 60 <= end; m++) {
    const reference = referenceAt(points, m * 60);
    const mine = villagersAt(player, m * 60);
    minutes.push({ minute: m, reference, mine, diff: mine - reference });
  }

  const refAge = { 2: build.ageTimings?.feudal?.t, 3: build.ageTimings?.castle?.t, 4: build.ageTimings?.imperial?.t };
  const myAge = { 2: facts.feudalAt, 3: facts.castleAt, 4: facts.imperialAt };
  const ages: AgeRow[] = ([2, 3, 4] as const)
    .map((age) => {
      const reference = refAge[age] ?? null;
      const mine = myAge[age];
      return { age, label: AGE_LABEL[age], reference, mine, diff: reference !== null && mine !== null ? mine - reference : null };
    })
    .filter((a) => a.reference !== null);

  if (minutes.length === 0 && ages.length === 0) return null;

  const worst = minutes.reduce<MinuteRow | null>((w, r) => (r.diff <= -2 && (!w || r.diff < w.diff) ? r : w), null);
  const firstAge = ages.find((a) => a.diff !== null);
  const parts: string[] = [];
  if (firstAge && firstAge.diff !== null) {
    parts.push(
      Math.abs(firstAge.diff) < 10
        ? tl(`${firstAge.label} dans le temps du build`, `${firstAge.label} on build time`)
        : tl(`${firstAge.label} ${mmss(Math.abs(firstAge.diff))} ${firstAge.diff > 0 ? tl("plus tard", "later") : tl("plus tôt", "earlier")} que le build`, `${firstAge.label} ${mmss(Math.abs(firstAge.diff))} ${firstAge.diff > 0 ? tl("plus tard", "later") : tl("plus tôt", "earlier")} than the build`),
    );
  }
  parts.push(
    worst
      ? tl(`le plus gros retard en villageois arrive à ${worst.minute} min (${-worst.diff} de moins)`, `your biggest villager gap comes at ${worst.minute} min (${-worst.diff} fewer)`)
      : tl("villageois au niveau du build ou mieux", "villagers on par with the build or better"),
  );
  const verdict = parts.join(", ");
  return { minutes, ages, worst, verdict: verdict.charAt(0).toUpperCase() + verdict.slice(1) + "." };
}
