import { tl } from "@/i18n/analysis-lang";
import { computeFacts, type GameFacts } from "./aoe4";
import type { AgeComparison, TimingReading } from "./age-benchmark";
import { BANK_PHASE_LABEL } from "./bank";
import { THRESHOLDS } from "./aoe4";
import type { EconomyReport } from "./economy";
import { BAD_CHOICE, GOOD_CHOICE, isDefensiveChoice, realChoices } from "./choices";
import type { Phase } from "./compositions";
import type { CostOf } from "./economy";
import { townCenterIdle, VILLAGER_RATE } from "./missed";
import { placeInRange, playerMarks, proBenchmarkFor } from "./pro-benchmarks";
import { forcedStops } from "./pressure";
import { ageupKind } from "./age-benchmark";
import { idleBaseline } from "./rank-marks";
import { VILLAGER_SECONDS, villagerWork } from "./villagers";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";

/**
 * The Top 3 of a game: the few things that cost the viewer the most, ranked by an estimated
 * impact in resources. Only existing rules feed it (bank, town center idle, villagers lost, lost
 * fights, Feudal against the rank average), with the same thresholds the analysis already uses.
 * Castle and Imperial timings stay out: they are biased (the winner goes up sooner), see age-benchmark.
 */
/** Under this estimated impact (resources), a point is not worth a priority: a well-played game shows none. */
export const MIN_IMPACT = 1000;
/** A bank is only a priority when it is this much above the other side's (08/12 audit). */
export const BANK_GAP = 300;

export type Priority = {
  id: "bank" | "idle" | "raids" | "fights" | "feudal" | "choices" | "pros";
  title: string;
  /** What the data says, one or two sentences. */
  why: string;
  /** What to do, in the site's "on te dit comment" voice. */
  fix: string;
  /** Estimated cost in resources (0 when the unit is time). */
  impact: number;
  /** Short label for the measure and the reference it is held against. */
  metric: { label: string; value: string; ref: string; ratio: number };
  /** Tab of the analysis that holds the detail. */
  view: "economie" | "combats" | "builds" | "joueurs";
};

const nf = (n: number) => new Intl.NumberFormat(tl("fr-FR", "en-US")).format(Math.round(n));
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const villagersLostBy = (p: SummaryPlayer) =>
  p.buildOrder.filter((it) => it.type === "Unit" && /(^|\/)(mounted_|gilded_)?villager$/.test(it.icon.replace(/\.png$/, ""))).reduce((n, it) => n + it.destroyed.length, 0);

