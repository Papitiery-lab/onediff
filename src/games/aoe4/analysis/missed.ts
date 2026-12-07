import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";
import type { Reading } from "./matchup";
import { forcedStops, type ForcedStop } from "./pressure";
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
const nf = new Intl.NumberFormat("fr-FR");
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

export function townCenterIdle(p: SummaryPlayer, duration: number): TownCenterIdle | null {
  const times = villagerTimes(p);
  if (times.length < 5) return null;
  const window = Math.min(duration, IDLE_WINDOW, times[Math.min(times.length, VILLAGER_TARGET) - 1]);
  if (window < 300) return null;
  const events = townCenterEvents(p);
  // Town-center work, in standard villagers (a Jin mounted villager counts 35 s).
  const slots = villagerSlots(p);
  const trained = (t: number) => villagerWork(p, t, slots);
  // Town-center time without a villager in production, all town centers together.
  const expected = (t: number) => Math.min(VILLAGER_TARGET, expectedVillagers(p, t, events));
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
  [s.sites.length && `${count(s.sites.length, "prise de lieu sacré", "prises de lieux sacrés")} (la première à ${clock(s.sites[0])})`, s.relics.length && `${count(s.relics.length, "relique déposée", "reliques déposées")}`]
    .filter(Boolean)
    .join(" et ");

/** Villagers a player lost during the game (any kind, mounted ones included). */
const villagersLostBy = (p: SummaryPlayer) =>
  p.buildOrder.filter((it) => it.type === "Unit" && /(^|\/)(mounted_)?villager$/.test(it.icon.replace(/\.png$/, ""))).reduce((n, it) => n + it.destroyed.length, 0);

/** Readings on idle town center and on sacred sites and relics. */
export function missedReadings(summary: GameSummary, profileId: number): Reading[] {
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return [];
  const out: Reading[] = [];

  const idle = townCenterIdle(me, summary.duration);
  if (idle && idle.missedResources >= 500) {
    out.push({
      tone: idle.missedResources >= 2000 ? "bad" : "risky",
      title: idle.townCenters > 1 ? "Centres-villes à l'arrêt" : "Centre-ville à l'arrêt",
      detail: `Sur les ${Math.round(idle.window / 60)} premières minutes, ${idle.townCenters > 1 ? `tes ${idle.townCenters} centres-villes (le deuxième dès ${clock(idle.secondAt ?? 0)}) sont restés en tout` : "ton centre-ville est resté"} environ ${clock(idle.idle)} sans villageois en production. Les villageois manquants auraient récolté environ ${nf.format(idle.missedResources)} ressources. Estimation : un villageois toutes les 20 s par centre-ville, ajusté selon la civilisation (Français, dynastie Song, villageois montés Jin, Vikings, Horde d'or), 40 ressources par minute chacun ; le temps passé sur une technologie du centre-ville compte ici comme un arrêt.`,
    });
  }

  // Production cut by an attack, suffered or caused.
  const stops = forcedStops(summary);
  const hurt = (s: ForcedStop) =>
    [s.villagersLost && count(s.villagersLost, "villageois perdu", "villageois perdus"), s.buildingsLost && count(s.buildingsLost, "bâtiment perdu", "bâtiments perdus"), s.unitsLost && count(s.unitsLost, "unité perdue", "unités perdues")]
      .filter(Boolean)
      .join(", ");
  const suffered = stops.filter((s) => s.victim === profileId);
  if (suffered.length) {
    const worst = [...suffered].sort((a, b) => b.denied - a.denied)[0];
    const denied = suffered.reduce((n, s) => n + s.denied, 0);
    out.push({
      tone: denied >= 6 ? "bad" : "risky",
      title: "Production coupée par les raids",
      detail: `${count(suffered.length, "coupure", "coupures")} de villageois tombent pendant une attaque, soit ${count(denied, "villageois", "villageois")} qui ne sont pas sortis. La plus longue : ${clock(worst.to - worst.from)} sans villageois de ${clock(worst.from)} à ${clock(worst.to)}, ${hurt(worst)}${worst.attackers[0] ? `, surtout face à ${worst.attackers[0].name}` : ""}. Garder le centre-ville en production pendant un raid (villageois à l'abri, file pleine) limite les dégâts.`,
    });
  }
  const caused = stops.filter((s) => s.attackers.some((a) => a.profileId === profileId && a.share >= 0.3));
  if (caused.length) {
    const denied = Math.round(caused.reduce((n, s) => n + s.denied * (s.attackers.find((a) => a.profileId === profileId)?.share ?? 0), 0));
    const victims = [...new Set(caused.map((s) => s.victimName))].join(" et ");
    if (denied >= 1)
      out.push({
        tone: "good",
        title: "Ton agression a coupé sa production",
        detail: `Pendant tes attaques, ${victims} ${caused.length > 1 || victims.includes(" et ") ? "ont" : "a"} arrêté de produire des villageois : environ ${count(denied, "villageois", "villageois")} en moins pour eux, comptés dans tes points MVP. La première coupure : de ${clock(caused[0].from)} à ${clock(caused[0].to)}.`,
      });
  }

  // Villagers lost to raids, and raids avoided or landed (Martin, 07/12).
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  const lostMine = villagersLostBy(me);
  const lostFoes = foes.length ? foes.reduce((n, p) => n + villagersLostBy(p), 0) / foes.length : 0;
  if (lostMine >= 8 && lostMine >= 1.5 * lostFoes) {
    out.push({
      tone: lostMine >= 20 ? "bad" : "risky",
      title: "Villageois perdus",
      detail: `${count(lostMine, "villageois perdu", "villageois perdus")}, contre ${Math.round(lostFoes)} en moyenne pour les adversaires. Chaque villageois perdu vaut environ 50 ressources de production en moins et un temps de remplacement : surveille les zones de récolte isolées, garde des unités près des lignes de villageois et rentre-les au centre-ville quand un raid arrive.`,
    });
  } else if (lostFoes >= 8 && lostMine <= lostFoes / 2) {
    out.push({
      tone: "good",
      title: "Raids maîtrisés",
      detail: `Tu as perdu ${count(lostMine, "villageois", "villageois")}, contre ${Math.round(lostFoes)} en moyenne en face : tes villageois sont restés à l'abri pendant que les adversaires subissaient les raids.`,
    });
  }

  const holy = holyReport(summary, Number(me.team));
  const team = summary.players.filter((p) => Number(p.team) === Number(me.team)).length > 1;
  const we = team ? "ton équipe" : "toi";
  const after = holy.castleAt === null ? 0 : summary.duration - holy.castleAt;
  const mineAny = holy.mine.sites.length + holy.mine.relics.length > 0;
  const theirsAny = holy.theirs.sites.length + holy.theirs.relics.length > 0;
  if (theirsAny && !mineAny) {
    out.push({
      tone: "bad",
      title: "Lieux sacrés et reliques laissés",
      detail: `En face : ${describe(holy.theirs)}. Rien de ton côté. Jusqu'à environ ${nf.format(holy.theirs.gold)} d'or pour eux d'ici la fin, à 100 d'or par minute pour chaque lieu tenu ou relique déposée. Un moine ou un éclaireur sur les lieux sacrés dès le Château coupe cet or.`,
    });
  } else if (mineAny && theirsAny) {
    const first = (s: HolySide) => Math.min(s.sites[0] ?? Infinity, s.relics[0] ?? Infinity);
    const total = (s: HolySide) => s.sites.length + s.relics.length;
    const ahead = first(holy.mine) <= first(holy.theirs) && total(holy.mine) >= total(holy.theirs);
    const behind = holy.theirs.gold > 1.3 * holy.mine.gold;
    out.push({
      tone: ahead ? "good" : behind ? "risky" : "info",
      title: ahead ? "Premier sur les lieux sacrés" : behind ? "Plus d'or sacré en face" : "Lieux sacrés disputés",
      detail: `De ton côté : ${describe(holy.mine)}. En face : ${describe(holy.theirs)}. Les lieux perdus en cours de partie ne sont pas dans les données, d'où le décompte en prises.`,
    });
  } else if (mineAny) {
    out.push({
      tone: "good",
      title: "Or sacré pour vous seuls",
      detail: `${team ? "Ton équipe" : "Tu"} : ${describe(holy.mine)}, et rien en face. Jusqu'à environ ${nf.format(holy.mine.gold)} d'or gagné d'ici la fin.`,
    });
  } else if (after >= 8 * 60) {
    const sites = 3;
    out.push({
      tone: "risky",
      title: "Or oublié des deux côtés",
      detail: `Personne n'a pris de lieu sacré ni de relique, alors que la partie a duré ${Math.round(after / 60)} minutes après le premier passage au Château. Sur une carte à ${sites} lieux sacrés, c'est jusqu'à ${nf.format(round((after / 60) * HOLY_GOLD_PER_MIN * sites, 100))} d'or que ${we === "toi" ? "tu pouvais" : "ton équipe pouvait"} prendre sans combattre.`,
    });
  }
  return out;
}
