import { tl, lz } from "@/i18n/analysis-lang";
import { computeFacts } from "./aoe4";
import { bankSamples, bankWeightAt } from "./bank";
import { holyReport, missedReadings, townCenterIdle, type HolyReport, type TownCenterIdle } from "./missed";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { isMilitary } from "./army";
import { itemKey } from "./game";
import type { DataUnit } from "@/games/aoe4/data/counters";
import { resolve } from "@/games/aoe4/data/names";
import type { Fight, Reading } from "./matchup";

/**
 * Resources one by one: gathered, spent, left in the bank, income over time, and
 * what each side lost in resources (unit costs from data.aoe4world).
 *
 * The aoe4world summary samples every player's bank and income per resource every 20 s.
 */

export const RESOURCES = ["food", "wood", "gold", "stone"] as const;
export type Resource = (typeof RESOURCES)[number];
export const RESOURCE_LABEL: Record<Resource, string> = lz(() => ({ food: tl("nourriture", "food"), wood: tl("bois", "wood"), gold: tl("or", "gold"), stone: tl("pierre", "stone") }));

/** Cost of one unit (data.aoe4world), or null when unknown. */
export type CostOf = (key: string, civ: string) => number | null;
const VILLAGER_COST = 50;

/** Unit costs from data.aoe4world units: the first age the unit exists in. */
export function unitCosts(units: DataUnit[]): CostOf {
  const byId = new Map(units.map((u) => [u.id, u]));
  return (key, civ) => {
    const e = resolve(key, { civ, type: "Unit" });
    const u = e && byId.get(e.id);
    const v = u?.variations.filter((x) => (x.costs?.total ?? 0) > 0).sort((a, b) => a.age - b.age)[0];
    return v?.costs?.total ?? null;
  };
}

type Series = { timestamps: number[] } & Partial<Record<string, number[]>>;
const series = (p: SummaryPlayer) => p.resources as unknown as Series;

/** Value of a 20 s series at time t (last sample at or before t). */
function at(p: SummaryPlayer, name: string, t: number): number {
  const s = series(p);
  const values = s[name];
  if (!values?.length) return 0;
  let i = -1;
  for (let k = 0; k < s.timestamps.length && s.timestamps[k] <= t; k++) i = k;
  return i < 0 ? 0 : (values[i] ?? 0);
}

const bankAt = (p: SummaryPlayer, t: number) => RESOURCES.reduce((n, r) => n + at(p, r, t), 0);
const incomeAt = (p: SummaryPlayer, t: number) => RESOURCES.reduce((n, r) => n + at(p, `${r}PerMin`, t), 0);
/** Income per minute at 10:00 (or the end of a shorter game), as the economy report and the rank marks read it. */
export const income10Of = (p: SummaryPlayer, duration: number) => Math.round(incomeAt(p, Math.min(600, duration)));

export type PlayerEconomy = {
  profileId: number;
  name: string;
  team: number;
  gathered: Record<Resource, number>;
  spent: Record<Resource, number>;
  /** Average bank per resource after 5:00. */
  bank: Record<Resource, number>;
  /** The same, each sample weighted by the phase of the game (bank.ts): what the readings judge. */
  bankWeighted: Record<Resource, number>;
  income10: number;
  /** Resources lost in units (army and villagers), from unit costs. */
  lostValue: number;
};

export type IncomePoint = { at: number; mine: number; theirs: number };
export type EconomyReport = {
  players: PlayerEconomy[];
  /** Average income per player of each side, every 20 s. */
  income: IncomePoint[];
  readings: Reading[];
  /** Sacred sites and relics, per side. */
  holy: HolyReport;
  /** Estimated town-center idle time for the viewer. */
  idle: TownCenterIdle | null;
};

function lostValue(p: SummaryPlayer, costOf?: CostOf): number {
  let total = 0;
  for (const b of p.buildOrder) {
    if (b.type !== "Unit" || b.destroyed.length === 0) continue;
    const key = itemKey(b.icon);
    const cost = costOf?.(key, p.civilization) ?? (/^(mounted_|gilded_)?villager$/.test(key) ? VILLAGER_COST : null);
    if (cost) total += cost * b.destroyed.length;
  }
  return total;
}

