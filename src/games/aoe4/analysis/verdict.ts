import { tl, analysisLang, lz } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";
import type { Opportunity } from "./game";

/**
 * "What made the difference", age by age, from the viewer's side.
 *
 * Each age is the stretch from the first player reaching it to the first player
 * reaching the next one (or the end). For each, we read who got there when, the
 * units lost on each side and how the score gap moved: the score curve of the
 * aoe4world summary is sampled every 20 s. The age where the gap moved most
 * against the viewer's team is where the game was lost.
 */

export type Tone = "even" | "lost" | "behind" | "ahead" | "won";
/** Who reached the age first: the viewer's side, the other side, or both within 20 s. */
export type FirstIn = "us" | "them" | "tie";
export type AgeVerdict = { age: string; tone: Tone; verdict: string; detail: string; swing: number; first: FirstIn };
export type GameVerdict = {
  won: boolean;
  solo: boolean;
  ages: AgeVerdict[];
  /** One sentence for the mascot. */
  headline: string;
  /** Short tags of the opponents' mistakes, to use next time. */
  exploit: string[];
};

const AGES = lz(() => [
  { age: tl("Féodal", "Feudal"), key: "feudalAt" },
  { age: tl("Château", "Castle"), key: "castleAt" },
  { age: tl("Impérial", "Imperial"), key: "imperialAt" },
] as const);

/** Share of the average team score under which a swing counts as even. */
export const EVEN_SHARE = 0.08;

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

/** Total score of a player at time t, from the 20 s samples (last sample at or before t). */
export function scoreAt(p: SummaryPlayer, t: number): number {
  const ts = p.resources?.timestamps ?? [];
  const total = (p.resources as { total?: number[] } | undefined)?.total;
  if (!total?.length) return 0;
  let i = -1;
  for (let k = 0; k < ts.length && ts[k] <= t; k++) i = k;
  return i < 0 ? 0 : (total[i] ?? 0);
}

const unitsLost = (p: SummaryPlayer, from: number, to: number) =>
  p.buildOrder
    .filter((b) => b.type === "Unit")
    .reduce((n, b) => n + b.destroyed.filter((t) => t >= from && t < to).length, 0);

