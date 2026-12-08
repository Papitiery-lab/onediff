import { tl } from "@/i18n/analysis-lang";
import type { GameFacts } from "./aoe4";
import type { AgeComparison, TimingReading } from "./age-benchmark";
import { BANK_PHASE_LABEL } from "./bank";
import { THRESHOLDS } from "./aoe4";
import type { EconomyReport } from "./economy";
import { townCenterIdle, VILLAGER_RATE } from "./missed";
import { forcedStops } from "./pressure";
import { VILLAGER_SECONDS } from "./villagers";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";

/**
 * The Top 3 of a game: the few things that cost the viewer the most, ranked by an estimated
 * impact in resources. Only existing rules feed it (bank, town center idle, villagers lost, lost
 * fights, Feudal against the rank average), with the same thresholds the analysis already uses.
 * Castle and Imperial timings stay out: they are biased (the winner goes up sooner), see age-benchmark.
 */
/** Under this estimated impact (resources), a point is not worth a priority: a well-played game shows none. */
export const MIN_IMPACT = 1000;

export type Priority = {
  id: "bank" | "idle" | "raids" | "fights" | "feudal";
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
  p.buildOrder.filter((it) => it.type === "Unit" && /(^|\/)(mounted_)?villager$/.test(it.icon.replace(/\.png$/, ""))).reduce((n, it) => n + it.destroyed.length, 0);

export function topPriorities(input: {
  summary: GameSummary;
  me: SummaryPlayer;
  facts: GameFacts;
  economy: EconomyReport | null;
  ages: AgeComparison[];
  timings: TimingReading[];
  income10: number | null;
}): { top: Priority[]; strength: string | null } {
  const { summary, me, facts, economy, ages } = input;
  const out: Priority[] = [];

  // 1. Resources left unspent (weighted by the phase of the game, bank.ts).
  if (facts.averageBank !== null && facts.bank && facts.averageBank > THRESHOLDS.bankHigh) {
    const b = facts.bank;
    out.push({
      id: "bank",
      title: tl("Dépense ce qui dort", "Spend what's sitting idle"),
      why: tl(
        `Surtout ${BANK_PHASE_LABEL[b.worstPhase]} : jusqu'à ${nf(b.peak.amount)} de ressources non dépensées à ${clock(b.peak.at)}. Réserve moyenne jugée par la partie : ${nf(facts.averageBank)} (la réserve compte moins en Impérial).`,
        `Mostly ${BANK_PHASE_LABEL[b.worstPhase]}: up to ${nf(b.peak.amount)} unspent resources at ${clock(b.peak.at)}. Average bank as judged: ${nf(facts.averageBank)} (a bank counts less in Imperial Age).`,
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
  const idle = rawIdle && {
    ...rawIdle,
    idle: Math.max(0, rawIdle.idle - denied * VILLAGER_SECONDS),
    missedResources: Math.max(0, Math.round((rawIdle.missedResources - denied * VILLAGER_SECONDS * VILLAGER_RATE) / 50) * 50),
  };
  if (idle && idle.missedResources >= 500) {
    out.push({
      id: "idle",
      title: idle.townCenters > 1 ? tl("Garde tes centres-villes en production", "Keep your Town Centers producing") : tl("Garde ton centre-ville en production", "Keep your Town Center producing"),
      why: tl(
        `Sur les ${Math.round(idle.window / 60)} premières minutes, environ ${clock(idle.idle)} sans villageois en production : ~${nf(idle.missedResources)} ressources non récoltées (estimation : 1 villageois / 20 s, 40 ressources par minute chacun, hors raids subis).`,
        `Over the first ${Math.round(idle.window / 60)} minutes, about ${clock(idle.idle)} with no villager in production: ~${nf(idle.missedResources)} resources not gathered (estimate: 1 villager / 20 s, 40 resources a minute each, raids suffered excluded).`,
      ),
      fix: tl("Mets 2 ou 3 villageois en file d'attente d'avance : tu ne perds plus de temps entre deux.", "Queue 2 or 3 villagers ahead: no more dead time between them."),
      impact: idle.missedResources,
      metric: { label: tl("Temps à l'arrêt", "Idle time"), value: clock(idle.idle), ref: tl("repère : 0:00", "mark: 0:00"), ratio: Math.min(1, idle.idle / (idle.window * 0.3)) },
      view: "economie",
    });
  }

  // 3. Villagers lost, against the opponents' average.
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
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
  if (economy) {
    const mine = economy.players.filter((p) => Number(p.team) === Number(me.team)).reduce((s, p) => s + p.lostValue, 0);
    const theirs = economy.players.filter((p) => Number(p.team) !== Number(me.team)).reduce((s, p) => s + p.lostValue, 0);
    if (mine > 0 && theirs > 0 && theirs / mine <= THRESHOLDS.tradeBad) {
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

  const kept = out.filter((p) => p.impact >= MIN_IMPACT).sort((a, b) => b.impact - a.impact);
  const strength =
    facts.kills > 0 && facts.losses > 0 && facts.kills / facts.losses >= THRESHOLDS.tradeGood
      ? tl(`${facts.kills} unités détruites pour ${facts.losses} perdues : tes combats rapportent.`, `${facts.kills} units destroyed for ${facts.losses} lost: your fights pay off.`)
      : null;
  return { top: kept.slice(0, 3), strength };
}
