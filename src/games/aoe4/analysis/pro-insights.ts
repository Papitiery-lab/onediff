
import DATA from "@/games/aoe4/data/pro-insights.json";
import VIDEO_DATA from "@/games/aoe4/data/video-insights.json";
import { CIV_GUIDE } from "@/games/aoe4/data/civ-guide";

/**
 * Pro advice for a game (Martin, 06/12): tips from tournament casts and pro interviews (the
 * project's knowledge base, aoe4-pro-insights.json, copied into the repository), matched to the
 * player's civilization, the opponents' civilizations and the map. They are opinions from a
 * tournament on an older patch, so the page shows them as such, never as the analysis' verdict.
 */
export type ProInsight = {
  id: string;
  video: string;
  link: string;
  who: string;
  kind: "observation" | "avis" | "pro" | "creator";
  topics: string[];
  civs: string[];
  vs: string[];
  map: string | null;
  fr: string;
  en?: string;
  /** Content creators' tips (video-insights.json): channel name in `who`, no moment in the video. */
  level?: string | null;
};
export type ProVideo = { id: string; url: string; title: string; streamed: string; patch?: string; channel?: string };

const INSIGHTS = [...(DATA as unknown as { insights: ProInsight[] }).insights, ...(VIDEO_DATA as unknown as { insights: ProInsight[] }).insights];
const VIDEOS = [...(DATA as unknown as { videos: ProVideo[] }).videos, ...(VIDEO_DATA as unknown as { videos: ProVideo[] }).videos];

/** Topics that speak about the tournament more than about a game to review. */
const LESS_USEFUL = new Set(["draft", "balance", "meta", "mindset", "patch", "tierlist"]);
const KIND_ORDER = { pro: 0, observation: 1, creator: 2, avis: 3 } as const;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const parent = (civ: string) => CIV_GUIDE[civ]?.variantOf ?? null;

/** 3: the same civilization, 2: its parent or variant, 0: no link. */
function civMatch(civ: string, list: string[]): number {
  if (list.includes(civ)) return 3;
  const p = parent(civ);
  return list.some((c) => c === p || parent(c) === civ || (p && parent(c) === p)) ? 2 : 0;
}

export type MatchedInsight = ProInsight & { score: number; reverse: boolean; source?: ProVideo };

/**
 * Topics of the knowledge base that speak to each weak point the analysis finds (a villager
 * queue that stops, resources piling up, lost fights, a late Castle or Feudal). A tip about one
 * of them comes first: advice on what the player has to work on beats advice on the civ alone.
 */
export const FOCUS_TOPICS: Record<string, string[]> = {
  villagers: ["economy", "production"],
  v15: ["economy", "production"],
  income10: ["economy", "production"],
  vLost20: ["defense", "economy"],
  pressure: ["raid", "timing"],
  bank: ["economy", "production", "upgrades"],
  trade: ["counter", "composition", "micro", "raid", "defense"],
  castle: ["timing", "build", "landmark"],
  feudal: ["timing", "build", "landmark"],
};
const FOCUS_BONUS = 2;

/**
 * The few tips that fit the game best. A tip counts when it is about the player's civilization
 * (better still against one of the opponents' civilizations), about how an opponent's
 * civilization played against the player's, or about the map. At most one tip per topic set,
 * tournament talk (draft, balance) last.
 */
export function proInsightsFor(
  game: { civ: string; opponents: string[]; map: string; focus?: string[] },
  lang: "fr" | "en",
  max = 3,
): MatchedInsight[] {
  const focus = new Set((game.focus ?? []).flatMap((f) => FOCUS_TOPICS[f] ?? []));
  const map = norm(game.map);
  const scored: MatchedInsight[] = [];
  for (const i of INSIGHTS) {
    if (lang === "en" && !i.en) continue;
    const mine = civMatch(game.civ, i.civs);
    const vsTheirs = Math.max(0, ...game.opponents.map((o) => civMatch(o, i.vs)));
    const theirs = Math.max(0, ...game.opponents.map((o) => civMatch(o, i.civs)));
    const vsMine = civMatch(game.civ, i.vs);
    // A tip tied to another map counts less: it may not hold on this one.
    const onMap = !i.map ? 0 : norm(i.map) === map ? 2 : -1;
    let score = 0;
    let reverse = false;
    if (mine) score = mine + (vsTheirs ? vsTheirs - 1 : 0) + onMap;
    else if (theirs && vsMine) {
      score = theirs + vsMine - 2 + onMap;
      reverse = true;
    } else if (onMap > 0 && !i.civs.length) score = onMap + 1;
    if (score < 3) continue;
    if (i.topics.some((t) => LESS_USEFUL.has(t))) score -= 1.5;
    // Creators' tips are about doing something (counter, build, reflex): they come before tournament talk of the same fit.
    if (i.kind === "creator") score += 1;
    if (i.topics.some((t) => focus.has(t))) score += FOCUS_BONUS;
    scored.push({ ...i, score, reverse, source: VIDEOS.find((v) => v.id === i.video) });
  }
  scored.sort((a, b) => b.score - a.score || KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
  const out: MatchedInsight[] = [];
  for (const i of scored) {
    if (out.length >= max) break;
    if (out.some((o) => o.topics.join() === i.topics.join() && o.civs.join() === i.civs.join())) continue;
    out.push(i);
  }
  return out;
}

/**
 * The tip of the day for the AoE IV home: a creator's tip for one of the civilizations the player
 * uses (else a general one), at their level, the same all day for the same player.
 */
export function dailyTip(input: { civs: string[]; rating: number | null; day: number }): ProInsight | null {
  const creators = INSIGHTS.filter((i) => i.kind === "creator" && !i.vs.length);
  const levels = input.rating === null ? ["low", "mid", "high"] : input.rating < 800 ? ["low", "mid"] : input.rating < 1400 ? ["low", "mid", "high"] : ["mid", "high"];
  const fitting = creators.filter((i) => !i.level || levels.includes(i.level));
  const mine = fitting.filter((i) => i.civs.some((c) => input.civs.some((m) => civMatch(m, [c]) >= 2)));
  const general = fitting.filter((i) => !i.civs.length);
  // Half of the days speak about the player's civilizations when there are tips for them, the others are general.
  const pool = mine.length && (input.day % 2 === 0 || !general.length) ? mine : general.length ? general : mine;
  return pool.length ? pool[input.day % pool.length] : null;
}
