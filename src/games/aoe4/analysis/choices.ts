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

const x = (n: number) => `×${n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}`;
const AGE: Record<number, string> = { 2: "en Féodal", 3: "en Château", 4: "en Impérial" };

/** Anti-cavalry lines, and the cavalry they answer: a few of them against mounted units is a sound defence. */
const DEFENSIVE = /lancier|piquier|hallebardier|spearman|pikeman|halberdier|man-at-arms|homme d'armes/i;
const MOUNTED = /chevalier|cavalier|cavalerie|knight|horse|camel|chameau|éléphant|elephant|keshik|mangudai|lancer/i;
/** Up to this many, defensive units are a reasonable precaution rather than a bad pick. */
const DEFENCE_MAX = 25;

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
      .join(" et ");
    if (me.score >= GOOD_CHOICE) {
      const top = [...real].sort((a, b) => b.count - a.count).slice(0, 2);
      good.push(`${AGE[ph.age]}, ${top.map((u) => `${u.label} ${x(u.score!)}`).join(" et ")} contre ${enemy}`);
      // A big unit line that still loses its trades, inside a good overall choice.
      const weak = real.filter((u) => u.score! < 0.6 && u.count >= 10).sort((a, b) => b.count - a.count)[0];
      if (weak)
        out.push({
          tone: "info",
          title: `${weak.label} à revoir ${AGE[ph.age]}`,
          detail: `${weak.count} ${weak.label} produits, qui perdent leurs échanges (${x(weak.score!)}) contre ${enemy}. Le reste de l'armée compensait ; ${me.best[0] ? `${me.best[0].label} (${x(me.best[0].score)}) aurait mieux tenu ce rôle.` : "à remplacer par une unité qui contre leur armée."}`,
        });
    } else if (me.score <= BAD_CHOICE) {
      const worst = [...real].sort((a, b) => b.count - a.count).slice(0, 2);
      const vsMounted = side.enemy.slice(0, 3).some((e) => MOUNTED.test(e.label));
      if (vsMounted && worst.every((u) => DEFENSIVE.test(u.label) && u.count <= DEFENCE_MAX)) {
        out.push({
          tone: "info",
          title: `Défense contre la cavalerie ${AGE[ph.age]}`,
          detail: `${worst.map((u) => `${u.label} (${u.count})`).join(" et ")} perdent leur échange contre ${enemy}, mais face à de la cavalerie, quelques unités de ce type pour se protéger est un choix défensif acceptable.`,
        });
        continue;
      }
      const better = me.best.filter((b) => b.score > Math.max(1, me.score! * 1.5)).slice(0, 2);
      out.push({
        tone: me.score < 0.5 ? "bad" : "risky",
        title: `Unités qui perdent l'échange ${AGE[ph.age]}`,
        detail: `${worst.map((u) => `${u.label} (${u.count}, ${x(u.score!)})`).join(" et ")} contre ${enemy}${better.length ? `. Mieux : ${better.map((b) => `${b.label} (${x(b.score)})`).join(" ou ")}` : ""}. Au-dessus de ×1, une unité gagne l'échange à ressources égales.`,
      });
    }
  }
  if (good.length)
    out.unshift({
      tone: "good",
      title: "Bons choix d'unités",
      detail: `${good.join(" ; ")}. Au-dessus de ×1, une unité gagne l'échange à ressources égales.`,
    });
  return out;
}
