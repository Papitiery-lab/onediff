import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { getAgeupDistribution, getAgeupMatchups, getAgeupStats } from "@/games/aoe4/aoe4world/client";
import { MIN_GAMES, timingReading } from "@/games/aoe4/analysis/age-benchmark";
import { schoolsFor } from "@/games/aoe4/analysis/pro-benchmarks";
import { intlLocale, type Lang } from "@/i18n/format";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/**
 * The plan 1DIFF recommends for a 1v1 before the game starts, from what has been played and won: aoe4world's
 * ranked statistics (Feudal landmarks, Feudal timing bands, the match-up) and the opening schools of strong
 * players. Pro win rates are left out on purpose: that sample is almost only victories. Short lines, strongest first.
 */
export async function planAdvice(civ: string, enemies: string[], lang: Lang): Promise<string[]> {
  const en = lang === "en";
  const L = (f: string, e: string) => (en ? e : f);
  const nf = new Intl.NumberFormat(intlLocale(lang), { maximumFractionDigits: 0 });
  const [stats, dist, mus] = await Promise.all([
    getAgeupStats(null).catch(() => null),
    getAgeupDistribution(civ, null).catch(() => []),
    enemies.length ? getAgeupMatchups(civ, null).catch(() => []) : Promise.resolve([]),
  ]);
  const out: string[] = [];

  // Against each civilization across the table (one in 1v1, up to four in team games), when the sample is solid.
  const known = [...new Set(enemies)].flatMap((e) => {
    const m = mus.find((x) => x.opponent === e && x.games >= MIN_GAMES);
    return m ? [{ e, m }] : [];
  });
  if (known.length === 1)
    out.push(L(`Contre ${civLabel(known[0].e, lang)}, ${civLabel(civ, lang)} gagne ${nf.format(known[0].m.winRate)} % des parties classées (${nf.format(known[0].m.games)} parties).`, `Against ${civLabel(known[0].e, lang)}, ${civLabel(civ, lang)} wins ${nf.format(known[0].m.winRate)}% of ranked games (${nf.format(known[0].m.games)} games).`));
  else if (known.length > 1) {
    const list = known.map((k) => `${civLabel(k.e, lang)} ${nf.format(k.m.winRate)} %`).join(", ");
    out.push(L(`${civLabel(civ, lang)} contre chacun d'eux (1 contre 1) : ${list}. Vise d'abord les civilisations les plus faibles contre toi.`, `${civLabel(civ, lang)} against each of them (1v1): ${list}. Go for the civilizations that do worst against you first.`));
  }

  if (stats) {
    const total = stats.civs.find((r) => r.civ === civ)?.games ?? 0;
    const rows = stats.byLandmark.filter((r) => r.civ === civ && r.landmark && r.games >= MIN_GAMES && r.winRate !== null);
    const name = (id?: number | null) => stats.landmarks.find((l) => l.pbgid === id)?.name ?? "?";
    const most = [...rows].sort((a, b) => b.games - a.games)[0];
    const best = [...rows].sort((a, b) => (b.winRate ?? 0) - (a.winRate ?? 0))[0];
    if (most && total > 0) {
      const share = nf.format((most.games / total) * 100);
      if (best && best.landmark !== most.landmark && (best.winRate ?? 0) > (most.winRate ?? 0) + 1)
        out.push(L(`Passage en Féodal : ${name(most.landmark)} est le plus joué (${share} % des parties), mais ${name(best.landmark)} gagne plus (${nf.format(best.winRate!)} % contre ${nf.format(most.winRate!)} %).`, `Feudal landmark: ${name(most.landmark)} is the most played (${share}% of games), but ${name(best.landmark)} wins more (${nf.format(best.winRate!)}% against ${nf.format(most.winRate!)}%).`));
      else out.push(L(`Passage en Féodal : ${name(most.landmark)}, le plus joué (${share} % des parties) et celui qui gagne le plus (${nf.format(most.winRate!)} %).`, `Feudal landmark: ${name(most.landmark)}, the most played (${share}% of games) and the one that wins most (${nf.format(most.winRate!)}%).`));
    }
  }

  const band = timingReading(dist, "feudal", 240)?.best;
  if (band) out.push(L(`Monte en Féodal entre ${mmss(band.from)} et ${mmss(band.to)} : c'est la tranche qui gagne le plus (${nf.format(band.winRate)} %).`, `Reach Feudal between ${mmss(band.from)} and ${mmss(band.to)}: the time band that wins the most (${nf.format(band.winRate)}%).`));

  const sch = schoolsFor(civ);
  if (sch) {
    const n = sch.boom.games + sch.pressure.games;
    const boom = sch.boom.games >= sch.pressure.games;
    const share = nf.format((Math.max(sch.boom.games, sch.pressure.games) / n) * 100);
    out.push(
      boom
        ? L(`Chez les meilleurs joueurs, ${share} % font d'abord l'économie (2e centre-ville avant 10:00).`, `Among strong players, ${share}% boom first (second town center before 10:00).`)
        : L(`Chez les meilleurs joueurs, ${share} % jouent la pression (2e centre-ville après 10:00, armée tôt).`, `Among strong players, ${share}% play pressure (second town center after 10:00, early army).`),
    );
  }
  return out.slice(0, 4);
}
