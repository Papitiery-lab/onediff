import { tl } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { aliveAt, militaryLives } from "./army";
import { itemKey } from "./game";
import type { Reading } from "./matchup";
import { baseUnitKey, isVillagerKey } from "./unit-kinds";

/**
 * The right reflexes against two classic threats (Martin, 09/12):
 * - heavy cavalry in Feudal Age: spearmen or a tower in the next 2 minutes;
 * - a tower rush: find gold elsewhere (a new mining camp, or gold income back up) and put wood into
 *   archers, rams or springalds. Answering a tower with a tower is a mistake.
 * The summary has no positions: a tower rush is read from the times of the enemy towers, their small
 * army and the viewer's villager losses that follow.
 */

const HEAVY_CAV = /^(lancer|knight|royal_knight|keshik|mounted_samurai|cataphracts?|palatine_cataphracts|iron_pagoda|riddari|hippodrome_riddari|ghulam|sofa|camel_lancer|gilded_knight|teutonic_knight|hospitaller_knight.*|black_knight_rider|jeanne_melee_knight)$/;
const ANTI_CAV = /^(spearman|pikeman|heavy_spearman.*|yari.*|gilded_spearman|limitanei|landsknecht)$/;
const TOWER = /^(outpost|stone_outpost|fortified_outpost|wooden_tower|stone_tower|tower_house|keep)$/;
const MINING = /^(gold_mining_camp|building_miningcamp|mining_camp)$/;
/** What breaks a tower: archers do the early damage, rams, springalds and mangonels finish it. */
const TOWER_BREAKERS = /^(archer|longbowman|crossbowman|ram|springald|mangonel|highland_archer|zhuge_nu|yumi_ashigaru|gilded_archer|man_at_arms|gilded_man_at_arms)$/;

/** Enemy heavy cavalry that calls for an answer: at least this many trained in Feudal Age. */
export const CAV_THREAT = 4;
/** Seconds the viewer has to answer, from the moment the threat shows. */
export const ANSWER_WINDOW = 120;
/** A tower rush: at least this many enemy towers before 7:00. */
export const RUSH_TOWERS = 2;
const RUSH_BEFORE = 7 * 60;

type Timed = { key: string; t: number };

function trained(p: SummaryPlayer): Timed[] {
  return p.buildOrder.filter((b) => b.type === "Unit").flatMap((b) => b.finished.filter((t) => t > 0).map((t) => ({ key: itemKey(b.icon), t })));
}
function built(p: SummaryPlayer): Timed[] {
  return p.buildOrder
    .filter((b) => b.type === "Building")
    .flatMap((b) => (b.constructed.length ? b.constructed : b.finished).filter((t) => t > 0).map((t) => ({ key: itemKey(b.icon), t })));
}
const villagerDeaths = (p: SummaryPlayer) =>
  p.buildOrder.filter((b) => b.type === "Unit" && isVillagerKey(itemKey(b.icon))).flatMap((b) => b.destroyed).filter((t) => t > 0);
const feudalAt = (p: SummaryPlayer) => p.actions?.feudalAge?.[0] ?? null;
const castleAt = (p: SummaryPlayer) => p.actions?.castleAge?.[0] ?? null;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

/** Gold per minute at time t, from the 20-second samples. */
function goldRate(p: SummaryPlayer, t: number): number {
  const r = p.resources;
  if (!r?.timestamps?.length || !r.goldPerMin) return 0;
  let i = 0;
  while (i + 1 < r.timestamps.length && r.timestamps[i + 1] <= t) i++;
  return r.goldPerMin[i] ?? 0;
}

export type ReflexReading = Reading & { key: "cav-answer" | "tower-rush"; good: boolean; villagersLost: number };

