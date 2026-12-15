import { tl, lz } from "@/i18n/analysis-lang";
import type { Phase } from "./compositions";
import type { Reading } from "./matchup";

/**
 * Unit choices, put forward in the summary: for each age, are the units the player
 * trained winning their trades against the army in front (score above ×1), and which
 * units of the civilization would have done better. Scores come from compositions.ts.
 */

export const GOOD_CHOICE = 1.3;
export const BAD_CHOICE = 0.8;
/** A unit trained at least this often counts as a real choice. */
const REAL = 5;

const x = (n: number) => `×${n.toLocaleString(tl("fr-FR", "en-US"), { maximumFractionDigits: 1 })}`;
const AGE: Record<number, string> = lz(() => ({ 2: tl("en Féodal", "in Feudal Age"), 3: tl("en Château", "in Castle Age"), 4: tl("en Impérial", "in Imperial Age") }));

/** Anti-cavalry lines, and the cavalry they answer: a few of them against mounted units is a sound defence. */
const DEFENSIVE = /lancier|piquier|hallebardier|spearman|pikeman|halberdier|man-at-arms|homme d'armes/i;
const MOUNTED = /chevalier|cavalier|cavalerie|cavalry|knight|horse|camel|chameau|éléphant|elephant|keshik|kheshig|mangudai|lancer|pagode|pagoda|riddari|cataphract|torguud|kipchak|daimyo|samouraï monté|mounted samurai/i;
/** Up to this many, defensive units are a reasonable precaution rather than a bad pick. */
const DEFENCE_MAX = 25;

/** Against cavalry, a few spear-type units are a sound defence rather than a bad pick. */
export function isDefensiveChoice(enemy: { label: string }[], worst: { label: string; count: number }[]): boolean {
  return enemy.slice(0, 3).some((e) => MOUNTED.test(e.label)) && worst.every((u) => DEFENSIVE.test(u.label) && u.count <= DEFENCE_MAX);
}

/** The units a player trained often enough to be a real choice, most produced first. */
export const realChoices = <T extends { count: number; score: number | null }>(produced: T[]): T[] =>
  produced.filter((u) => u.count >= REAL && u.score !== null).sort((a, b) => b.count - a.count);

export function unitChoiceReadings(phases: Phase[], viewerName: string): Reading[] {
  const good: string[] = [];
  const out: Reading[] = [];
  for (const ph of phases) {
    const side = ph.sides.find((s) => s.players.some((p) => p.name === viewerName));
    const me = side?.players.find((p) => p.name === viewerName);
    if (!side || !me || me.score === null) continue;
    const real = me.produced.filter((u) => u.count >= REAL && u.score !== null);
    if (!real.length) continue;
    const enemy = side.enemy
      .slice(0, 2)
      .map((e) => `${e.label} (${e.count})`)
      .join(tl(" et ", " and "));
    if (me.score >= GOOD_CHOICE) {
      const top = [...real].sort((a, b) => b.count - a.count).slice(0, 2);
      good.push(tl(`${AGE[ph.age]}, ${top.map((u) => `${u.label} ${x(u.score!)}`).join(tl(" et ", " and "))} contre ${enemy}`, `${AGE[ph.age]}, ${top.map((u) => `${u.label} ${x(u.score!)}`).join(tl(" et ", " and "))} against ${enemy}`));
      // A big unit line that still loses its trades, inside a good overall choice.
      const weak = real.filter((u) => u.score! < 0.6 && u.count >= 10).sort((a, b) => b.count - a.count)[0];
      if (weak)
        out.push({
          tone: "info",
          title: tl(`${weak.label} à revoir ${AGE[ph.age]}`, `${weak.label} to rethink ${AGE[ph.age]}`),
          detail: tl(`${weak.count} ${weak.label} produits, qui perdent leurs échanges (${x(weak.score!)}) contre ${enemy}. Le reste de l'armée compensait ; ${me.best[0] ? tl(`${me.best[0].label} (${x(me.best[0].score)}) aurait mieux tenu ce rôle.`, `${me.best[0].label} (${x(me.best[0].score)}) would have filled this role better.`) : tl("à remplacer par une unité qui contre leur armée.", "swap them for a unit that counters their army.")}`, `${weak.count} ${weak.label} produced, losing their trades (${x(weak.score!)}) against ${enemy}. The rest of the army made up for it; ${me.best[0] ? tl(`${me.best[0].label} (${x(me.best[0].score)}) aurait mieux tenu ce rôle.`, `${me.best[0].label} (${x(me.best[0].score)}) would have filled this role better.`) : tl("à remplacer par une unité qui contre leur armée.", "swap them for a unit that counters their army.")}`),
        });
    } else if (me.score <= BAD_CHOICE) {
      const worst = [...real].sort((a, b) => b.count - a.count).slice(0, 2);
      if (isDefensiveChoice(side.enemy, worst)) {
        out.push({
          tone: "info",
          title: tl(`Défense contre la cavalerie ${AGE[ph.age]}`, `Defense against cavalry ${AGE[ph.age]}`),
          detail: tl(`${worst.map((u) => `${u.label} (${u.count})`).join(tl(" et ", " and "))} perdent leur échange contre ${enemy}, mais face à de la cavalerie, quelques unités de ce type pour se protéger est un choix défensif acceptable.`, `${worst.map((u) => `${u.label} (${u.count})`).join(tl(" et ", " and "))} lose their trade against ${enemy}, but against cavalry a few of these units for protection is an acceptable defensive choice.`),
        });
        continue;
      }
      const better = me.best.filter((b) => b.score > Math.max(1, me.score! * 1.5)).slice(0, 2);
      out.push({
        tone: me.score < 0.5 ? "bad" : "risky",
        title: tl(`Unités qui perdent l'échange ${AGE[ph.age]}`, `Units losing the trade ${AGE[ph.age]}`),
        detail: tl(`${worst.map((u) => `${u.label} (${u.count}, ${x(u.score!)})`).join(tl(" et ", " and "))} contre ${enemy}${better.length ? tl(`. Mieux : ${better.map((b) => `${b.label} (${x(b.score)})`).join(tl(" ou ", " or "))}`, `. Better: ${better.map((b) => `${b.label} (${x(b.score)})`).join(tl(" ou ", " or "))}`) : ""}. Au-dessus de ×1, une unité gagne l'échange à ressources égales.`, `${worst.map((u) => `${u.label} (${u.count}, ${x(u.score!)})`).join(tl(" et ", " and "))} against ${enemy}${better.length ? tl(`. Mieux : ${better.map((b) => `${b.label} (${x(b.score)})`).join(tl(" ou ", " or "))}`, `. Better: ${better.map((b) => `${b.label} (${x(b.score)})`).join(tl(" ou ", " or "))}`) : ""}. Above ×1, a unit wins the trade at equal resources.`),
      });
    }
  }
  if (good.length)
    out.unshift({
      tone: "good",
      title: tl("Bons choix d'unités", "Good unit choices"),
      detail: tl(`${good.join(" ; ")}. Au-dessus de ×1, une unité gagne l'échange à ressources égales.`, `${good.join(" ; ")}. Above ×1, a unit wins the trade at equal resources.`),
    });
  return out;
}
