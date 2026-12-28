import { num, type Lang } from "@/i18n/format";
import type { RawMatch, RawParticipant } from "../riot/match";
import { isRole } from "./rating";

// What to say about one player's game: a few plain, positive-leaning remarks. The thresholds are the role targets of
// rating.ts. Nothing is invented: every line comes from a number of the game.

export type Insight = { tone: "good" | "tip"; text: string };

const TARGET_CS: Record<string, number> = { TOP: 7, JUNGLE: 5.5, MIDDLE: 7.5, BOTTOM: 8 };
const TARGET_VISION: Record<string, number> = { TOP: 0.8, JUNGLE: 1.1, MIDDLE: 0.9, BOTTOM: 0.9, UTILITY: 2.4 };

const t = (lang: Lang, fr: string, en: string) => (lang === "en" ? en : fr);

export function insightsFor(m: RawMatch, me: RawParticipant, lang: Lang): Insight[] {
  const n1 = (x: number) => num(x, lang, 1);
  const minutes = Math.max(m.info.gameDuration / 60, 1);
  if (minutes < 4) return [];
  const lanes = ![450, 1700].includes(m.info.queueId) && isRole(me.teamPosition);
  const role = lanes ? me.teamPosition! : "";
  const mates = m.info.participants.filter((p) => p.teamId === me.teamId);
  const teamKills = mates.reduce((s, p) => s + p.kills, 0);
  const teamDamage = mates.reduce((s, p) => s + p.totalDamageDealtToChampions, 0);
  const out: Insight[] = [];
  const good = (text: string) => out.push({ tone: "good", text });
  const tip = (text: string) => out.push({ tone: "tip", text });

  const csMin = (me.totalMinionsKilled + me.neutralMinionsKilled) / minutes;
  const csTarget = TARGET_CS[role];
  if (csTarget) {
    if (csMin >= csTarget * 1.1) good(t(lang, `Très bon farm : ${n1(csMin)} CS par minute.`, `Great farming: ${n1(csMin)} CS per minute.`));
    else if (csMin < csTarget * 0.75) tip(t(lang, `Le farm peut grimper : ${n1(csMin)} CS par minute, vise ${n1(csTarget)}.`, `Farm can go up: ${n1(csMin)} CS per minute, aim for ${n1(csTarget)}.`));
  }
  const vTarget = TARGET_VISION[role];
  const vMin = me.visionScore / minutes;
  if (vTarget) {
    if (vMin >= vTarget * 1.2) good(t(lang, `Belle vision : ${me.visionScore} de score de vision.`, `Nice vision: ${me.visionScore} vision score.`));
    else if (vMin < vTarget * 0.6) tip(t(lang, `Plus de balises aideraient ton équipe : ${me.visionScore} de score de vision, vise ${Math.round(vTarget * minutes)}.`, `More wards would help your team: ${me.visionScore} vision score, aim for ${Math.round(vTarget * minutes)}.`));
  }
  const deathsMin = me.deaths / minutes;
  if (me.deaths === 0 && me.kills + me.assists >= 5) good(t(lang, "Partie sans mourir : propre.", "A game without dying: clean."));
  else if (deathsMin > 0.35 && me.deaths >= 7) tip(t(lang, `${me.deaths} morts : choisis mieux tes combats, chaque mort donne de l'or et du temps à l'ennemi.`, `${me.deaths} deaths: pick your fights better, each death gives the enemy gold and time.`));
  const kp = teamKills ? (me.kills + me.assists) / teamKills : 0;
  if (teamKills >= 10 && kp >= 0.7) good(t(lang, `Présent dans ${Math.round(kp * 100)} % des éliminations de l'équipe.`, `Part of ${Math.round(kp * 100)}% of your team's kills.`));
  else if (teamKills >= 10 && kp < 0.4 && lanes) tip(t(lang, `Participation faible (${Math.round(kp * 100)} %) : rejoins plus vite les combats de ton équipe.`, `Low kill participation (${Math.round(kp * 100)}%): join your team's fights sooner.`));
  const share = teamDamage ? me.totalDamageDealtToChampions / teamDamage : 0;
  if (share >= 0.3 && role !== "UTILITY") good(t(lang, `${Math.round(share * 100)} % des dégâts de ton équipe : tu as porté les combats.`, `${Math.round(share * 100)}% of your team's damage: you carried the fights.`));
  if ((me.pentaKills ?? 0) > 0) good(t(lang, "Pentakill !", "Pentakill!"));
  else if ((me.quadraKills ?? 0) > 0) good(t(lang, "Quadrakill !", "Quadrakill!"));
  if (me.firstBloodKill) good(t(lang, "Premier sang pour toi.", "You took first blood."));
  if ((me.damageDealtToObjectives ?? 0) / minutes > 700 && role === "JUNGLE") good(t(lang, "Gros impact sur les objectifs (dragons, Nashor, tours).", "Big impact on objectives (dragons, Baron, towers)."));
  return out.slice(0, 6);
}