export function gameVerdict(summary: GameSummary, profileId: number, opportunities: Opportunity[] = []): GameVerdict | null {
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return null;
  const mine = summary.players.filter((p) => Number(p.team) === Number(me.team));
  const theirs = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  if (theirs.length === 0) return null;
  const won = me.result === "win";
  const solo = mine.length === 1;
  const us = solo ? tl("Toi", "You") : tl("Ton équipe", "Your team");
  const facts = new Map(summary.players.map((p) => [p, computeFacts(p)]));
  const sum = (ps: SummaryPlayer[], v: (p: SummaryPlayer) => number) => ps.reduce((s, p) => s + v(p), 0);
  const gap = (t: number) => Math.round(sum(mine, (p) => scoreAt(p, t)) - sum(theirs, (p) => scoreAt(p, t)));

  const starts = AGES.map(({ key }) => {
    const ts = summary.players.map((p) => facts.get(p)![key]).filter((t): t is number => t !== null);
    return ts.length ? Math.min(...ts) : null;
  });

  const raw = AGES.flatMap(({ age, key }, i) => {
    const from = starts[i];
    if (from === null) return [];
    const to = starts.slice(i + 1).find((t): t is number => t !== null) ?? summary.duration;
    const arrivals = summary.players
      .map((p) => ({ p, at: facts.get(p)![key] }))
      .filter((x): x is { p: SummaryPlayer; at: number } => x.at !== null)
      .sort((a, b) => a.at - b.at);
    const fastest = (ps: SummaryPlayer[]) => arrivals.find((x) => ps.includes(x.p))?.at ?? null;
    const ourAt = fastest(mine);
    const theirAt = fastest(theirs);

    const parts: string[] = [];
    const first = arrivals[0];
    const last = arrivals.at(-1)!;
    if (arrivals.length === summary.players.length && last.at - first.at <= 60)
      parts.push(tl(`Tout le monde arrive en ${age} entre ${clock(first.at)} et ${clock(last.at)}. ${first.p.name} ouvre le plus vite.`, `Everyone reaches ${age} between ${clock(first.at)} and ${clock(last.at)}. ${first.p.name} gets there fastest.`));
    else {
      parts.push(tl(`${first.p.name} y arrive le premier à ${clock(first.at)}.`, `${first.p.name} gets there first at ${clock(first.at)}.`));
      const ours = ourAt === null ? tl("jamais", "never") : clock(ourAt);
      const others = theirAt === null ? tl("jamais", "never") : clock(theirAt);
      parts.push(tl(`${us} : ${ours}, en face : ${others}.`, `${us}: ${ours}, opposing: ${others}.`));
    }
    const lostUs = sum(mine, (p) => unitsLost(p, from, to));
    const lostThem = sum(theirs, (p) => unitsLost(p, from, to));
    if (lostUs + lostThem > 0)
      parts.push(tl(`Pertes jusqu'à ${clock(to)} : ${lostUs} unité${lostUs > 1 ? "s" : ""} ${solo ? tl("de ton côté", "on your side") : tl("de votre côté", "on your side")} contre ${lostThem} en face.`, `Losses up to ${clock(to)}: ${lostUs} unit${lostUs > 1 ? "s" : ""} ${solo ? tl("de ton côté", "on your side") : tl("de votre côté", "on your side")} against ${lostThem} on the other side.`));
    const g0 = gap(from);
    const g1 = gap(to);
    parts.push(tl(`Écart de score : de ${signed(g0)} à ${signed(g1)}.`, `Score gap: from ${signed(g0)} to ${signed(g1)}.`));

    const scale = Math.max(1, (sum(mine, (p) => scoreAt(p, to)) + sum(theirs, (p) => scoreAt(p, to))) / 2);
    const lead: FirstIn =
      ourAt === null && theirAt === null
        ? "tie"
        : theirAt === null || (ourAt !== null && ourAt < theirAt - 20)
          ? "us"
          : ourAt === null || theirAt < ourAt - 20
            ? "them"
            : "tie";
    return [{ age, swing: (g1 - g0) / scale, detail: parts.join(" "), lead }];
  });

  // The age with the worst swing against the viewer (or the best for a win) is the decisive one.
  const decisive = raw.reduce<(typeof raw)[number] | null>((a, x) => {
    const better = won ? x.swing > (a?.swing ?? -Infinity) : x.swing < (a?.swing ?? Infinity);
    return better ? x : a;
  }, null);

  const ages: AgeVerdict[] = raw.map((x) => {
    let tone: Tone = Math.abs(x.swing) <= EVEN_SHARE ? "even" : x.swing > 0 ? "ahead" : "behind";
    if (x === decisive && tone !== "even") tone = won && tone === "ahead" ? "won" : !won && tone === "behind" ? "lost" : tone;
    const verdict = { even: tl("Égalité", "Even"), lost: tl("Le tournant", "The turning point"), won: tl("Le tournant", "The turning point"), behind: tl("À accélérer", "To speed up"), ahead: tl("Avance prise", "Lead taken") }[tone];
    return { age: x.age, tone, verdict, detail: x.detail, swing: Math.round(x.swing * 100) / 100, first: x.lead };
  });

  const exploit = opportunities.slice(0, 4).map((o) => `${o.opponent} : ${o.title.charAt(0).toLowerCase()}${o.title.slice(1)}`);
  const key = ages.find((a) => a.tone === "lost" || a.tone === "won");
  const headline = key
    ? tl(`Tout s'est joué en ${key.age}.`, `Everything was decided in ${key.age}.`)
    : ages.every((a) => a.tone === "even")
      ? tl("Partie serrée du début à la fin.", "A close game from start to finish.")
      : won
        ? tl("Une victoire construite petit à petit.", "A win built up bit by bit.")
        : tl("L'écart s'est creusé petit à petit.", "The gap grew bit by bit.");
  return { won, solo, ages, headline, exploit };
}
