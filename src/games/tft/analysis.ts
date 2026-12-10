import type { TftParticipant } from "./riot/client";

export type Tip = { tone: "good" | "tip"; text: string };
type Lang = "fr" | "en";

/** Short, positive reading of one TFT game from the numbers Riot gives (placement, gold, level, damage, round). */
export function tftTips(me: TftParticipant, all: TftParticipant[], lang: Lang): Tip[] {
  const fr = lang === "fr";
  const out: Tip[] = [];
  const top4 = me.placement <= 4;
  const topDamage = [...all].sort((a, b) => b.total_damage_to_players - a.total_damage_to_players)[0];
  if (me.placement === 1) out.push({ tone: "good", text: fr ? "Victoire ! Note la composition et les augments : c'est ta recette du jour." : "Victory! Note the comp and augments: that is today's recipe." });
  else if (top4) out.push({ tone: "good", text: fr ? "Top 4 : tu gagnes des points. Vise le top 1 en gardant ce rythme." : "Top 4: you gain points. Aim for first by keeping that pace." });
  if (topDamage && topDamage.puuid === me.puuid) out.push({ tone: "good", text: fr ? "Tu as infligé le plus de dégâts de la partie." : "You dealt the most damage of the game." });
  if (me.gold_left >= 30 && !top4) out.push({ tone: "tip", text: fr ? `Tu finis avec ${me.gold_left} or non dépensé : dépense-le pour monter de niveau ou chercher des unités.` : `You ended with ${me.gold_left} unspent gold: spend it to level up or roll for units.` });
  if (me.level <= 7 && !top4) out.push({ tone: "tip", text: fr ? `Niveau ${me.level} seulement : monter plus vite donne plus d'unités et de puissance.` : `Only level ${me.level}: levelling faster gives more units and power.` });
  if (me.placement >= 7) out.push({ tone: "tip", text: fr ? "Élimination précoce : privilégie la stabilité (économie, vie) avant de chercher la composition parfaite." : "Early exit: favour stability (economy, health) before chasing the perfect comp." });
  if (!out.length) out.push({ tone: "tip", text: fr ? "Partie serrée : compare ta composition à celle du vainqueur pour voir ce qui a fait la différence." : "Close game: compare your comp with the winner's to see what made the difference." });
  return out.slice(0, 3);
}

export type Summary = { games: number; avg: number; top4: number; wins: number };
export function summarizePlacements(places: number[]): Summary {
  const n = places.length;
  if (!n) return { games: 0, avg: 0, top4: 0, wins: 0 };
  return { games: n, avg: places.reduce((s, p) => s + p, 0) / n, top4: places.filter((p) => p <= 4).length / n, wins: places.filter((p) => p === 1).length / n };
}
