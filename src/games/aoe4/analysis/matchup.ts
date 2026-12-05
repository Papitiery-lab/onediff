import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts, type GameFacts } from "./aoe4";
import { itemKey } from "./game";
import { aliveAt, isMilitary, militaryLives, type Life } from "./army";
import { detectOpening, OPENING_STYLE, type Opening } from "./insights";

/**
 * Your strategy against theirs, from the viewer's side.
 *
 * From the aoe4world summary only (no replay file): every unit has its training and
 * death times, so we know how many military units each side had alive at any moment,
 * and when villagers, units and buildings died. Deaths close in time are grouped into
 * fights; the side that lost more villagers was the one raided. The reading then
 * crosses the viewer's opening with the opponents' pressure: a greedy opening
 * (fast Castle, boom) under an all-in is judged on what it cost in villagers.
 */

export const STEP = 20;
/** Two deaths more than this apart belong to two different fights. */
export const FIGHT_GAP = 45;

const isVillager = (key: string) => /^(mounted_)?villager$/.test(key);
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

const villagersTrained = (p: SummaryPlayer, until: number) =>
  p.buildOrder
    .filter((b) => b.type === "Unit" && isVillager(itemKey(b.icon)))
    .reduce((n, b) => n + b.finished.filter((t) => t > 0 && t <= until).length, 0);

type Run = { from: number; to: number; peak: ArmyPoint };

/** Longest stretch where `test` holds on the army curve, with its peak by `size`. */
function longestRun(
  duration: number,
  army: (t: number) => { mine: number; theirs: number },
  test: (a: ArmyPoint) => boolean,
  size: (a: ArmyPoint) => number,
): Run | null {
  let run: Run | null = null;
  let best: Run | null = null;
  for (let t = 0; t <= duration; t += STEP) {
    const a: ArmyPoint = { at: t, ...army(t) };
    if (!test(a)) {
      run = null;
      continue;
    }
    run = run === null ? { from: t, to: t, peak: a } : { from: run.from, to: t, peak: size(a) > size(run.peak) ? a : run.peak };
    if (best === null || run.to - run.from > best.to - best.from) best = run;
  }
  return best;
}


function deaths(p: SummaryPlayer) {
  const vills: number[] = [];
  const units: number[] = [];
  const buildings: number[] = [];
  for (const b of p.buildOrder) {
    const key = itemKey(b.icon);
    if (b.type === "Unit") (isVillager(key) ? vills : isMilitary(key) ? units : []).push(...b.destroyed);
    else if (b.type === "Building") buildings.push(...b.destroyed);
  }
  return { vills, units, buildings };
}

export type ArmyPoint = { at: number; mine: number; theirs: number };
export type Fight = {
  from: number;
  to: number;
  kind: "raided" | "raiding" | "battle";
  mine: { villagers: number; units: number; buildings: number };
  theirs: { villagers: number; units: number; buildings: number };
  /** Military units alive on each side when the fight started. */
  armies: { mine: number; theirs: number };
};
export type Reading = { tone: "good" | "risky" | "bad" | "info"; title: string; detail: string };
export type MatchupReport = {
  me: { name: string; opening: Opening; facts: GameFacts };
  opponents: { name: string; opening: Opening; facts: GameFacts }[];
  armies: ArmyPoint[];
  fights: Fight[];
  villagerDeaths: { mine: number[]; theirs: number[] };
  readings: Reading[];
};

function groupFights(events: { at: number; side: "mine" | "theirs"; what: "villagers" | "units" | "buildings" }[], army: (t: number) => { mine: number; theirs: number }): Fight[] {
  const sorted = [...events].sort((a, b) => a.at - b.at);
  const groups: (typeof sorted)[] = [];
  for (const e of sorted) {
    const last = groups.at(-1);
    if (last && e.at - last.at(-1)!.at <= FIGHT_GAP) last.push(e);
    else groups.push([e]);
  }
  return groups
    .filter((g) => g.length >= 3)
    .map((g) => {
      const count = (side: "mine" | "theirs") => ({
        villagers: g.filter((e) => e.side === side && e.what === "villagers").length,
        units: g.filter((e) => e.side === side && e.what === "units").length,
        buildings: g.filter((e) => e.side === side && e.what === "buildings").length,
      });
      const mine = count("mine");
      const theirs = count("theirs");
      const from = g[0].at;
      // A raid kills villagers (or several buildings); a fight between armies is a battle.
      const hurt = (x: typeof mine) => x.villagers * 2 + x.buildings;
      const kind: Fight["kind"] =
        hurt(mine) >= 4 && hurt(mine) >= hurt(theirs) + 3 ? "raided" : hurt(theirs) >= 4 && hurt(theirs) >= hurt(mine) + 3 ? "raiding" : "battle";
      return { from, to: g.at(-1)!.at, kind, mine, theirs, armies: army(Math.max(0, from - 10)) };
    });
}