/** audit: also return the threats with no answer and no loss, and the rushes without losses (scripts/aoe4-audit). */
export function reflexReadings(summary: GameSummary, profileId: number, audit = false): ReflexReading[] {
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return [];
  const foes = summary.players.filter((p) => Number(p.team) !== Number(me.team));
  const mine = trained(me);
  const myBuilt = built(me);
  const myDeaths = villagerDeaths(me);
  const lostIn = (a: number, b: number) => myDeaths.filter((t) => t >= a && t <= b).length;
  const out: ReflexReading[] = [];

  // 1. Heavy cavalry in Feudal Age.
  const cav = foes
    .flatMap((f) => trained(f).filter((u) => HEAVY_CAV.test(baseUnitKey(u.key)) && u.t < (castleAt(f) ?? Infinity)))
    .sort((a, b) => a.t - b.t);
  if (cav.length >= CAV_THREAT && cav[CAV_THREAT - 1].t <= 15 * 60) {
    const t0 = cav[CAV_THREAT - 1].t;
    const spears = mine.filter((u) => ANTI_CAV.test(u.key) && u.t >= t0 - 60 && u.t <= t0 + ANSWER_WINDOW).length;
    const towers = myBuilt.filter((b) => TOWER.test(b.key) && b.t >= t0 - 60 && b.t <= t0 + ANSWER_WINDOW).length;
    const lost = lostIn(t0, t0 + 240);
    const good = spears >= 3 || towers >= 1;
    // In team games the cavalry may go for an ally: no answer is only a fault when it hurt the viewer.
    if (good || lost >= 3 || audit)
      out.push({
        key: "cav-answer",
        good,
        villagersLost: lost,
        tone: good ? "good" : "bad",
        title: good ? tl("Bonne réponse à la cavalerie lourde", "Good answer to heavy cavalry") : tl("Cavalerie lourde sans réponse", "Heavy cavalry left unanswered"),
        detail: good
          ? tl(
              `${cav.length} cavaliers lourds en face en Féodal (le ${CAV_THREAT}e à ${clock(t0)}) : ${[spears && `${spears} lanciers ou piquiers`, towers && `${towers} tour${towers > 1 ? "s" : ""}`].filter(Boolean).join(" et ")} dans les 2 minutes.`,
              `${cav.length} heavy cavalry on the other side in Feudal Age (the ${CAV_THREAT}th at ${clock(t0)}): ${[spears && `${spears} spearmen`, towers && `${towers} tower${towers > 1 ? "s" : ""}`].filter(Boolean).join(" and ")} within 2 minutes.`,
            )
          : tl(
              `${cav.length} cavaliers lourds en face en Féodal (le ${CAV_THREAT}e à ${clock(t0)}), pas de lanciers ni de tour dans les 2 minutes, et ${lost} villageois perdus ensuite. Le réflexe : lanciers dès les premiers cavaliers, une tour sur l'or.`,
              `${cav.length} heavy cavalry on the other side in Feudal Age (the ${CAV_THREAT}th at ${clock(t0)}), no spearmen or tower within 2 minutes, and ${lost} villagers lost after. The reflex: spearmen at the first riders, a tower on gold.`,
            ),
      });
  }

  // 2. Tower rush: enemy towers early, with a small army, and the viewer's villagers dying after them.
  // 1v1 only (09/12 audit): in team games early enemy towers are mostly defensive, and with no positions
  // in the summary we cannot tell which ones stand on the viewer's resources.
  const enemyTowers = foes
    .flatMap((f) => built(f).filter((b) => TOWER.test(b.key) && b.t <= RUSH_BEFORE && b.t >= (feudalAt(f) ?? 0) - 60).map((b) => ({ ...b, f })))
    .sort((a, b) => a.t - b.t);
  if (summary.players.length === 2 && enemyTowers.length >= RUSH_TOWERS) {
    const t0 = enemyTowers[0].t;
    const foeArmy = foes.reduce((n, f) => n + aliveAt(militaryLives(f), t0 + 60), 0);
    const lost = lostIn(t0, t0 + 240);
    if (foeArmy <= 8 && (lost >= 3 || audit)) {
      const myTowers = myBuilt.filter((b) => TOWER.test(b.key) && b.t >= t0 && b.t <= t0 + 180).length;
      const camp = myBuilt.some((b) => MINING.test(b.key) && b.t >= t0 && b.t <= t0 + 180);
      const before = goldRate(me, t0);
      const goldBack = before > 0 && [t0 + 120, t0 + 180, t0 + 240].some((t) => goldRate(me, t) >= before);
      const breakers = mine.filter((u) => TOWER_BREAKERS.test(u.key) && u.t >= t0 && u.t <= t0 + 180).length;
      const good = !myTowers && (camp || goldBack) && breakers >= 3;
      const parts = [
        myTowers ? tl(`${myTowers} tour${myTowers > 1 ? "s" : ""} en réponse : une tour ne chasse pas une tour`, `${myTowers} tower${myTowers > 1 ? "s" : ""} in answer: a tower does not chase a tower`) : null,
        camp ? tl("un nouveau camp de mineurs", "a new mining camp") : goldBack ? tl("l'or est remonté", "gold income came back") : tl("l'or n'est pas reparti ailleurs", "gold was not moved elsewhere"),
        breakers >= 3 ? tl(`${breakers} archers ou engins de siège`, `${breakers} archers or siege`) : tl("pas assez d'archers ni de béliers", "not enough archers or rams"),
      ].filter(Boolean);
      out.push({
        key: "tower-rush",
        good,
        villagersLost: lost,
        tone: good ? "good" : "bad",
        title: good ? tl("Tower rush bien géré", "Tower rush well handled") : tl("Tower rush mal géré", "Tower rush poorly handled"),
        detail: tl(
          `${enemyTowers[0].f.name} a posé ${enemyTowers.length} tours avant ${clock(RUSH_BEFORE)} (la première à ${clock(t0)}) et tu as perdu ${lost} villageois ensuite. Dans les 3 minutes : ${parts.join(", ")}.${good ? "" : " Le réflexe : déplacer l'or vers un autre filon et mettre le bois dans des archers puis des béliers."}`,
          `${enemyTowers[0].f.name} put up ${enemyTowers.length} towers before ${clock(RUSH_BEFORE)} (the first at ${clock(t0)}) and you lost ${lost} villagers after. Within 3 minutes: ${parts.join(", ")}.${good ? "" : " The reflex: move gold to another deposit and put wood into archers, then rams."}`,
        ),
      });
    }
  }
  return out;
}

/**
 * Defense and reflex readings together, without contradiction: against a tower rush, the towers the
 * viewer put up are the mistake, so "defenses paid off" is not shown next to it (Martin, 09/12).
 */
export function guardedDefenseReadings(defense: Reading[], reflexes: ReflexReading[]): Reading[] {
  const rush = reflexes.some((r) => r.key === "tower-rush");
  return [...reflexes, ...defense.filter((r) => !(rush && r.key === "defenses-paid"))];
}