/** Resources put into army units trained up to `until`. */
function armyValue(p: SummaryPlayer, until: number, costOf: CostOf): number {
  let total = 0;
  for (const b of p.buildOrder) {
    if (b.type !== "Unit") continue;
    const key = itemKey(b.icon);
    if (!isMilitary(key)) continue;
    const n = b.finished.filter((t) => t > 0 && t <= until).length;
    if (n) total += (costOf(key, p.civilization) ?? 0) * n;
  }
  return total;
}

const nf = { format: (n: number) => new Intl.NumberFormat(tl("fr-FR", "en-US")).format(n) };
// French articles: "de la nourriture", "du bois", "de l'or"; "le bois", "l'or"; "ton or", "ta nourriture".
const OF: Record<Resource, string> = lz(() => ({ food: tl("de nourriture", "food"), wood: tl("de bois", "wood"), gold: tl("d'or", "gold"), stone: tl("de pierre", "stone") }));
const FROM: Record<Resource, string> = lz(() => ({ food: tl("de la nourriture", "from food"), wood: tl("du bois", "from wood"), gold: tl("de l'or", "from gold"), stone: tl("de la pierre", "from stone") }));
const THE: Record<Resource, string> = lz(() => ({ food: tl("la nourriture", "food"), wood: tl("le bois", "wood"), gold: tl("l'or", "gold"), stone: tl("la pierre", "stone") }));
const YOUR: Record<Resource, string> = lz(() => ({ food: tl("ta nourriture", "your food"), wood: tl("ton bois", "your wood"), gold: tl("ton or", "your gold"), stone: tl("ta pierre", "your stone") }));
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