export function matchupReport(summary: GameSummary, profileId: number): MatchupReport | null {
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return null;
  const mine = summary.players.filter((p) => Number(p.team) === Number(me.team));
  const theirs = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  if (theirs.length === 0) return null;

  const livesMine = mine.flatMap(militaryLives);
  const livesTheirs = theirs.flatMap(militaryLives);
  const army = (t: number) => ({ mine: aliveAt(livesMine, t), theirs: aliveAt(livesTheirs, t) });
  const armies: ArmyPoint[] = [];
  for (let t = 0; t <= summary.duration; t += STEP) armies.push({ at: t, ...army(t) });

  const dMine = mine.map(deaths);
  const dTheirs = theirs.map(deaths);
  const events = [
    ...dMine.flatMap((d) => [
      ...d.vills.map((at) => ({ at, side: "mine" as const, what: "villagers" as const })),
      ...d.units.map((at) => ({ at, side: "mine" as const, what: "units" as const })),
      ...d.buildings.map((at) => ({ at, side: "mine" as const, what: "buildings" as const })),
    ]),
    ...dTheirs.flatMap((d) => [
      ...d.vills.map((at) => ({ at, side: "theirs" as const, what: "villagers" as const })),
      ...d.units.map((at) => ({ at, side: "theirs" as const, what: "units" as const })),
      ...d.buildings.map((at) => ({ at, side: "theirs" as const, what: "buildings" as const })),
    ]),
  ];
  const fights = groupFights(events, army);
  const villagerDeaths = {
    mine: dMine.flatMap((d) => d.vills).sort((a, b) => a - b),
    theirs: dTheirs.flatMap((d) => d.vills).sort((a, b) => a - b),
  };

  const meFacts = computeFacts(me);
  const meReport = { name: me.name, opening: detectOpening(me, meFacts), facts: meFacts };
  const opponents = theirs.map((p) => {
    const f = computeFacts(p);
    return { name: p.name, opening: detectOpening(p, f), facts: f };
  });

  return {
    me: meReport,
    opponents,
    armies,
    fights,
    villagerDeaths,
    readings: readings(summary, meReport, opponents, army, fights, villagerDeaths, livesMine, livesTheirs, mine, theirs),
  };
}

