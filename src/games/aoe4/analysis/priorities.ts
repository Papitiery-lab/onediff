import { tl } from "@/i18n/analysis-lang";
import { computeFacts, type GameFacts } from "./aoe4";
import type { AgeComparison, TimingReading } from "./age-benchmark";
import { BANK_PHASE_LABEL } from "./bank";
import { THRESHOLDS } from "./aoe4";
import type { EconomyReport } from "./economy";
import { BAD_CHOICE, GOOD_CHOICE, isDefensiveChoice, realChoices } from "./choices";
import type { Phase } from "./compositions";
import type { CostOf } from "./economy";
import { idleCheck, villagerGoal, VILLAGER_RATE } from "./missed";
import { placeInRange, playerMarks, proBenchmarkFor } from "./pro-benchmarks";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import type { Reading } from "./matchup";
import type { ReflexReading } from "./reflexes";
import { listing, sentence, variant } from "./phrasing";
import { teamContext, type TeamContext } from "./team";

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
  id: "bank" | "idle" | "raids" | "fights" | "feudal" | "choices" | "pros" | "cover" | "reflex";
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
/** A trade score, two decimals at most, with the decimal mark of the language (×0,76). */
const score = (n: number) => `×${new Intl.NumberFormat(tl("fr-FR", "en-US"), { maximumFractionDigits: 2 }).format(n)}`;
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
  /** Fights and defense readings (matchup.ts, defense.ts): their good verdicts become strengths here. */
  readings?: Reading[];
}): { top: Priority[]; strengths: string[]; team: TeamContext | null } {
  const { summary, me, facts, economy, ages } = input;
  const out: Priority[] = [];
  const seed = (id: string) => `${summary.gameId}:${me.profileId}:${id}`;
  const say = (id: string, options: [string, string][]) => variant(seed(id), options);
  // Teammates in 2v2 to 4v4 (team.ts): context for the texts, and the "cover your ally" rule.
  const team = teamContext(summary, me);
  const allies = team?.members.filter((m) => !m.me) ?? [];

  // The other side of the game: the marks below are held against them as well as against the site's mark
  // (08/12 audit, 1 832 games: absolute marks alone fired as often on winners as on losers).
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  const foeBanks = foes.map((p) => computeFacts(p).averageBank).filter((v): v is number => v !== null);
  const foeBank = foeBanks.length ? foeBanks.reduce((a, b) => a + b, 0) / foeBanks.length : null;

  // 1. Resources left unspent (weighted by the phase of the game, bank.ts), and clearly more than the other side.
  if (facts.averageBank !== null && facts.bank && facts.averageBank > THRESHOLDS.bankHigh && (foeBank === null || facts.averageBank > foeBank + BANK_GAP)) {
    const b = facts.bank;
    out.push({
      id: "bank",
      title: say("bank-t", [
        ["Dépense ce qui dort", "Spend what's sitting idle"],
        ["Fais travailler ta réserve", "Put your bank to work"],
        ["Moins de réserve, plus d'unités", "Less bank, more units"],
      ]),
      why: tl(
        `${nf(b.peak.amount)} ressources en réserve à ${clock(b.peak.at)}, surtout ${BANK_PHASE_LABEL[b.worstPhase]}. En moyenne ${nf(facts.averageBank)}${foeBank !== null ? `, contre ${nf(foeBank)} en face` : ""} : autant d'unités qui n'étaient pas sur la carte.`,
        `${nf(b.peak.amount)} resources banked at ${clock(b.peak.at)}, mostly ${BANK_PHASE_LABEL[b.worstPhase]}. ${nf(facts.averageBank)} on average${foeBank !== null ? `, against ${nf(foeBank)} on the other side` : ""}: units that never made it to the map.`,
      ),
      fix: say("bank-f", [
        ["Au-dessus de 1 000, pose un bâtiment de production de plus ou lance une amélioration.", "Above 1,000, add one more production building or start an upgrade."],
        ["Garde un œil sur tes ressources : à 1 000, c'est le signal d'une caserne ou d'une écurie en plus.", "Watch your resources: at 1,000, that's the cue for one more barracks or stable."],
        ["Produis depuis plus de bâtiments à la fois : ta réserve doit rester sous 1 000.", "Produce from more buildings at once: keep your bank under 1,000."],
      ]),
      impact: Math.round(facts.averageBank),
      metric: { label: tl("Réserve moyenne", "Average bank"), value: nf(facts.averageBank), ref: tl(`repère du site : sous ${nf(THRESHOLDS.bankHigh)}`, `site mark: under ${nf(THRESHOLDS.bankHigh)}`), ratio: Math.min(1, facts.averageBank / (THRESHOLDS.bankHigh * 2)) },
      view: "economie",
    });
  }

  // 2. Town center idle over the first minutes.
  // One rule, shared with the Economy tab (missed.ts idleCheck, Martin 09/12: never two verdicts).
  const check = idleCheck(summary, me);
  const idle = check?.idle ?? null;
  const { baseline = 0, at = Math.min(900, summary.duration), myWork = 0, foeWork = null } = check ?? {};
  const allyWork = allies.length ? allies.reduce((n, m) => n + m.villagers15, 0) / allies.length : null;
  const idleImpact = check?.impact ?? 0;
  if (idle && idleImpact >= 500) {
    out.push({
      id: "idle",
      title: idle.townCenters > 1
        ? say("idle-t", [["Garde tes centres-villes en production", "Keep your Town Centers producing"], ["Plus un seul centre-ville au repos", "No more resting Town Centers"]])
        : say("idle-t", [["Garde ton centre-ville en production", "Keep your Town Center producing"], ["Ton centre-ville ne doit jamais dormir", "Never let your Town Center sleep"]]),
      why: tl(
        `${clock(idle.idle)} sans villageois en production sur les ${Math.round(idle.window / 60)} premières minutes, hors raids : environ ${nf(idle.missedResources)} ressources en moins.${foeWork !== null ? ` À ${clock(at)}, tu en avais produit ${Math.round(myWork)}, contre ${Math.round(foeWork)} en moyenne en face.` : ""}${allyWork !== null ? ` Tes alliés : ${Math.round(allyWork)}.` : ""}${baseline ? ` Seul l'écart aux meilleurs compte (ils laissent ~${nf(baseline)} à cette estimation).` : ""}`,
        `${clock(idle.idle)} with no villager in production over the first ${Math.round(idle.window / 60)} minutes, raids aside: about ${nf(idle.missedResources)} resources lost.${foeWork !== null ? ` At ${clock(at)}, you had trained ${Math.round(myWork)}, against ${Math.round(foeWork)} on average on the other side.` : ""}${allyWork !== null ? ` Your allies: ${Math.round(allyWork)}.` : ""}${baseline ? ` Only the gap to the best counts (they leave ~${nf(baseline)} to this estimate).` : ""}`,
      ),
      fix: say("idle-f", [
        ["Mets 2 ou 3 villageois en file d'avance : plus de temps mort entre deux.", "Queue 2 or 3 villagers ahead: no more dead time between them."],
        ["Garde toujours un villageois en file, même pendant un passage d'âge ou une bataille.", "Always keep one villager queued, even during an age-up or a fight."],
        ["Un raccourci clavier sur le centre-ville toutes les 20 s : c'est le réflexe des meilleurs.", "A hotkey tap on your Town Center every 20 s: that's what the best do."],
      ]),
      impact: idleImpact,
      metric: { label: tl("Temps à l'arrêt", "Idle time"), value: clock(idle.idle), ref: tl("repère : 0:00", "mark: 0:00"), ratio: Math.min(1, idle.idle / (idle.window * 0.3)) },
      view: "economie",
    });
  }

  // 3. Villagers lost, against the opponents' average.
  const lostMine = villagersLostBy(me);
  const lostFoes = foes.length ? foes.reduce((n, p) => n + villagersLostBy(p), 0) / foes.length : 0;
  const allyPlayers = summary.players.filter((p) => Number(p.profileId) !== Number(me.profileId) && Number(p.team) === Number(me.team));
  const alliesLost = allyPlayers.length ? allyPlayers.reduce((n, p) => n + villagersLostBy(p), 0) / allyPlayers.length : null;
  const targeted = alliesLost !== null && lostMine >= 2 * Math.max(2, alliesLost);
  if (lostMine >= 8 && lostMine >= 1.5 * lostFoes) {
    out.push({
      id: "raids",
      title: say("raids-t", [
        ["Protège tes villageois des raids", "Protect your villagers from raids"],
        ["Ferme la porte aux raids", "Shut the door on raids"],
      ]),
      why: tl(
        `${lostMine} villageois perdus, contre ${Math.round(lostFoes)} en moyenne en face : chacun coûte 50 ressources et 20 s de production.${targeted ? ` Tes alliés n'en ont perdu que ${Math.round(alliesLost)} en moyenne : c'est toi que l'équipe adverse visait.` : ""}`,
        `${lostMine} villagers lost, against ${Math.round(lostFoes)} on average on the other side: each costs 50 resources and 20 s of production.${targeted ? ` Your allies lost only ${Math.round(alliesLost)} on average: you were the other team's target.` : ""}`,
      ),
      fix: targeted
        ? say("raids-f", [
            ["Annonce chaque raid à ton équipe et pose une tour sur ta ligne d'or : tu es la cible, rends-la coûteuse.", "Call every raid to your team and put a tower on your gold line: you're the target, make it expensive."],
            ["Quand tu es la cible, une tour et quelques lanciers à la maison valent plus qu'une unité de plus au front.", "When you're the target, a tower and a few spears at home are worth more than one more unit at the front."],
          ])
        : say("raids-f", [
            ["Garde quelques unités près des villageois et rentre-les au centre-ville dès qu'un raid arrive.", "Keep a few units near your villagers and garrison them as soon as a raid arrives."],
            ["Une tour près de l'or et la cloche dès le premier cavalier : ton économie tient.", "A tower by the gold and the bell at the first rider: your economy holds."],
          ]),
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
        title: say("fights-t", [
          ["Choisis mieux tes combats", "Pick your fights better"],
          ["Ne te bats que quand tu gagnes", "Only fight the fights you win"],
        ]),
        why: tl(
          `${facts.losses} unités perdues pour ${facts.kills} détruites. ${team ? "Ton équipe" : "Au total"} : ${nf(mine)} ressources perdues contre ${nf(theirs)} en face.`,
          `${facts.losses} units lost for ${facts.kills} destroyed. ${team ? "Your team" : "Overall"}: ${nf(mine)} resources lost against ${nf(theirs)} on the other side.`,
        ),
        fix: team && allies.length
          ? say("fights-f", [
              [`Attaque en même temps que ${listing(allies.map((m) => m.name))} : à deux armées, l'échange tourne en ta faveur.`, `Attack together with ${listing(allies.map((m) => m.name))}: with two armies, the trade turns your way.`],
              ["Recule vers tes alliés ou tes tours tant que tu n'as pas l'avantage, puis frappez ensemble.", "Fall back to your allies or towers until you have the edge, then hit together."],
            ])
          : say("fights-f", [
              ["Recule tant que tu n'as pas l'avantage de composition ou de terrain.", "Pull back until you have the composition or terrain edge."],
              ["Avant d'engager, compte : si l'armée en face est plus grosse ou te contre, recule sous tes tours.", "Before you engage, count: if their army is bigger or counters yours, fall back under your towers."],
            ]),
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
      title: say("feudal-t", [["Passe Féodal plus tôt", "Hit Feudal Age sooner"], ["Gagne du temps sur ton Féodal", "Shave time off your Feudal"]]),
      why: tl(`Féodal à ${clock(feudal.mine)}, ${feudal.diff} s après la moyenne de ta civilisation à ton rang (${clock(feudal.average)}).`, `Feudal at ${clock(feudal.mine)}, ${feudal.diff} s after the average for your civilization at your rank (${clock(feudal.average)}).`),
      fix: say("feudal-f", [
        ["Compare ton build à celui des pros, onglet Builds : l'écart se voit étape par étape.", "Compare your build to the pros' in the Builds tab: the gap shows step by step."],
        ["Envoie tes 6 premiers villageois sur la nourriture et le bois sans pause : c'est là que se perdent les secondes.", "Send your first 6 villagers to food and wood without a pause: that's where the seconds go."],
      ]),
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
        choiceWhy = tl(`${sentence(ageName)}, tes ${bad} perdent leurs échanges contre ${enemy} (${score(mine.score)} ; au-dessus de ×1, une unité gagne).`, `${sentence(ageName)}, your ${bad} lose their trades against ${enemy} (${score(mine.score)}; above ×1 a unit wins).`);
        choiceFix = better
          ? say("choices-f", [
              [`Face à cette armée, passe sur ${better} : ils gagnent l'échange.`, `Against this army, switch to ${better}: they win the trade.`],
              [`${sentence(better)} auraient fait la différence ici : garde-les en tête pour ce match-up.`, `${sentence(better)} would have made the difference here: keep them in mind for this matchup.`],
            ])
          : say("choices-f", [
              ["Regarde l'armée adverse avant de lancer ta production et choisis l'unité qui la contre.", "Check the enemy army before you queue units and pick the one that counters it."],
              ["Un coup d'œil à l'armée en face toutes les 2 minutes, et adapte ta production.", "Glance at the enemy army every 2 minutes and adapt your production."],
            ]);
      }
    }
  }
  // Unit choices are blamed only when the viewer lost more units than they killed (08/12 audit): the counter
  // scores alone fired as often on winners as on losers (25 % against 23 %); with this check, 8 % against 20 %.
  if (choiceCost > 0 && worstScore < 1 && ownTradesLost)
    out.push({
      id: "choices",
      title: say("choices-t", [["Adapte tes unités à l'armée en face", "Match your units to the enemy army"], ["Joue le contre", "Play the counter"]]),
      why: `${choiceWhy} ${tl(`Environ ${nf(choiceCost)} ressources mal placées.`, `About ${nf(choiceCost)} resources misplaced.`)}`,
      fix: choiceFix,
      impact: Math.round(choiceCost / 50) * 50,
      metric: { label: tl("Score des échanges", "Trade score"), value: score(worstScore), ref: tl(`repère : au-dessus de ${score(BAD_CHOICE)}`, `mark: above ${score(BAD_CHOICE)}`), ratio: Math.min(1, worstScore) },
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
          title: say("pros-t", [["Rattrape les meilleurs sur les villageois", "Catch up with the best on villagers"], ["Plus de villageois avant 10:00", "More villagers before 10:00"]]),
          why: tl(`${mine10} villageois à 10:00. Les joueurs Conquérant en ont ${range.p25} à ${range.p75} (médiane ${range.med}, ${scope}, ${range.n} parties).`, `${mine10} villagers at 10:00. Conqueror players have ${range.p25} to ${range.p75} (median ${range.med}, ${scope}, ${range.n} games).`),
          fix: say("pros-f", [
            ["Enchaîne les villageois sans pause jusqu'à 10:00 : c'est le point commun de tous les plans des meilleurs.", "Chain villagers without a break up to 10:00: every top plan has that in common."],
            [`Vise ${range.med} villageois à 10:00, la médiane des meilleurs : le reste du plan suit.`, `Aim for ${range.med} villagers at 10:00, the median of the best: the rest of the plan follows.`],
          ]),
          impact: Math.round(((range.p25 - mine10) * VILLAGER_RATE * (Math.min(summary.duration, 1200) - 600)) / 50) * 50,
          metric: { label: tl("Villageois à 10:00", "Villagers at 10:00"), value: String(mine10), ref: tl(`Conquérant : ${range.p25}–${range.p75}`, `Conqueror: ${range.p25}–${range.p75}`), ratio: Math.min(1, mine10 / range.med) },
          view: "builds",
        });
      else proStrength = tl(`${mine10} villageois à 10:00, au niveau des joueurs Conquérant (${range.p25}–${range.p75}, ${scope}).`, `${mine10} villagers at 10:00, on par with Conqueror players (${range.p25}–${range.p75}, ${scope}).`);
    }
  }

  // 8. Team games: an ally raided hard while the viewer had the biggest army of the team (team.ts). In the
  // 08/12 audit, a team whose most hurt player lost 15+ villagers by 20:00 won 16 % of its games.
  if (team?.cover) {
    const c = team.cover;
    out.push({
      id: "cover",
      title: say("cover-t", [
        [`Couvre ${c.ally.name} sous les raids`, `Cover ${c.ally.name} under raids`],
        [`Ne laisse pas ${c.ally.name} seul face aux raids`, `Don't leave ${c.ally.name} alone against raids`],
      ]),
      why: tl(
        `${c.ally.name} a perdu ${c.lost} villageois entre ${clock(c.from)} et ${clock(c.to)}, pendant que tu avais ${c.myArmy} unités en vie, la plus grosse armée de ton équipe. Une équipe tient autant que son joueur le plus touché.`,
        `${c.ally.name} lost ${c.lost} villagers between ${clock(c.from)} and ${clock(c.to)}, while you had ${c.myArmy} units alive, the biggest army on your team. A team is only as strong as its most hurt player.`,
      ),
      fix: say("cover-f", [
        [`Dès que ${c.ally.name} signale un raid, envoie 5 ou 6 unités rapides chez lui : chasser un raid coûte moins que perdre 10 villageois.`, `As soon as ${c.ally.name} calls a raid, send 5 or 6 fast units over: chasing a raid costs less than losing 10 villagers.`],
        [`Garde un groupe mobile entre ta base et celle de ${c.ally.name} : il répond aux raids des deux côtés.`, `Keep a mobile group between your base and ${c.ally.name}'s: it answers raids on both sides.`],
      ]),
      // 50 resources a villager, plus half again for the production time the ally loses replacing them.
      impact: c.lost * 75,
      metric: { label: tl("Villageois perdus par ton allié", "Villagers your ally lost"), value: String(c.lost), ref: tl(`en face : ${Math.round(team.foeLost20)} en moyenne`, `other side: ${Math.round(team.foeLost20)} on average`), ratio: Math.min(1, c.lost / 30) },
      view: "joueurs",
    });
  }

  // 9. Reflexes against heavy cavalry in Feudal Age and against a tower rush (reflexes.ts, Martin 09/12).
  const badReflex = (input.readings ?? [])
    .filter((r): r is ReflexReading => (r.key === "cav-answer" || r.key === "tower-rush") && r.tone === "bad")
    .map((r) => ({ r, lost: r.villagersLost }))
    .sort((a, b) => b.lost - a.lost)[0];
  if (badReflex) {
    const rush = badReflex.r.key === "tower-rush";
    out.push({
      id: "reflex",
      title: rush
        ? say("reflex-t", [["Réponds au tower rush sans tour", "Answer a tower rush without towers"], ["Casse le tower rush", "Break the tower rush"]])
        : say("reflex-t", [["Des lanciers contre la cavalerie lourde", "Spearmen against heavy cavalry"], ["Arrête la cavalerie lourde dès la Féodale", "Stop heavy cavalry in Feudal Age"]]),
      why: badReflex.r.detail,
      fix: rush
        ? say("reflex-f", [
            ["Déplace l'or vers un autre filon tout de suite, et mets le bois dans des archers puis des béliers : la tour tombe, tes villageois restent en vie.", "Move gold to another deposit right away, and put wood into archers then rams: the tower falls, your villagers live."],
            ["Ne pose pas de tour en face de sa tour : un camp de mineurs ailleurs, des archers, puis des béliers.", "Don't build a tower against their tower: a mining camp elsewhere, archers, then rams."],
          ])
        : say("reflex-f", [
            ["Dès les premiers cavaliers lourds, lance des lanciers en continu et pose une tour sur ta ligne d'or.", "At the first heavy riders, train spearmen nonstop and put a tower on your gold line."],
            ["Garde une caserne prête : 5 lanciers dans la minute qui suit les premiers chevaliers.", "Keep a barracks ready: 5 spearmen within a minute of the first knights."],
          ]),
      impact: badReflex.lost * 150,
      metric: { label: tl("Villageois perdus ensuite", "Villagers lost after"), value: String(badReflex.lost), ref: tl("repère : réponse en moins de 2 minutes", "mark: an answer within 2 minutes"), ratio: Math.min(1, badReflex.lost / 15) },
      view: "combats",
    });
  }

  const kept = out.filter((p) => p.impact >= MIN_IMPACT).sort((a, b) => b.impact - a.impact);

  // Strengths: the mirror of each rule above, with the same marks (nothing new is invented), most telling first.
  const strengths: string[] = [];
  if (goodAges.length) strengths.push(tl(`Tes unités gagnent leurs échanges ${goodAges.join(" et ")} : bon choix face à l'armée en face.`, `Your units win their trades ${goodAges.join(" and ")}: a good pick against the army in front.`));
  if (facts.kills > 0 && facts.losses > 0 && facts.kills / facts.losses >= THRESHOLDS.tradeGood) strengths.push(tl(`${facts.kills} unités détruites pour ${facts.losses} perdues : tes combats rapportent.`, `${facts.kills} units destroyed for ${facts.losses} lost: your fights pay off.`));
  if (lostFoes >= 8 && lostMine * 1.5 <= lostFoes) strengths.push(tl(`Seulement ${lostMine} villageois perdus contre ${Math.round(lostFoes)} en face : tes raids passent, les leurs non.`, `Only ${lostMine} villagers lost against ${Math.round(lostFoes)} on the other side: your raids land, theirs don't.`));
  if (proStrength) strengths.push(proStrength);
  // Good verdicts the Fights tab already gives (Martin, 09/12): one rule, shown in both places.
  for (const r of input.readings ?? []) {
    if (r.tone !== "good") continue;
    if (r.key === "raid-reaction")
      strengths.push(tl(`${r.title} : des unités produites dans la minute pour répondre.`, `${r.title}: units trained within the minute to answer.`));
    else if (r.key === "superiority") strengths.push(tl(`${r.title}, et bien exploitée : des villageois adverses tués.`, `${r.title}, and well used: enemy villagers killed.`));
    // No strength for a good answer to heavy cavalry: 09/12 audit, it hit winners (44 %) no more than the rest.
    else if (r.key === "tower-rush") strengths.push(tl("Tower rush bien géré : or déplacé, archers et engins de siège, sans tour en réponse.", "Tower rush well handled: gold moved, archers and siege, no tower in answer."));
    else if (r.key === "defenses-paid") strengths.push(tl("Tes défenses ont payé : moins de villageois perdus une fois posées.", "Your defenses paid off: fewer villagers lost once they were up."));
  }
  // Villagers: kept as strengths (Martin, 09/12). No bank strength (Martin, 09/12): only the weakness stays.
  const target = villagerGoal(me.civilization);
  if (facts.villagersBuilt >= target) strengths.push(tl(`${facts.villagersBuilt} villageois produits : objectif de ${target} atteint.`, `${facts.villagersBuilt} villagers produced: the ${target} goal is reached.`));
  // Not for the Vikings (Martin, 09/12).
  else if (me.civilization !== "vikings" && facts.longestVillagerGap && facts.longestVillagerGap.to - facts.longestVillagerGap.from <= THRESHOLDS.villagerGap) strengths.push(tl("Production de villageois continue : jamais plus de 45 s d'arrêt avant le Château.", "Villager production kept going: never more than 45 s stopped before Castle Age."));
  if (feudal && feudal.diff <= -20) strengths.push(tl(`Féodal ${-feudal.diff} s plus tôt que la moyenne de ta civilisation à ton rang.`, `Feudal ${-feudal.diff} s sooner than the average for your civilization at your rank.`));
  // Team games: the role the viewer held for the team, when it paid off (team.ts).
  if (team && team.mine.role === "pressure" && facts.kills >= facts.losses && team.members.every((m) => m.army10 <= team.mine.army10))
    strengths.push(tl(`Rôle de pression tenu : ${team.mine.army10} unités à 10:00, la plus grosse armée de ton équipe, et des échanges gagnés.`, `Pressure role held: ${team.mine.army10} units by 10:00, the biggest army on your team, and trades won.`));
  else if (team && team.mine.role === "eco" && team.members.every((m) => m.villagers15 <= team.mine.villagers15) && allies.some((m) => m.role === "pressure"))
    strengths.push(tl(`Bon partage des rôles : ${listing(allies.filter((m) => m.role === "pressure").map((m) => m.name))} a tenu la pression pendant que tu développais la meilleure économie de l'équipe (${team.mine.villagers15} villageois à 15:00).`, `Good split of roles: ${listing(allies.filter((m) => m.role === "pressure").map((m) => m.name))} kept the pressure on while you built the team's best economy (${team.mine.villagers15} villagers by 15:00).`));
  return { top: kept.slice(0, 3), strengths: strengths.slice(0, 3), team };
}