export function economyReport(summary: GameSummary, profileId: number, fights: Fight[] = [], costOf?: CostOf): EconomyReport | null {
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return null;
  const myTeam = Number(me.team);
  const late = (series(me).timestamps ?? []).filter((t) => t >= 300);

  const players: PlayerEconomy[] = summary.players.map((p) => {
    const per = <T>(f: (r: Resource) => T) => Object.fromEntries(RESOURCES.map((r) => [r, f(r)])) as Record<Resource, T>;
    const times = (series(p).timestamps ?? []).filter((t) => t >= 300);
    const f = computeFacts(p);
    const weights = new Map(bankSamples(p, f).map((x) => [x.at, x.weight]));
    const w = (t: number) => weights.get(t) ?? 1;
    return {
      profileId: Number(p.profileId),
      name: p.name,
      team: Number(p.team),
      gathered: per((r) => p.totalResourcesGathered?.[r] ?? 0),
      spent: per((r) => p.totalResourcesSpent?.[r] ?? 0),
      bank: per((r) => (times.length ? Math.round(times.reduce((n, t) => n + at(p, r, t), 0) / times.length) : 0)),
      bankWeighted: per((r) => (times.length ? Math.round(times.reduce((n, t) => n + at(p, r, t) * w(t), 0) / times.length) : 0)),
      income10: income10Of(p, summary.duration),
      lostValue: lostValue(p, costOf),
    };
  });

  const mine = summary.players.filter((p) => Number(p.team) === myTeam);
  const theirs = summary.players.filter((p) => Number(p.team) !== myTeam);
  const avg = (ps: SummaryPlayer[], f: (p: SummaryPlayer) => number) => (ps.length ? ps.reduce((n, p) => n + f(p), 0) / ps.length : 0);
  const income: IncomePoint[] = (series(me).timestamps ?? []).map((t) => ({
    at: t,
    // The player being read, not the team average (Martin, 07/12): in a team game, that player's own economy.
    mine: Math.round(incomeAt(me, t)),
    theirs: Math.round(avg(theirs, (p) => incomeAt(p, t))),
  }));

  const readings: Reading[] = [];
  const my = players.find((x) => x.profileId === profileId)!;
  const foes = players.filter((x) => x.team !== myTeam);

  // 1. Income at 10:00 against the opponents.
  if (summary.duration >= 600 && foes.length) {
    const foeIncome = Math.round(foes.reduce((n, x) => n + x.income10, 0) / foes.length);
    const gap = my.income10 - foeIncome;
    readings.push({
      tone: gap >= 0.1 * foeIncome ? "good" : gap <= -0.1 * foeIncome ? "bad" : "info",
      title: tl(`Revenu à 10:00 : ${nf.format(my.income10)} par minute`, `Income at 10:00: ${nf.format(my.income10)} per minute`),
      detail: tl(`Contre ${nf.format(foeIncome)} par minute en moyenne en face${
        gap <= -0.1 * foeIncome ? tl(" : il manque des villageois au travail, ou ils marchent trop loin de leurs dépôts.", " : villagers are missing from work, or they walk too far from their drop-off points.") : "."
      }`, `Against ${nf.format(foeIncome)} per minute on average on the other side${gap <= -0.1 * foeIncome ? tl(" : il manque des villageois au travail, ou ils marchent trop loin de leurs dépôts.", " : villagers are missing from work, or they walk too far from their drop-off points.") : "."}`),
    });
  }

  // 2. One resource piling up while another is empty.
  // Judged on the weighted bank: floating in Imperial or at the population cap hardly counts.
  const piled = RESOURCES.filter((r) => my.bankWeighted[r] >= 500).sort((a, b) => my.bankWeighted[b] - my.bankWeighted[a]);
  if (piled.length && late.length) {
    const top = piled[0];
    const empty = RESOURCES.filter((r) => r !== top && r !== "stone" && my.bank[r] < 150);
    readings.push({
      tone: "bad",
      title: tl(`Trop ${OF[top]} en réserve`, `Too much ${OF[top]} banked`),
      detail: tl(`En moyenne ${nf.format(my.bank[top])} ${OF[top]} non dépensés après 5:00${
        empty.length
          ? tl(`, pendant que ${empty.map((r) => YOUR[r]).join(tl(" et ", " and "))} ${empty.length > 1 ? tl("restaient", "were") : tl("restait", "was")} presque à zéro : déplace des villageois ${FROM[top]} vers ${empty.map((r) => THE[r]).join(tl(" et ", " and "))}, ou ajoute un bâtiment de production qui ${top === "food" || top === "stone" ? "la" : "le"} consomme.`, `, while ${empty.map((r) => YOUR[r]).join(tl(" et ", " and "))} ${empty.length > 1 ? tl("restaient", "were") : tl("restait", "was")} almost at zero: move villagers ${FROM[top]} to ${empty.map((r) => THE[r]).join(tl(" et ", " and "))}, or add a production building that uses it.`)
          : tl(" : ajoute un bâtiment de production pour les dépenser.", " : add a production building to spend it.")
      }`, `On average ${nf.format(my.bank[top])} ${OF[top]} unspent after 5:00${empty.length
          ? tl(`, pendant que ${empty.map((r) => YOUR[r]).join(tl(" et ", " and "))} ${empty.length > 1 ? tl("restaient", "were") : tl("restait", "was")} presque à zéro : déplace des villageois ${FROM[top]} vers ${empty.map((r) => THE[r]).join(tl(" et ", " and "))}, ou ajoute un bâtiment de production qui ${top === "food" || top === "stone" ? "la" : "le"} consomme.`, `, while ${empty.map((r) => YOUR[r]).join(tl(" et ", " and "))} ${empty.length > 1 ? tl("restaient", "were") : tl("restait", "was")} almost at zero: move villagers ${FROM[top]} to ${empty.map((r) => THE[r]).join(tl(" et ", " and "))}, or add a production building that uses it.`)
          : tl(" : ajoute un bâtiment de production pour les dépenser.", " : add a production building to spend it.")}`),
    });
  }

  // 3. Resources left in the bank when a fight started.
  const worst = fights
    .filter((f) => f.kind !== "raiding")
    .map((f) => ({
      f,
      bank: Math.round(avg(mine, (p) => bankAt(p, f.from)) * mine.length),
      // A bank in Imperial or at the population cap weighs little (bank.ts).
      weighted: Math.round(avg(mine, (p) => bankAt(p, f.from) * bankWeightAt(p, f.from, computeFacts(p))) * mine.length),
    }))
    .sort((a, b) => b.weighted - a.weighted)[0];
  if (worst && worst.weighted >= 800)
    readings.push({
      tone: "risky",
      title: tl(`${nf.format(worst.bank)} ressources dormaient à ${clock(worst.f.from)}`, `${nf.format(worst.bank)} resources sitting idle at ${clock(worst.f.from)}`),
      detail: tl(`Au début du ${worst.f.kind === "raided" ? tl("raid subi", "raid") : tl("combat", "fight")} de ${clock(worst.f.from)}, ${mine.length > 1 ? tl("ton équipe avait", "your team had") : tl("tu avais", "you had")} ${nf.format(worst.bank)} ressources non dépensées : de quoi produire environ ${Math.round(worst.bank / 120)} unités de plus avant l'arrivée de son armée.`, `At the start of the ${worst.f.kind === "raided" ? tl("raid subi", "raid") : tl("combat", "fight")} at ${clock(worst.f.from)}, ${mine.length > 1 ? tl("ton équipe avait", "your team had") : tl("tu avais", "you had")} ${nf.format(worst.bank)} unspent resources: enough to make about ${Math.round(worst.bank / 120)} more units before their army arrived.`),
    });

  // 4. Resources lost in units, each side.
  const lostMine = players.filter((x) => x.team === myTeam).reduce((n, x) => n + x.lostValue, 0);
  const lostTheirs = foes.reduce((n, x) => n + x.lostValue, 0);
  if (costOf && lostMine + lostTheirs > 0)
    readings.push({
      tone: lostMine > 1.25 * lostTheirs ? "bad" : lostTheirs > 1.25 * lostMine ? "good" : "info",
      title: tl("Pertes en ressources", "Resource losses"),
      detail: tl(`${nf.format(lostMine)} ressources perdues en unités et villageois de ton côté, contre ${nf.format(lostTheirs)} en face. Compter en ressources plutôt qu'en nombre d'unités montre qui a gagné les échanges.`, `${nf.format(lostMine)} resources lost in units and villagers on your side, against ${nf.format(lostTheirs)} on the other. Counting in resources rather than unit numbers shows who won the trades.`),
    });

  // 5. Where the resources went: army bought before 12:00, each side.
  if (costOf && summary.duration >= 9 * 60) {
    const until = Math.min(12 * 60, summary.duration);
    const army = (ps: SummaryPlayer[]) => ps.reduce((n, p) => n + armyValue(p, until, costOf), 0);
    const a = army(mine);
    const b = army(theirs);
    const incMine = avg(mine, (p) => incomeAt(p, until));
    const incTheirs = avg(theirs, (p) => incomeAt(p, until));
    if (b > 1.3 * a && incMine >= 0.95 * incTheirs)
      readings.push({
        tone: "bad",
        title: tl("Plus d'économie, moins d'armée", "More economy, less army"),
        detail: tl(`Avant ${clock(until)}, ${mine.length > 1 ? tl("ton équipe a", "your team") : tl("tu as", "you")} mis ${nf.format(a)} ressources dans l'armée contre ${nf.format(b)} en face, avec un revenu aussi bon (${nf.format(Math.round(incMine))} par minute et par joueur contre ${nf.format(Math.round(incTheirs))}). Le reste est parti dans les âges, les technologies et les bâtiments : face à une équipe qui attaque, il faut garder une part de production militaire.`, `Before ${clock(until)}, ${mine.length > 1 ? tl("ton équipe a", "your team") : tl("tu as", "you")} put ${nf.format(a)} resources into army against ${nf.format(b)} on the other side, with just as good an income (${nf.format(Math.round(incMine))} per minute per player against ${nf.format(Math.round(incTheirs))}). The rest went into ages, technologies and buildings: against a team that attacks, keep a share of military production.`),
      });
    else if (a > 1.3 * b)
      readings.push({
        tone: "info",
        title: tl("Plus d'armée que l'adversaire", "More army than the opponent"),
        detail: tl(`Avant ${clock(until)} : ${nf.format(a)} ressources dans l'armée de ton côté contre ${nf.format(b)} en face. Cette avance doit se transformer en dégâts (villageois, bâtiments), sinon elle coûte de l'économie pour rien.`, `Before ${clock(until)}: ${nf.format(a)} resources in army on your side against ${nf.format(b)} on the other. This lead has to turn into damage (villagers, buildings), otherwise it costs economy for nothing.`),
      });
  }

  readings.push(...missedReadings(summary, profileId));
  const holy = holyReport(summary, myTeam);
  return { players, income, readings, holy, idle: townCenterIdle(me, summary.duration) };
}
