import { tl } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";
import type { Reading } from "./matchup";
import { ageupKind } from "./age-benchmark";
import { forcedStops, type ForcedStop } from "./pressure";
import { idleBaseline } from "./rank-marks";
import { expectedVillagers, townCenterEvents, townCenterSummary, VILLAGER_SECONDS, VILLAGER_TARGET, villagerSlots, villagerTimes, villagerWork } from "./villagers";

/**
 * Resources left on the table: villagers that were never trained (the town center
 * standing idle) and gold from sacred sites and relics.
 *
 * The aoe4world summary has no town-center idle time and no hold time for sacred
 * sites, so both are estimates:
 * - each town center standing trains a villager every 20 s (a second town center
 *   counts from the moment it is up); a villager gathers about 40 resources a minute;
 * - a relic in a religious building, or a sacred site held, gives about 100 gold a
 *   minute. Sites can be lost and the summary does not say when, so gold from sites
 *   and relics is an upper bound ("jusqu'à").
 */
export const VILLAGER_RATE = 40 / 60;
export const HOLY_GOLD_PER_MIN = 100;
/** Window for town-center idle time: the first 20 minutes, or until 100 villagers. */
export const IDLE_WINDOW = 20 * 60;

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const nf = { format: (n: number) => new Intl.NumberFormat(tl("fr-FR", "en-US")).format(n) };
const round = (n: number, to: number) => Math.round(n / to) * to;

export type TownCenterIdle = {
  /** Window looked at, in seconds. */
  window: number;
  /** Seconds without a villager in production (gaps longer than one villager). */
  idle: number;
  /** Resources the missing villagers would have gathered over the window. */
  missedResources: number;
  /** Most town centers standing at once, and when the second one came up. */
  townCenters: number;
  secondAt: number | null;
};

export function townCenterIdle(p: SummaryPlayer, duration: number, target = VILLAGER_TARGET): TownCenterIdle | null {
  const times = villagerTimes(p);
  if (times.length < 5) return null;
  const window = Math.min(duration, IDLE_WINDOW, times[Math.min(times.length, target) - 1]);
  if (window < 300) return null;
  const events = townCenterEvents(p);
  // Town-center work, in standard villagers (a Jin mounted villager counts 35 s).
  const slots = villagerSlots(p);
  const trained = (t: number) => villagerWork(p, t, slots);
  // Town-center time without a villager in production, all town centers together.
  const expected = (t: number) => Math.min(target, expectedVillagers(p, t, events));
  const idle = Math.max(0, (expected(window) - trained(window)) * VILLAGER_SECONDS);
  // Shortfall against town centers that never stop, step by step.
  let missed = 0;
  for (let t = VILLAGER_SECONDS; t <= window; t += VILLAGER_SECONDS) {
    missed += Math.max(0, Math.floor(expected(t) - trained(t))) * VILLAGER_SECONDS * VILLAGER_RATE;
  }
  const { max, secondAt } = townCenterSummary(p, window);
  return { window, idle: Math.round(idle), missedResources: round(missed, 50), townCenters: max, secondAt };
}

export type HolySide = {
  /** Sacred-site captures, in seconds. */
  sites: number[];
  /** Relics deposited in a building, in seconds. */
  relics: number[];
  /** Upper bound on the gold they produced until the end of the game. */
  gold: number;
};

export type HolyReport = { mine: HolySide; theirs: HolySide; castleAt: number | null };

const acts = (p: SummaryPlayer, key: string) => (p.actions?.[key] ?? []).filter((t) => typeof t === "number" && t > 0);

function side(ps: SummaryPlayer[], duration: number): HolySide {
  const sites = ps.flatMap((p) => acts(p, "monkCaptureHolySite")).sort((a, b) => a - b);
  const relics = ps.flatMap((p) => acts(p, "monkStatetreeDepositRelic")).sort((a, b) => a - b);
  const gold = [...sites, ...relics].reduce((n, t) => n + ((duration - t) / 60) * HOLY_GOLD_PER_MIN, 0);
  return { sites, relics, gold: round(gold, 100) };
}

