import { tl, analysisLang, lz } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { counterUnits, type Composition, type DataUnit } from "@/games/aoe4/data/counters";
import { dataKey, label } from "@/games/aoe4/data/names";
import { itemKey } from "./game";

/**
 * Army compositions per phase, compared with the best counters to the enemy army.
 *
 * In team games aoe4world does not say who killed what, so each side's production is
 * compared with what the other side built in the same phase. Scores come from
 * counterUnits() (data/counters.ts): > 1 means the unit wins the trade against the enemy
 * army for the same resources, < 1 that it loses it.
 */

export type UnitCount = { key: string; label: string; count: number };
export type Rated = { key: string; label: string; score: number; reason?: string };
export type PlayerComposition = {
  name: string;
  civilization: string;
  produced: (UnitCount & { score: number | null })[];
  /** Geometric mean of the produced units' scores, weighted by number produced. */
  score: number | null;
  /** Best units of the player's civilization at this age against the enemy army. */
  best: Rated[];
  /** Ideal mix against the enemy army (backlog 04/12): the best counters, each with its share of the army (0 to 1). */
  ideal: (Rated & { share: number })[];
  /** Share of the units produced (in number) that hold the trade against the enemy army (not red), null without scores. */
  winning: number | null;
};
export type Side = { team: number; players: PlayerComposition[]; enemy: UnitCount[] };
export type Phase = { age: 2 | 3 | 4; label: string; from: number; to: number; sides: Side[] };

const PHASE_LABEL = lz(() => ({ 2: tl("Âge féodal", "Feudal Age"), 3: tl("Âge des châteaux", "Castle Age"), 4: tl("Âge impérial", "Imperial Age") }) as const);
const NOT_ARMY = /^(mounted_|gilded_)?villager$|^scout$|^trade_cart$/;

function produced(player: SummaryPlayer, from: number, to: number): UnitCount[] {
  const byKey = new Map<string, UnitCount>();
  for (const b of player.buildOrder) {
    if (b.type !== "Unit") continue;
    const key = itemKey(b.icon);
    if (NOT_ARMY.test(key)) continue;
    const count = b.finished.filter((t) => t > from && t <= to).length;
    if (!count) continue;
    const line = byKey.get(key) ?? { key, label: label(key, analysisLang(), { civ: player.civilization, type: "Unit", icon: b.icon }), count: 0 };
    line.count += count;
    byKey.set(key, line);
  }
  return [...byKey.values()].sort((a, b) => b.count - a.count);
}

function merge(lists: UnitCount[][]): UnitCount[] {
  const byKey = new Map<string, UnitCount>();
  for (const u of lists.flat()) {
    const line = byKey.get(u.key) ?? { ...u, count: 0 };
    line.count += u.count;
    byKey.set(u.key, line);
  }
  return [...byKey.values()].sort((a, b) => b.count - a.count);
}

function phaseBounds(summary: GameSummary): { age: 2 | 3 | 4; from: number; to: number }[] {
  const first = (action: string) => {
    const times = summary.players.map((p) => p.actions?.[action]?.[0]).filter((t): t is number => typeof t === "number");
    return times.length ? Math.min(...times) : null;
  };
  const end = summary.duration;
  const castle = first("castleAge") ?? end;
  const imperial = Math.max(first("imperialAge") ?? end, castle);
  return [
    { age: 2 as const, from: 0, to: castle },
    { age: 3 as const, from: castle, to: imperial },
    { age: 4 as const, from: imperial, to: end },
  ].filter((p) => p.to > p.from);
}

const geoMean = (items: { score: number | null; count: number }[]) => {
  let w = 0;
  let s = 0;
  for (const i of items) {
    if (i.score === null || i.score <= 0) continue;
    w += i.count;
    s += i.count * Math.log(i.score);
  }
  return w ? Math.round(Math.exp(s / w) * 100) / 100 : null;
};