function readings(
  summary: GameSummary,
  mine: MatchupReport["me"],
  opponents: MatchupReport["opponents"],
  army: (t: number) => { mine: number; theirs: number },
  fights: Fight[],
  villagerDeaths: MatchupReport["villagerDeaths"],
  livesMine: Life[],
  livesTheirs: Life[],
  mineTeam: SummaryPlayer[],
  theirTeam: SummaryPlayer[],
): Reading[] {
  const out: Reading[] = [];
  const f = mine.facts;
  const style = OPENING_STYLE[mine.opening.key];
  const aggressors = opponents.filter((o) => OPENING_STYLE[o.opening.key] === "aggressive");
  const greedy = opponents.filter((o) => OPENING_STYLE[o.opening.key] === "greedy");
  const names = (os: { name: string }[]) => os.map((o) => o.name).join(" et ");

  // The window where the viewer invests: from Feudal (or 4:00) to Castle (or 15:00).
  const from = f.feudalAt ?? 240;
  const to = Math.min(f.castleAt ?? 15 * 60, summary.duration);
  const peak = (lo: number, hi: number) => {
    let best = { at: lo, mine: 0, theirs: 0 };
    for (let t = lo; t <= hi; t += STEP) {
      const a = army(t);
      if (a.theirs > best.theirs) best = { at: t, ...a };
    }
    return best;
  };
  const p = peak(from, to);
  const lostIn = (ts: number[], lo: number, hi: number) => ts.filter((t) => t >= lo && t <= hi).length;
  // Losses are counted up to 3 minutes after Castle: the attack often lands as the landmark finishes.
  const after = Math.min(to + 180, summary.duration);
  const myVillsLost = lostIn(villagerDeaths.mine, from, after);
  const theirVillsLost = lostIn(villagerDeaths.theirs, from, after);
  const raids = fights.filter((x) => x.kind === "raided" && x.from >= from && x.from <= after);
  const under = p.theirs >= 10 && p.theirs >= 1.6 * Math.max(1, p.mine);

  // 1. Greedy opening under pressure: was the risk paid for?
  if (style === "greedy" || (f.castleAt !== null && f.castleAt <= 12 * 60)) {
    const what = mine.opening.key === "boom" ? "Tu boomais" : "Tu montais en Château";
    if (under && myVillsLost >= 8)
      out.push({
        tone: "bad",
        title: `${mine.opening.label} sous pression : trop risqué`,
        detail: `${what} pendant qu'en face ${p.theirs} unités militaires étaient en vie (${clock(p.at)}), contre ${p.mine} chez toi. Tu as perdu ${plural(myVillsLost, "villageois", "villageois")} avant ${clock(after)}${raids.length ? ` en ${plural(raids.length, "raid")}` : ""}. Face à ${aggressors.length ? `l'agression de ${names(aggressors)}` : "cette armée"}, il fallait d'abord tenir : lanciers ou archers selon son armée, une tour sur l'or, puis le Château une fois l'attaque repoussée.`,
      });
    else if (under)
      out.push({
        tone: "good",
        title: `${mine.opening.label} sous pression : risque payant`,
        detail: `En face, ${p.theirs} unités militaires à ${clock(p.at)} contre ${p.mine} chez toi, mais tu n'as perdu que ${plural(myVillsLost, "villageois", "villageois")} jusqu'à ${clock(after)}. Ton avance d'âge était méritée.`,
      });
    else if (greedy.length === opponents.length)
      out.push({
        tone: "info",
        title: "Deux économies face à face",
        detail: `${names(greedy)} a aussi joué l'économie (${greedy.map((o) => o.opening.label.toLowerCase()).join(", ")}) : personne n'a puni l'autre en Féodal.`,
      });
  }

  // 2. Aggressive opening: did it hurt?
  // Only judged when the opening is clear enough.
  if (style === "aggressive" && mine.opening.confidence >= 60) {
    const end = Math.min(summary.duration, (f.feudalAt ?? 300) + 6 * 60);
    const killed = lostIn(villagerDeaths.theirs, 0, end);
    const lost = livesMine.filter((l) => l.born <= end && l.died !== null && l.died <= end).length;
    out.push(
      killed >= 5
        ? {
            tone: "good",
            title: `${mine.opening.label} rentable`,
            detail: `${plural(killed, "villageois", "villageois")} adverses tués avant ${clock(end)} pour ${plural(lost, "unité")} perdue${lost > 1 ? "s" : ""}.`,
          }
        : {
            tone: "bad",
            title: `${mine.opening.label} sans dégâts`,
            detail: `Seulement ${plural(killed, "villageois", "villageois")} adverse${killed > 1 ? "s" : ""} tué${killed > 1 ? "s" : ""} avant ${clock(end)}, pour ${plural(lost, "unité")} perdue${lost > 1 ? "s" : ""}. Une agression doit tuer 4 à 5 villageois pour compenser l'économie qu'elle coûte : sinon, repasser à l'économie plus tôt.`,
          },
    );
  }

  // 3. A greedy opponent left a window open.
  for (const o of greedy) {
    const lo = o.facts.feudalAt ?? 300;
    const hi = Math.min(o.facts.castleAt ?? 10 * 60, 10 * 60, summary.duration);
    if (hi <= lo) continue;
    const theirArmy = Math.max(...Array.from({ length: Math.floor((hi - lo) / STEP) + 1 }, (_, i) => army(lo + i * STEP).theirs));
    const hit = lostIn(villagerDeaths.theirs, lo, hi);
    if (theirArmy <= 6 && hit < 4)
      out.push({
        tone: "risky",
        title: `Fenêtre ouverte chez ${o.name}`,
        detail: `${o.name} jouait ${o.opening.label.toLowerCase()} et son équipe n'avait jamais plus de ${theirArmy} unités militaires entre ${clock(lo)} et ${clock(hi)}. Seulement ${plural(hit, "villageois", "villageois")} tué${hit > 1 ? "s" : ""} pendant ce temps : une attaque en Féodal (cavalerie, archers) l'aurait puni.`,
      });
  }

  // 4. Reaction to every raid suffered: military units trained in the minute after it started.
  const reactions = fights.filter((x) => x.kind === "raided").map((r) => {
    const answer = livesMine.filter((l) => l.born > r.from && l.born <= r.from + 60).length;
    // Enough to matter: at least 4 units, and a third of the gap between the two armies.
    return { r, answer, enough: answer >= Math.max(4, (r.armies.theirs - r.armies.mine) / 3) };
  });
  if (reactions.length === 1) {
    const { r: first, answer, enough } = reactions[0];
    out.push({
      tone: enough ? "good" : "risky",
      title: `Premier raid subi à ${clock(first.from)}`,
      detail: `${plural(first.mine.villagers, "villageois", "villageois")} perdu${first.mine.villagers > 1 ? "s" : ""}, ${plural(first.armies.theirs, "unité")} adverse${first.armies.theirs > 1 ? "s" : ""} en vie contre ${first.armies.mine} chez toi. Ton équipe a produit ${plural(answer, "unité")} militaire${answer > 1 ? "s" : ""} dans la minute qui suit${enough ? " : bonne réaction." : " : trop peu face à l'écart, garde une production militaire en continu dès que tu vois son armée."}`,
    });
  } else if (reactions.length > 1) {
    const good = reactions.filter((x) => x.enough).length;
    const list = reactions
      .map((x) => `${clock(x.r.from)} : ${plural(x.r.mine.villagers, "villageois", "villageois")} perdu${x.r.mine.villagers > 1 ? "s" : ""}, ${plural(x.answer, "unité")} produite${x.answer > 1 ? "s" : ""} dans la minute${x.enough ? "" : " (trop peu)"}`)
      .join(" ; ");
    out.push({
      tone: good === reactions.length ? "good" : good * 2 >= reactions.length ? "risky" : "bad",
      title: `Réaction aux raids : ${good} sur ${reactions.length}`,
      detail: `${list}. Une bonne réaction, c'est au moins 4 unités militaires produites dans la minute, et assez pour combler un tiers de l'écart entre les armées.${good < reactions.length ? " Garde une production militaire en continu dès que tu vois son armée, et des unités rapides près des ressources exposées." : ""}`,
    });
  }

  // 5. Outnumbered: the longest stretch where the opponents' army was much bigger.
  const best = longestRun(summary.duration, army, (a) => a.theirs >= 15 && a.theirs >= 1.8 * Math.max(1, a.mine), (a) => a.theirs);
  if (best && best.to - best.from >= 60) {
    const until = best.to;
    const made = (lives: Life[]) => lives.filter((l) => l.born > 0 && l.born <= until).length;
    const vills = (ps: SummaryPlayer[]) => ps.reduce((n, x) => n + villagersTrained(x, until), 0);
    out.push({
      tone: "bad",
      title: `Débordé de ${clock(best.from)} à ${clock(best.to)}`,
      detail: `Jusqu'à ${best.peak.theirs} unités militaires en face contre ${best.peak.mine} chez toi (${clock(best.peak.at)}). D'ici ${clock(until)}, ton équipe a produit ${made(livesMine)} unités militaires et ${vills(mineTeam)} villageois, l'équipe adverse ${made(livesTheirs)} et ${vills(theirTeam)}. ${
        (f.castleAt ?? Infinity) < best.to
          ? "Ton Château n'a pas compensé l'écart de nombre : produis en continu pendant la montée, sinon l'avance d'âge arrive trop tard."
          : "Ils ont mis leurs ressources dans l'armée : il fallait suivre la production militaire ou se défendre derrière des tours et des murs."
      }`,
    });
  }

  // The other way round: the viewer's side had the much bigger army.
  const mbest = longestRun(summary.duration, army, (a) => a.mine >= 15 && a.mine >= 1.8 * Math.max(1, a.theirs), (a) => a.mine);
  if (mbest && mbest.to - mbest.from >= 60) {
    const hit = lostIn(villagerDeaths.theirs, mbest.from, mbest.to + 60);
    out.push({
      tone: hit >= 5 ? "good" : "risky",
      title: `Supériorité de ${clock(mbest.from)} à ${clock(mbest.to)}`,
      detail: `Jusqu'à ${mbest.peak.mine} unités militaires chez toi contre ${mbest.peak.theirs} en face (${clock(mbest.peak.at)}). ${
        hit >= 5
          ? `Bien converti : ${hit} villageois adverses tués pendant ce temps.`
          : `Seulement ${plural(hit, "villageois", "villageois")} adverse${hit > 1 ? "s" : ""} tué${hit > 1 ? "s" : ""} : une armée qui ne frappe pas l'économie d'en face ne rapporte rien, va chercher ses villageois.`
      }`,
    });
  }

  // 6. Villager losses compared, whole game.
  const vm = villagerDeaths.mine.length;
  const vt = villagerDeaths.theirs.length;
  if (vm + vt >= 6)
    out.push({
      tone: vm > vt * 1.5 ? "bad" : vt > vm * 1.5 ? "good" : "info",
      title: "Villageois perdus sur la partie",
      detail: `${vm} de ton côté contre ${vt} en face${theirVillsLost + myVillsLost ? `, dont ${myVillsLost} contre ${theirVillsLost} entre ${clock(from)} et ${clock(after)}` : ""}.`,
    });

  return out;
}