export function holyReport(summary: GameSummary, myTeam: number): HolyReport {
  const mine = summary.players.filter((p) => Number(p.team) === myTeam);
  const theirs = summary.players.filter((p) => Number(p.team) !== myTeam);
  const castles = summary.players.map((p) => computeFacts(p).castleAt).filter((t): t is number => t !== null);
  return {
    mine: side(mine, summary.duration),
    theirs: side(theirs, summary.duration),
    castleAt: castles.length ? Math.min(...castles) : null,
  };
}

const count = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
const describe = (s: HolySide) =>
  [s.sites.length && tl(`${count(s.sites.length, tl("prise de lieu sacré", "holy site capture"), tl("prises de lieux sacrés", "holy site captures"))} (la première à ${clock(s.sites[0])})`, `${count(s.sites.length, tl("prise de lieu sacré", "holy site capture"), tl("prises de lieux sacrés", "holy site captures"))} (the first at ${clock(s.sites[0])})`), s.relics.length && `${count(s.relics.length, tl("relique déposée", "relic deposited"), tl("reliques déposées", "relics deposited"))}`]
    .filter(Boolean)
    .join(tl(" et ", " and "));

/** Villagers a player lost during the game (any kind, mounted ones included). */
const villagersLostBy = (p: SummaryPlayer) =>
  p.buildOrder.filter((it) => it.type === "Unit" && /(^|\/)(mounted_|gilded_)?villager$/.test(it.icon.replace(/\.png$/, ""))).reduce((n, it) => n + it.destroyed.length, 0);

/** Readings on idle town center and on sacred sites and relics. */
/**
 * Villager goal (Martin, 08/12): 100 for every civilization, 95 for the Jin (about 23 mounted villagers
 * are almost sure by mid game). The Order of the Dragon keeps 100 (Martin, 09/12): Diamond+ players reach
 * it around 24:00 in long games, before the Jin, even though their villager boost only comes in Imperial.
 */
export const villagerGoal = (civilization: string): number => (civilization === "jin_dynasty" ? 95 : 100);

export type IdleCheck = {
  idle: TownCenterIdle;
  /** Resources over what the Conqueror winners of the mode leave (0 when the player trained more than the other side). */
  impact: number;
  baseline: number;
  at: number;
  myWork: number;
  foeWork: number | null;
};

/**
 * The one town-center rule of the site (Top 3 and Economy tab, 08/12 audit):
 * - villagers that did not come out because of an attack are not an idle town center (Martin, 08/12);
 * - only what goes beyond the Conqueror winners of the same mode counts (they too leave a median of
 *   about 1 000 resources to this estimate: age-ups, deliberate stops);
 * - and only when the player trained fewer villagers than the other side by 15:00 (standard villagers,
 *   a Jin mounted villager weighs its 35 s): it fired on 23 % of winners instead of 64 %.
 */
export function idleCheck(summary: GameSummary, me: SummaryPlayer): IdleCheck | null {
  const raw = townCenterIdle(me, summary.duration, villagerGoal(me.civilization));
  if (!raw) return null;
  const denied = forcedStops(summary).filter((f) => f.victim === Number(me.profileId)).reduce((n, f) => n + f.denied, 0);
  const mates = summary.players.filter((p) => Number(p.team) === Number(me.team)).length;
  const baseline = idleBaseline(ageupKind(summary.leaderboard, mates));
  const idle = {
    ...raw,
    idle: Math.max(0, raw.idle - denied * VILLAGER_SECONDS),
    missedResources: Math.max(0, round(raw.missedResources - denied * VILLAGER_SECONDS * VILLAGER_RATE, 50)),
  };
  const at = Math.min(900, summary.duration);
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  const myWork = villagerWork(me, at);
  const foeWork = foes.length ? foes.reduce((n, p) => n + villagerWork(p, at), 0) / foes.length : null;
  const behind = foeWork === null || myWork < foeWork;
  return { idle, impact: behind ? Math.max(0, idle.missedResources - baseline) : 0, baseline, at, myWork, foeWork };
}

