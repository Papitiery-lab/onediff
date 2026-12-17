import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { FactsById } from "@/games/aoe4/coach/coach";

/**
 * « Bilan de la semaine » (Martin, 17/12): the week in a few figures, and the same as a short text
 * to paste on Discord. Read from what Ma progression already loads (games of the week, their facts).
 */
export type WeekRecap = {
  games: number;
  wins: number;
  losses: number;
  /** Mean 1DIFF rating of the week's analysed games, and of the games before it (null without any). */
  rating: number | null;
  before: number | null;
  mvps: number;
  ratingGain: number | null;
  goalsDone: number;
  goalsTotal: number;
  best: { rating: number; civ: string; map: string } | null;
};

const mean = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

export function weekRecap(week: AccountGame[], earlier: AccountGame[], facts: FactsById, goals: { done: boolean }[]): WeekRecap {
  const ratingOf = (g: AccountGame) => facts.get(g.game.game_id)?.extra?.rating ?? null;
  const rated = week.map((g) => ({ g, r: ratingOf(g) })).filter((x): x is { g: AccountGame; r: number } => x.r !== null);
  const top = [...rated].sort((a, b) => b.r - a.r)[0];
  return {
    games: week.length,
    wins: week.filter((g) => g.me?.result === "win").length,
    losses: week.filter((g) => g.me?.result === "loss").length,
    rating: mean(rated.map((x) => x.r)),
    before: mean(earlier.map(ratingOf).filter((x): x is number => x !== null)),
    mvps: week.filter((g) => facts.get(g.game.game_id)?.extra?.mvp).length,
    ratingGain: week.some((g) => typeof g.me?.rating_diff === "number") ? week.reduce((n, g) => n + (g.me?.rating_diff ?? 0), 0) : null,
    goalsDone: goals.filter((g) => g.done).length,
    goalsTotal: goals.length,
    best: top ? { rating: top.r, civ: top.g.me?.civilization ?? "", map: top.g.game.map } : null,
  };
}

/** The recap as a few lines to paste (Discord, a message): only what is known, no empty figure. */
export function recapText(r: WeekRecap, lang: "fr" | "en", civName: (slug: string) => string, url: string): string {
  const en = lang === "en";
  const lines = [en ? "My AoE IV week on 1DIFF" : "Ma semaine AoE IV sur 1DIFF"];
  lines.push(en ? `${r.games} games · ${r.wins} W / ${r.losses} L` : `${r.games} parties · ${r.wins} V / ${r.losses} D`);
  if (r.ratingGain !== null) lines.push(`${en ? "Elo" : "Elo"} ${r.ratingGain >= 0 ? "+" : "−"}${Math.abs(r.ratingGain)}`);
  if (r.rating !== null) {
    const diff = r.before !== null ? r.rating - r.before : null;
    lines.push(`${en ? "Average 1DIFF score" : "Note 1DIFF moyenne"} ${r.rating}${diff ? ` (${diff > 0 ? "+" : "−"}${Math.abs(diff)} ${en ? "vs before" : "vs avant"})` : ""}`);
  }
  if (r.mvps > 0) lines.push(`MVP ×${r.mvps}`);
  if (r.goalsTotal > 0) lines.push(en ? `Weekly goals: ${r.goalsDone}/${r.goalsTotal}` : `Objectifs : ${r.goalsDone}/${r.goalsTotal}`);
  if (r.best) lines.push(en ? `Best game: ${r.best.rating} with ${civName(r.best.civ)} on ${r.best.map}` : `Meilleure partie : ${r.best.rating} en ${civName(r.best.civ)} sur ${r.best.map}`);
  lines.push(url);
  return lines.join("\n");
}
