import type { RawMatch, RawParticipant } from "../riot/match";

// Titles of a game, like the AoE IV ones ("le boucher", "le savant"): a few positive words that say how a player played.
export type Title = { id: string; label: string; hint: string };
type Lang = "fr" | "en";

const T: Record<string, { fr: [string, string]; en: [string, string] }> = {
  butcher: { fr: ["Le boucher", "Le plus de victimes de la partie, 10 ou plus."], en: ["The butcher", "Most kills of the game, 10 or more."] },
  ghost: { fr: ["L'insaisissable", "Aucune mort (ou une seule) sur toute la partie."], en: ["The untouchable", "No deaths (or just one) all game."] },
  farmer: { fr: ["Le fermier", "Plus de 8,5 sbires par minute."], en: ["The farmer", "More than 8.5 CS per minute."] },
  scholar: { fr: ["Le savant", "La meilleure vision de la partie."], en: ["The scholar", "The best vision of the game."] },
  wall: { fr: ["Le mur", "Le plus de dégâts encaissés, et toujours debout."], en: ["The wall", "Took the most damage and stayed alive."] },
  carry: { fr: ["Le carry", "Plus du tiers des dégâts de son équipe."], en: ["The carry", "Over a third of the team's damage."] },
  breaker: { fr: ["Le démolisseur", "5 tours ou plus détruites."], en: ["The demolisher", "5 or more turrets destroyed."] },
  baron: { fr: ["Tueur de Baron", "A pris part au Baron."], en: ["Baron slayer", "Took part in the Baron."] },
  penta: { fr: ["Penta !", "Cinq victimes d'un coup."], en: ["Penta!", "Five kills in a row."] },
  quadra: { fr: ["Quadra", "Quatre victimes d'un coup."], en: ["Quadra", "Four kills in a row."] },
  blood: { fr: ["Premier sang", "A ouvert le score."], en: ["First blood", "Opened the scoring."] },
  angel: { fr: ["L'ange gardien", "Le plus de soins et boucliers à ses alliés."], en: ["The guardian angel", "Most healing and shields to allies."] },
  lightning: { fr: ["L'éclair", "Victoire en moins de 20 minutes."], en: ["The lightning", "Won in under 20 minutes."] },
  marathon: { fr: ["Marathonien", "Plus de 40 minutes de jeu."], en: ["Marathoner", "Over 40 minutes of play."] },
  objectives: { fr: ["Le chasseur d'objectifs", "Le plus de dégâts aux objectifs, dragons, Baron et tours."], en: ["The objective hunter", "Most damage to objectives: dragons, Baron and turrets."] },
  conductor: { fr: ["Le chef d'orchestre", "15 assistances ou plus : il lance chaque combat."], en: ["The conductor", "15 or more assists: he starts every fight."] },
  bold: { fr: ["Le téméraire", "Toujours au cœur de l'action."], en: ["The bold", "Always in the middle of the action."] },
};

/** Up to 5 titles for the player `p`, the most striking first. */
export function titlesFor(m: RawMatch, p: RawParticipant, lang: Lang): Title[] {
  const all = m.info.participants;
  if (m.info.gameDuration < 240) return [];
  const minutes = m.info.gameDuration / 60;
  const mates = all.filter((x) => x.teamId === p.teamId);
  const top = (f: (x: RawParticipant) => number, group = all) => group.reduce((b, x) => (f(x) > f(b) ? x : b), group[0]);
  const teamDamage = mates.reduce((s, x) => s + x.totalDamageDealtToChampions, 0);
  const ids: string[] = [];
  if ((p.pentaKills ?? 0) > 0) ids.push("penta");
  else if ((p.quadraKills ?? 0) > 0) ids.push("quadra");
  if (p.kills >= 10 && top((x) => x.kills).puuid === p.puuid) ids.push("butcher");
  if (p.deaths <= 1 && p.kills + p.assists >= 4) ids.push("ghost");
  if (teamDamage && p.totalDamageDealtToChampions / teamDamage >= 0.35 && all.length > 4) ids.push("carry");
  if ((p.baronKills ?? 0) > 0) ids.push("baron");
  if ((p.turretTakedowns ?? 0) >= 5) ids.push("breaker");
  if (p.visionScore / minutes >= 1.2 && top((x) => x.visionScore).puuid === p.puuid && all.length > 4) ids.push("scholar");
  if (p.teamPosition !== "UTILITY" && (p.totalMinionsKilled + p.neutralMinionsKilled) / minutes >= 8.5) ids.push("farmer");
  if ((p.totalDamageTaken ?? 0) > 0 && top((x) => x.totalDamageTaken ?? 0).puuid === p.puuid && p.deaths <= 5 && all.length > 4) ids.push("wall");
  if ((p.totalHealsOnTeammates ?? 0) >= 6000 && top((x) => x.totalHealsOnTeammates ?? 0).puuid === p.puuid) ids.push("angel");
  if ((p.damageDealtToObjectives ?? 0) >= 8000 && top((x) => x.damageDealtToObjectives ?? 0).puuid === p.puuid && all.length > 4) ids.push("objectives");
  if (p.assists >= 15 && top((x) => x.assists, mates).puuid === p.puuid) ids.push("conductor");
  if (p.firstBloodKill) ids.push("blood");
  if (p.win && minutes < 20) ids.push("lightning");
  if (minutes > 40) ids.push("marathon");
  if (p.kills + p.assists >= 25 && p.deaths >= 8) ids.push("bold");
  return ids.slice(0, 5).map((id) => ({ id, label: T[id][lang][0], hint: T[id][lang][1] }));
}