export function missedReadings(summary: GameSummary, profileId: number): Reading[] {
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return [];
  const out: Reading[] = [];

  // Same rule and same marks as the Top 3 (idleCheck): 500 to show it, 1 000 (MIN_IMPACT) for red.
  const check = idleCheck(summary, me);
  const idle = check && check.impact >= 500 ? check.idle : null;
  if (idle) {
    out.push({
      tone: check!.impact >= 1000 ? "bad" : "risky",
      title: idle.townCenters > 1 ? tl("Centres-villes à l'arrêt", "Town Centers idle") : tl("Centre-ville à l'arrêt", "Town Center idle"),
      detail: tl(`Sur les ${Math.round(idle.window / 60)} premières minutes, ${idle.townCenters > 1 ? tl(`tes ${idle.townCenters} centres-villes (le deuxième dès ${clock(idle.secondAt ?? 0)}) sont restés en tout`, `your ${idle.townCenters} Town Centers (the second one from ${clock(idle.secondAt ?? 0)}) stayed idle for a total of`) : tl("ton centre-ville est resté", "your Town Center stayed idle for")} environ ${clock(idle.idle)} sans villageois en production. Les villageois manquants auraient récolté environ ${nf.format(idle.missedResources)} ressources. Estimation : un villageois toutes les 20 s par centre-ville, ajusté selon la civilisation (Français, dynastie Song, villageois montés Jin, Vikings, Horde d'or), 40 ressources par minute chacun ; le temps passé sur une technologie du centre-ville compte ici comme un arrêt.`, `Over the first ${Math.round(idle.window / 60)} minutes, ${idle.townCenters > 1 ? tl(`tes ${idle.townCenters} centres-villes (le deuxième dès ${clock(idle.secondAt ?? 0)}) sont restés en tout`, `your ${idle.townCenters} Town Centers (the second one from ${clock(idle.secondAt ?? 0)}) stayed idle for a total of`) : tl("ton centre-ville est resté", "your Town Center stayed idle for")} about ${clock(idle.idle)} with no villager in production. The missing villagers would have gathered about ${nf.format(idle.missedResources)} resources. Estimate: one villager every 20 s per Town Center, adjusted for the civilization (French, Song Dynasty, Jin mounted villagers, Vikings, Golden Horde), 40 resources per minute each; time spent on a Town Center technology counts here as a stop.`),
    });
  }

  // Production cut by an attack, suffered or caused.
  const stops = forcedStops(summary);
  const hurt = (s: ForcedStop) =>
    [s.villagersLost && count(s.villagersLost, tl("villageois perdu", "villager lost"), tl("villageois perdus", "villagers lost")), s.buildingsLost && count(s.buildingsLost, tl("bâtiment perdu", "building lost"), tl("bâtiments perdus", "buildings lost")), s.unitsLost && count(s.unitsLost, tl("unité perdue", "unit lost"), tl("unités perdues", "units lost"))]
      .filter(Boolean)
      .join(", ");
  const suffered = stops.filter((s) => s.victim === profileId);
  if (suffered.length) {
    const worst = [...suffered].sort((a, b) => b.denied - a.denied)[0];
    const denied = suffered.reduce((n, s) => n + s.denied, 0);
    out.push({
      tone: denied >= 6 ? "bad" : "risky",
      title: tl("Production coupée par les raids", "Production cut by raids"),
      detail: tl(`${count(suffered.length, tl("coupure", "cut"), tl("coupures", "cuts"))} de villageois tombent pendant une attaque, soit ${count(denied, tl("villageois", "villager"), tl("villageois_pl", "villagers"))} qui ne sont pas sortis. La plus longue : ${clock(worst.to - worst.from)} sans villageois de ${clock(worst.from)} à ${clock(worst.to)}, ${hurt(worst)}${worst.attackers[0] ? tl(`, surtout face à ${worst.attackers[0].name}`, `, mostly against ${worst.attackers[0].name}`) : ""}. Garder le centre-ville en production pendant un raid (villageois à l'abri, file pleine) limite les dégâts.`, `${count(suffered.length, tl("coupure", "cut"), tl("coupures", "cuts"))} of villager production dropped during an attack, so ${count(denied, tl("villageois", "villager"), tl("villageois_pl", "villagers"))} that never came out. The longest: ${clock(worst.to - worst.from)} without villagers from ${clock(worst.from)} to ${clock(worst.to)}, ${hurt(worst)}${worst.attackers[0] ? tl(`, surtout face à ${worst.attackers[0].name}`, `, mostly against ${worst.attackers[0].name}`) : ""}. Keeping the Town Center producing during a raid (villagers sheltered, queue full) limits the damage.`),
    });
  }
  const caused = stops.filter((s) => s.attackers.some((a) => a.profileId === profileId && a.share >= 0.3));
  if (caused.length) {
    const denied = Math.round(caused.reduce((n, s) => n + s.denied * (s.attackers.find((a) => a.profileId === profileId)?.share ?? 0), 0));
    const victims = [...new Set(caused.map((s) => s.victimName))].join(tl(" et ", " and "));
    if (denied >= 1)
      out.push({
        tone: "good",
        title: tl("Ton agression a coupé sa production", "Your aggression cut their production"),
        detail: tl(`Pendant tes attaques, ${victims} ${caused.length > 1 || victims.includes(tl(" et ", " and ")) ? tl("ont", "have") : "a"} arrêté de produire des villageois : environ ${count(denied, tl("villageois", "villager"), tl("villageois_pl", "villagers"))} en moins pour eux, comptés dans tes points MVP. La première coupure : de ${clock(caused[0].from)} à ${clock(caused[0].to)}.`, `During your attacks, ${victims} stopped producing villagers: about ${count(denied, tl("villageois", "villager"), tl("villageois_pl", "villagers"))} fewer for them, counted in your MVP points. The first cut: from ${clock(caused[0].from)} to ${clock(caused[0].to)}.`),
      });
  }

  // Villagers lost to raids, and raids avoided or landed (Martin, 07/12).
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  const lostMine = villagersLostBy(me);
  const lostFoes = foes.length ? foes.reduce((n, p) => n + villagersLostBy(p), 0) / foes.length : 0;
  if (lostMine >= 8 && lostMine >= 1.5 * lostFoes) {
    out.push({
      tone: lostMine >= 20 ? "bad" : "risky",
      title: tl("Villageois perdus", "Villagers lost"),
      detail: tl(`${count(lostMine, tl("villageois perdu", "villager lost"), tl("villageois perdus", "villagers lost"))}, contre ${Math.round(lostFoes)} en moyenne pour les adversaires. Chaque villageois perdu vaut environ 50 ressources de production en moins et un temps de remplacement : surveille les zones de récolte isolées, garde des unités près des lignes de villageois et rentre-les au centre-ville quand un raid arrive.`, `${count(lostMine, tl("villageois perdu", "villager lost"), tl("villageois perdus", "villagers lost"))}, against ${Math.round(lostFoes)} on average for the opponents. Each lost villager is worth about 50 resources of lost production and replacement time: watch isolated gathering spots, keep units near villager lines and pull them back to the Town Center when a raid comes.`),
    });
  } else if (lostFoes >= 8 && lostMine * 1.5 <= lostFoes) {
    out.push({
      tone: "good",
      title: tl("Raids maîtrisés", "Raids under control"),
      detail: tl(`Tu as perdu ${count(lostMine, tl("villageois", "villager"), tl("villageois_pl", "villagers"))}, contre ${Math.round(lostFoes)} en moyenne en face : tes villageois sont restés à l'abri pendant que les adversaires subissaient les raids.`, `You lost ${count(lostMine, tl("villageois", "villager"), tl("villageois_pl", "villagers"))}, against ${Math.round(lostFoes)} on average on the other side: your villagers stayed safe while the opponents suffered the raids.`),
    });
  }

  const holy = holyReport(summary, Number(me.team));
  const team = summary.players.filter((p) => Number(p.team) === Number(me.team)).length > 1;
  const after = holy.castleAt === null ? 0 : summary.duration - holy.castleAt;
  const mineAny = holy.mine.sites.length + holy.mine.relics.length > 0;
  const theirsAny = holy.theirs.sites.length + holy.theirs.relics.length > 0;
  if (theirsAny && !mineAny) {
    out.push({
      tone: "bad",
      title: tl("Lieux sacrés et reliques laissés", "Holy sites and relics left behind"),
      detail: tl(`En face : ${describe(holy.theirs)}. Rien de ton côté. Jusqu'à environ ${nf.format(holy.theirs.gold)} d'or pour eux d'ici la fin, à 100 d'or par minute pour chaque lieu tenu ou relique déposée. Un moine ou un éclaireur sur les lieux sacrés dès le Château coupe cet or.`, `Opposing side: ${describe(holy.theirs)}. Nothing on your side. Up to about ${nf.format(holy.theirs.gold)} gold for them by the end, at 100 gold per minute for each site held or relic deposited. A monk or a scout on the holy sites from Castle Age cuts that gold.`),
    });
  } else if (mineAny && theirsAny) {
    const first = (s: HolySide) => Math.min(s.sites[0] ?? Infinity, s.relics[0] ?? Infinity);
    const total = (s: HolySide) => s.sites.length + s.relics.length;
    const ahead = first(holy.mine) <= first(holy.theirs) && total(holy.mine) >= total(holy.theirs);
    const behind = holy.theirs.gold > 1.3 * holy.mine.gold;
    out.push({
      tone: ahead ? "good" : behind ? "risky" : "info",
      title: ahead ? tl("Premier sur les lieux sacrés", "First on the holy sites") : behind ? tl("Plus d'or sacré en face", "More holy gold on the other side") : tl("Lieux sacrés disputés", "Holy sites contested"),
      detail: tl(`De ton côté : ${describe(holy.mine)}. En face : ${describe(holy.theirs)}. Les lieux perdus en cours de partie ne sont pas dans les données, d'où le décompte en prises.`, `Your side: ${describe(holy.mine)}. Other side: ${describe(holy.theirs)}. Sites lost during the game aren't in the data, hence the count in captures.`),
    });
  } else if (mineAny) {
    out.push({
      tone: "good",
      title: tl("Or sacré pour vous seuls", "Holy gold all to yourselves"),
      detail: tl(`${team ? tl("Ton équipe", "Your team") : "Tu"} : ${describe(holy.mine)}, et rien en face. Jusqu'à environ ${nf.format(holy.mine.gold)} d'or gagné d'ici la fin.`, `${team ? tl("Ton équipe", "Your team") : "Tu"}: ${describe(holy.mine)}, and nothing on the other side. Up to about ${nf.format(holy.mine.gold)} gold earned by the end.`),
    });
  } else if (after >= 8 * 60) {
    const sites = 3;
    out.push({
      tone: "risky",
      title: tl("Or oublié des deux côtés", "Gold forgotten on both sides"),
      detail: tl(`Personne n'a pris de lieu sacré ni de relique, alors que la partie a duré ${Math.round(after / 60)} minutes après le premier passage au Château. Sur une carte à ${sites} lieux sacrés, c'est jusqu'à ${nf.format(round((after / 60) * HOLY_GOLD_PER_MIN * sites, 100))} d'or que ${!team ? tl("tu pouvais", "you could") : tl("ton équipe pouvait", "your team could")} prendre sans combattre.`, `Nobody took a holy site or relic, even though the game lasted ${Math.round(after / 60)} minutes after the first Castle Age. On a map with ${sites} holy sites, that's up to ${nf.format(round((after / 60) * HOLY_GOLD_PER_MIN * sites, 100))} gold that ${!team ? tl("tu pouvais", "you could") : tl("ton équipe pouvait", "your team could")} take without fighting.`),
    });
  }
  return out;
}