/**
 * The ideal army against the enemy one: the counters that win the trade (score >= 1, at most 3), each weighted by
 * how much it wins (score - 1, at least 0.1), in shares rounded to 5 %. Without a winning unit, the best one alone.
 */
export function idealMix<T extends { score: number }>(rated: T[]): (T & { share: number })[] {
  const sorted = [...rated].sort((a, b) => b.score - a.score);
  const winners = sorted.filter((s) => s.score >= 1).slice(0, 3);
  if (winners.length === 0) return sorted.slice(0, 1).map((s) => ({ ...s, share: 1 }));
  const weights = winners.map((s) => Math.max(0.1, s.score - 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map((w) => Math.max(0.05, Math.round((20 * w) / total) / 20));
  // The rounding error goes on the first unit, so the shares add up to 100 %.
  shares[0] = Math.round((shares[0] + 1 - shares.reduce((a, b) => a + b, 0)) * 100) / 100;
  return winners.map((s, i) => ({ ...s, share: shares[i] }));
}

/** Share of the produced units (in number) that hold the trade (score > 0.8, not shown in red); units with no score are left out. */
export function winningShare(produced: { score: number | null; count: number }[]): number | null {
  const scored = produced.filter((u) => u.score !== null);
  const total = scored.reduce((n, u) => n + u.count, 0);
  return total ? Math.round((100 * scored.filter((u) => u.score! > 0.8).reduce((n, u) => n + u.count, 0)) / total) / 100 : null;
}

export function compositionsByPhase(summary: GameSummary, units: DataUnit[], viewer?: number): Phase[] {
  const teams = [...new Set(summary.players.map((p) => Number(p.team)))];
  const mine = summary.players.find((p) => Number(p.profileId) === viewer);
  if (mine) teams.sort((a, b) => Number(b === Number(mine.team)) - Number(a === Number(mine.team)));

  const phases: Phase[] = [];
  for (const { age, from, to } of phaseBounds(summary)) {
    const byTeam = new Map(
      teams.map((t) => [
        t,
        summary.players.filter((p) => Number(p.team) === t).map((p) => ({ p, units: produced(p, from, to) })),
      ]),
    );
    const sides: Side[] = teams.map((team) => {
      const foes = teams.filter((t) => t !== team).flatMap((t) => byTeam.get(t)!);
      const enemy = merge(foes.map((x) => x.units));
      const comp: Composition = Object.fromEntries(enemy.map((u) => [u.key, u.count]));
      // In 1v1 the exact enemy civilization gives its unique stats.
      const enemyCiv = foes.length === 1 ? foes[0].p.civilization : undefined;
      const players = byTeam.get(team)!.map(({ p, units: made }) => {
        const all = enemy.length
          ? counterUnits(units, { enemy: comp, civ: p.civilization, age, enemyCiv, limit: Infinity })
          : [];
        const byKey = new Map(all.map((s) => [s.key, s]));
        const rated = made.map((u) => {
          const s = byKey.get(u.key) ?? byKey.get(dataKey(u.key, p.civilization));
          return { ...u, score: s?.score ?? null };
        });
        return {
          name: p.name,
          civilization: p.civilization,
          produced: rated,
          score: geoMean(rated),
          best: all.slice(0, 3).map((s) => ({ key: s.key, label: label(s.key, analysisLang(), { civ: p.civilization, type: "Unit" }), score: s.score, reason: s.reason })),
          ideal: idealMix(all).map((s) => ({ key: s.key, label: label(s.key, analysisLang(), { civ: p.civilization, type: "Unit" }), score: s.score, reason: s.reason, share: s.share })),
          winning: winningShare(rated),
        };
      });
      return { team, players, enemy };
    });
    if (sides.some((s) => s.players.some((p) => p.produced.length))) {
      phases.push({ age, label: PHASE_LABEL[age], from, to, sides });
    }
  }
  return phases;
}