export function topPriorities(input: {
  summary: GameSummary;
  me: SummaryPlayer;
  facts: GameFacts;
  economy: EconomyReport | null;
  ages: AgeComparison[];
  timings: TimingReading[];
  income10: number | null;
  /** Unit trades by age (compositions.ts) and the unit costs: both needed for the unit-choice rule. */
  phases?: Phase[];
  cost?: CostOf;
}): { top: Priority[]; strengths: string[] } {
  const { summary, me, facts, economy, ages } = input;
  const out: Priority[] = [];

  // The other side of the game: the marks below are held against them as well as against the site's mark
  // (08/12 audit, 1 147 games: absolute marks alone fired as often on winners as on losers).
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  const foeBanks = foes.map((p) => computeFacts(p).averageBank).filter((v): v is number => v !== null);
  const foeBank = foeBanks.length ? foeBanks.reduce((a, b) => a + b, 0) / foeBanks.length : null;

  // 1. Resources left unspent (weighted by the phase of the game, bank.ts), and clearly more than the other side.
  if (facts.averageBank !== null && facts.bank && facts.averageBank > THRESHOLDS.bankHigh && (foeBank === null || facts.averageBank > foeBank + BANK_GAP)) {
    const b = facts.bank;
    out.push({
      id: "bank",
      title: tl("Dépense ce qui dort", "Spend what's sitting idle"),
      why: tl(
        `Surtout ${BANK_PHASE_LABEL[b.worstPhase]} : jusqu'à ${nf(b.peak.amount)} de ressources non dépensées à ${clock(b.peak.at)}. Réserve moyenne jugée par la partie : ${nf(facts.averageBank)} (la réserve compte moins en Impérial)${foeBank !== null ? `, contre ${nf(foeBank)} en face` : ""}.`,
        `Mostly ${BANK_PHASE_LABEL[b.worstPhase]}: up to ${nf(b.peak.amount)} unspent resources at ${clock(b.peak.at)}. Average bank as judged: ${nf(facts.averageBank)} (a bank counts less in Imperial Age)${foeBank !== null ? `, against ${nf(foeBank)} on the other side` : ""}.`,
      ),
      fix: tl("Dès que tu dépasses 1 000 de réserve, pose un bâtiment de production en plus ou lance une amélioration.", "As soon as you pass 1,000 banked, add a production building or start an upgrade."),
      impact: Math.round(facts.averageBank),
      metric: { label: tl("Réserve moyenne", "Average bank"), value: nf(facts.averageBank), ref: tl(`repère du site : sous ${nf(THRESHOLDS.bankHigh)}`, `site mark: under ${nf(THRESHOLDS.bankHigh)}`), ratio: Math.min(1, facts.averageBank / (THRESHOLDS.bankHigh * 2)) },
      view: "economie",
    });
  }

  // 2. Town center idle over the first minutes.
  // Villager goal (Martin, 08/12): 100 for every civilization, 95 for the Jin (about 23 mounted villagers
  // are almost sure by mid game). Order of the Dragon (gilded villagers) is left out until there is data.
  const lowCap = me.civilization === "order_of_the_dragon";
  const target = me.civilization === "jin_dynasty" ? 95 : 100;
  const rawIdle = lowCap ? null : townCenterIdle(me, summary.duration, target);
  // Villagers that did not come out because of an attack are not an idle town center (Martin, 08/12).
  const denied = forcedStops(summary).filter((f) => f.victim === Number(me.profileId)).reduce((n, f) => n + f.denied, 0);
  // Only what goes beyond the Conqueror winners of the same mode counts (08/12 audit): they too leave a
  // median of about 1 000 resources to this estimate (age-ups, deliberate stops), and the rule fired on
  // 6 winners in 10 without this baseline.
  const kind = ageupKind(summary.leaderboard, summary.players.filter((p) => Number(p.team) === Number(me.team)).length);
  const baseline = idleBaseline(kind);
  const idle = rawIdle && {
    ...rawIdle,
    idle: Math.max(0, rawIdle.idle - denied * VILLAGER_SECONDS),
    missedResources: Math.max(0, Math.round((rawIdle.missedResources - denied * VILLAGER_SECONDS * VILLAGER_RATE) / 50) * 50),
  };
  // And only when the viewer's town centers really produced less than the other side's by 15:00 (standard
  // villagers, a Jin mounted villager weighs its 35 s): fired on 21 % of winners instead of 43 %.
  const at = Math.min(900, summary.duration);
  const myWork = villagerWork(me, at);
  const foeWork = foes.length ? foes.reduce((n, p) => n + villagerWork(p, at), 0) / foes.length : null;
  const behind = foeWork === null || myWork < foeWork;
  const idleImpact = idle && behind ? Math.max(0, idle.missedResources - baseline) : 0;
  if (idle && idleImpact >= 500) {
    out.push({
      id: "idle",
      title: idle.townCenters > 1 ? tl("Garde tes centres-villes en production", "Keep your Town Centers producing") : tl("Garde ton centre-ville en production", "Keep your Town Center producing"),
      why: tl(
        `Sur les ${Math.round(idle.window / 60)} premières minutes, environ ${clock(idle.idle)} sans villageois en production : ~${nf(idle.missedResources)} ressources non récoltées (estimation : 1 villageois / 20 s, 40 ressources par minute chacun, hors raids subis).${baseline ? ` Les gagnants Conquérant en laissent aussi ~${nf(baseline)} à cette estimation : seul l'écart compte.` : ""}${foeWork !== null ? ` À ${clock(at)}, ${Math.round(myWork)} villageois produits contre ${Math.round(foeWork)} en moyenne en face.` : ""}`,
        `Over the first ${Math.round(idle.window / 60)} minutes, about ${clock(idle.idle)} with no villager in production: ~${nf(idle.missedResources)} resources not gathered (estimate: 1 villager / 20 s, 40 resources a minute each, raids suffered excluded).${baseline ? ` The winning Conqueror players leave ~${nf(baseline)} to this estimate too: only the gap counts.` : ""}${foeWork !== null ? ` At ${clock(at)}, ${Math.round(myWork)} villagers trained against ${Math.round(foeWork)} on average on the other side.` : ""}`,
      ),
      fix: tl("Mets 2 ou 3 villageois en file d'attente d'avance : tu ne perds plus de temps entre deux.", "Queue 2 or 3 villagers ahead: no more dead time between them."),
      impact: idleImpact,
      metric: { label: tl("Temps à l'arrêt", "Idle time"), value: clock(idle.idle), ref: tl("repère : 0:00", "mark: 0:00"), ratio: Math.min(1, idle.idle / (idle.window * 0.3)) },
      view: "economie",
    });
  }

  // 3. Villagers lost, against the opponents' average.
  const lostMine = villagersLostBy(me);
  const lostFoes = foes.length ? foes.reduce((n, p) => n + villagersLostBy(p), 0) / foes.length : 0;
  if (lostMine >= 8 && lostMine >= 1.5 * lostFoes) {
    out.push({
      id: "raids",
      title: tl("Protège tes villageois des raids", "Protect your villagers from raids"),
      why: tl(`${lostMine} villageois perdus, contre ${Math.round(lostFoes)} en moyenne en face. Chacun vaut environ 50 ressources et un temps de remplacement.`, `${lostMine} villagers lost, against ${Math.round(lostFoes)} on average on the other side. Each is worth about 50 resources plus replacement time.`),
      fix: tl("Garde quelques unités près des lignes de villageois et rentre-les au centre-ville dès qu'un raid arrive.", "Keep a few units near the villager lines and garrison them as soon as a raid arrives."),
      impact: lostMine * 50,
      metric: { label: tl("Villageois perdus", "Villagers lost"), value: String(lostMine), ref: tl(`en face : ${Math.round(lostFoes)}`, `other side: ${Math.round(lostFoes)}`), ratio: Math.min(1, lostMine / Math.max(1, lostMine + lostFoes)) },
      view: "combats",
    });
  }

  // 4. Fights that cost more than they brought (value lost against value destroyed).
  const ownTradesLost = facts.losses > facts.kills;
  if (economy) {
    const mine = economy.players.filter((p) => Number(p.team) === Number(me.team)).reduce((s, p) => s + p.lostValue, 0);
    const theirs = economy.players.filter((p) => Number(p.team) !== Number(me.team)).reduce((s, p) => s + p.lostValue, 0);
    // Only when the viewer's own fights went wrong too (08/12 audit, 1 200 games): in team games the team's
    // trades alone blamed players who had traded well, and fired on 1 winner in 12.
    if (mine > 0 && theirs > 0 && theirs / mine <= THRESHOLDS.tradeBad && ownTradesLost) {
      out.push({
        id: "fights",
        title: tl("Choisis mieux tes combats", "Pick your fights better"),
        why: tl(`Ton équipe a perdu ${nf(mine)} de ressources en unités pour ${nf(theirs)} détruites en face : un combat sur deux coûte plus qu'il ne rapporte.`, `Your team lost ${nf(mine)} resources in units for ${nf(theirs)} destroyed: fights cost more than they bring.`),
        fix: tl("Recule tant que tu n'as pas l'avantage de composition ou de terrain.", "Pull back until you have the composition or terrain edge."),
        impact: mine - theirs,
        metric: { label: tl("Valeur perdue / détruite", "Value lost / destroyed"), value: `${nf(mine)} / ${nf(theirs)}`, ref: tl("repère : au moins 1,2× en ta faveur", "mark: at least 1.2× in your favor"), ratio: Math.min(1, mine / (mine + theirs)) },
        view: "combats",
      });
    }
  }

  // 5. Feudal against the players of the same civilization at the same rank and mode (>= 200 games).
  const feudal = ages.find((a) => a.age === "feudal");
  if (feudal && feudal.diff >= 20 && input.income10) {
    out.push({
      id: "feudal",
      title: tl("Passe Féodal plus tôt", "Hit Feudal Age sooner"),
      why: tl(`Féodal à ${clock(feudal.mine)}, la moyenne de ta civilisation à ton rang et dans ce mode est ${clock(feudal.average)} : ${feudal.diff} s de retard.`, `Feudal at ${clock(feudal.mine)}, the average for your civilization at your rank and mode is ${clock(feudal.average)}: ${feudal.diff} s behind.`),
      fix: tl("Compare ton build à celui des pros pour voir où tu perds ces secondes.", "Compare your build to the pros' to see where those seconds go."),
      impact: Math.round((feudal.diff * input.income10) / 60),
      metric: { label: tl("Féodal", "Feudal"), value: clock(feudal.mine), ref: tl(`moyenne : ${clock(feudal.average)}`, `average: ${clock(feudal.average)}`), ratio: Math.min(1, feudal.mine / (feudal.average * 1.5)) },
      view: "builds",
    });
  }

  // 6. Unit choices against the army in front (compositions.ts scores, same BAD_CHOICE mark as the summary):
  // the resources put into units that lose their trades, a defensive handful against cavalry excepted.
  const goodAges: string[] = [];
  let choiceCost = 0;
  let choiceWhy = "";
  let choiceFix = "";
  let worstScore = 1;
  for (const ph of input.phases ?? []) {
    const side = ph.sides.find((s) => s.players.some((p) => p.name === me.name));
    const mine = side?.players.find((p) => p.name === me.name);
    if (!side || !mine || mine.score === null) continue;
    const real = realChoices(mine.produced);
    if (!real.length) continue;
    const enemy = side.enemy.slice(0, 2).map((e) => `${e.label} (${e.count})`).join(tl(" et ", " and "));
    const ageName = ph.age === 2 ? tl("en Féodal", "in Feudal Age") : ph.age === 3 ? tl("en Château", "in Castle Age") : tl("en Impérial", "in Imperial Age");
    if (mine.score >= GOOD_CHOICE) goodAges.push(ageName);
    else if (mine.score <= BAD_CHOICE && !isDefensiveChoice(side.enemy, real.slice(0, 2)) && input.cost) {
      const lost = real.filter((u) => u.score! < 1).reduce((n, u) => n + u.count * (input.cost!(u.key, me.civilization) ?? 0) * (1 - u.score!), 0);
      choiceCost += lost;
      if (mine.score < worstScore) {
        worstScore = mine.score;
        const bad = real.filter((u) => u.score! < 1).slice(0, 2).map((u) => `${u.label} (${u.count})`).join(tl(" et ", " and "));
        const better = mine.best.filter((b) => b.score > Math.max(1, mine.score! * 1.5)).slice(0, 2).map((b) => b.label).join(tl(" ou ", " or "));
        choiceWhy = tl(`${ageName[0].toUpperCase()}${ageName.slice(1)}, ${bad} perdent leurs échanges contre ${enemy} (score moyen ×${mine.score.toFixed(1)}, au-dessus de ×1 une unité gagne l'échange).`, `${ageName[0].toUpperCase()}${ageName.slice(1)}, ${bad} lose their trades against ${enemy} (average score ×${mine.score.toFixed(1)}; above ×1 a unit wins the trade).`);
        choiceFix = better
          ? tl(`Face à cette armée, passe sur ${better} : ils gagnent leur échange.`, `Against this army, switch to ${better}: they win their trade.`)
          : tl("Regarde la composition adverse avant de lancer ta production et choisis l'unité qui la contre.", "Check the enemy composition before you queue units and pick the one that counters it.");
      }
    }
  }
  // Unit choices are blamed only when the viewer lost more units than they killed (08/12 audit): the counter
  // scores alone fired as often on winners as on losers (25 % against 23 %); with this check, 6 % against 19 %.
  if (choiceCost > 0 && worstScore < 1 && ownTradesLost)
    out.push({
      id: "choices",
      title: tl("Adapte tes unités à l'armée en face", "Match your units to the enemy army"),
      why: `${choiceWhy} ${tl(`Environ ${nf(choiceCost)} de ressources en unités qui perdent l'échange (estimation : coût × écart au score ×1).`, `About ${nf(choiceCost)} resources in units that lose the trade (estimate: cost × gap to a ×1 score).`)}`,
      fix: choiceFix,
      impact: Math.round(choiceCost / 50) * 50,
      metric: { label: tl("Score des échanges", "Trade score"), value: `×${worstScore.toFixed(1)}`, ref: tl(`repère : au moins ×${BAD_CHOICE}`, `mark: at least ×${BAD_CHOICE}`), ratio: Math.min(1, worstScore) },
      view: "combats",
    });

  // 7. Against strong players (1v1 only: the marks come from ranked 1v1, civ by civ and by matchup):
  // villagers at 10:00 under the lower quartile of Conqueror games.
  let proStrength: string | null = null;
  if (summary.players.length === 2 && summary.duration >= 600) {
    const foe = summary.players.find((p) => Number(p.team) !== Number(me.team));
    const bench = proBenchmarkFor(me.civilization, foe?.civilization ?? null);
    const range = bench?.benchmark.villagers10;
    const mine10 = playerMarks(me, summary.duration).villagers10;
    if (range && range.n >= 5 && mine10 !== undefined) {
      const place = placeInRange(mine10, range);
      const scope = bench.scope === "matchup" ? tl("même match-up", "same matchup") : tl("même civilisation", "same civilization");
      if (place === "below")
        out.push({
          id: "pros",
          title: tl("Rattrape les meilleurs sur les villageois", "Catch up with the best on villagers"),
          why: tl(`${mine10} villageois à 10:00 ; les joueurs Conquérant (${scope}, ${range.n} parties) en ont entre ${range.p25} et ${range.p75}, médiane ${range.med}.`, `${mine10} villagers at 10:00; Conqueror players (${scope}, ${range.n} games) have between ${range.p25} and ${range.p75}, median ${range.med}.`),
          fix: tl("Enchaîne les villageois sans pause jusqu'à 10:00 : c'est le point commun de tous les plans des meilleurs.", "Chain villagers without a break up to 10:00: every top plan has that in common."),
          impact: Math.round(((range.p25 - mine10) * VILLAGER_RATE * (Math.min(summary.duration, 1200) - 600)) / 50) * 50,
          metric: { label: tl("Villageois à 10:00", "Villagers at 10:00"), value: String(mine10), ref: tl(`Conquérant : ${range.p25}–${range.p75}`, `Conqueror: ${range.p25}–${range.p75}`), ratio: Math.min(1, mine10 / range.med) },
          view: "builds",
        });
      else proStrength = tl(`${mine10} villageois à 10:00, au niveau des joueurs Conquérant (${range.p25}–${range.p75}, ${scope}).`, `${mine10} villagers at 10:00, on par with Conqueror players (${range.p25}–${range.p75}, ${scope}).`);
    }
  }

  const kept = out.filter((p) => p.impact >= MIN_IMPACT).sort((a, b) => b.impact - a.impact);

  // Strengths: the mirror of each rule above, with the same marks (nothing new is invented), most telling first.
  const strengths: string[] = [];
  if (goodAges.length) strengths.push(tl(`Tes unités gagnent leurs échanges ${goodAges.join(" et ")} : bon choix face à l'armée en face.`, `Your units win their trades ${goodAges.join(" and ")}: a good pick against the army in front.`));
  if (facts.kills > 0 && facts.losses > 0 && facts.kills / facts.losses >= THRESHOLDS.tradeGood) strengths.push(tl(`${facts.kills} unités détruites pour ${facts.losses} perdues : tes combats rapportent.`, `${facts.kills} units destroyed for ${facts.losses} lost: your fights pay off.`));
  if (lostFoes >= 8 && lostMine * 1.5 <= lostFoes) strengths.push(tl(`Seulement ${lostMine} villageois perdus contre ${Math.round(lostFoes)} en face : tes raids passent, les leurs non.`, `Only ${lostMine} villagers lost against ${Math.round(lostFoes)} on the other side: your raids land, theirs don't.`));
  if (proStrength) strengths.push(proStrength);
  if (!lowCap && facts.villagersBuilt >= target) strengths.push(tl(`${facts.villagersBuilt} villageois produits : objectif de ${target} atteint.`, `${facts.villagersBuilt} villagers produced: the ${target} goal is reached.`));
  else if (facts.longestVillagerGap && facts.longestVillagerGap.to - facts.longestVillagerGap.from <= THRESHOLDS.villagerGap) strengths.push(tl("Production de villageois continue : jamais plus de 45 s d'arrêt avant le Château.", "Villager production kept going: never more than 45 s stopped before Castle Age."));
  if (facts.averageBank !== null && facts.bank && facts.averageBank < THRESHOLDS.bankLow) strengths.push(tl(`Ressources bien dépensées : réserve moyenne ${nf(facts.averageBank)}.`, `Resources well spent: average bank ${nf(facts.averageBank)}.`));
  if (feudal && feudal.diff <= -20) strengths.push(tl(`Féodal ${-feudal.diff} s plus tôt que la moyenne de ta civilisation à ton rang.`, `Feudal ${-feudal.diff} s sooner than the average for your civilization at your rank.`));
  return { top: kept.slice(0, 3), strengths: strengths.slice(0, 3) };
}
