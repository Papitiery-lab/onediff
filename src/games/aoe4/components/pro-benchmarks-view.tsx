import { Link } from "@/i18n/navigation";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import { basicsHref, THEME_LABEL, themeForWeakPoint } from "@/games/aoe4/tips/tags";
import {
  markRows,
  PRO_BENCHMARKS_INFO,
  proBenchmarkFor,
  readPlan,
  schoolsFor,
  type Benchmark,
  type MarkName,
  type MarkRow,
  type Range,
} from "@/games/aoe4/analysis/pro-benchmarks";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

const LABEL: Record<MarkName, { fr: string; en: string; time: boolean }> = {
  feudal: { fr: "Féodal", en: "Feudal", time: true },
  castle: { fr: "Château", en: "Castle", time: true },
  imperial: { fr: "Impérial", en: "Imperial", time: true },
  villagers5: { fr: "Villageois à 5:00", en: "Villagers at 5:00", time: false },
  villagers8: { fr: "Villageois à 8:00", en: "Villagers at 8:00", time: false },
  villagers10: { fr: "Villageois à 10:00", en: "Villagers at 10:00", time: false },
  villagers12: { fr: "Villageois à 12:00", en: "Villagers at 12:00", time: false },
  mounted10: { fr: "Villageois montés à 10:00", en: "Mounted villagers at 10:00", time: false },
  army7: { fr: "Unités militaires à 7:00", en: "Military units at 7:00", time: false },
  army10: { fr: "Unités militaires à 10:00", en: "Military units at 10:00", time: false },
  army12: { fr: "Unités militaires à 12:00", en: "Military units at 12:00", time: false },
  firstArmy: { fr: "Première unité militaire", en: "First military unit", time: true },
  secondTc: { fr: "2e centre-ville", en: "2nd town center", time: true },
  duration: { fr: "Durée", en: "Length", time: true },
};

const fmt = (key: MarkName, v: number, lang: Lang) => (LABEL[key].time ? formatTime(v, lang) : String(v));
const fmtRange = (key: MarkName, r: Range, lang: Lang) => `${fmt(key, r.p25, lang)} – ${fmt(key, r.p75, lang)}`;

function placeText(row: MarkRow, lang: Lang): string {
  const time = LABEL[row.key].time;
  if (row.place === "within") return lang === "en" ? "Like the top players" : "Comme les meilleurs";
  // For a time, "below" is earlier; for a count, "below" is fewer.
  if (time) return row.place === "below" ? (lang === "en" ? "Earlier than most" : "Plus tôt que la plupart") : lang === "en" ? "Later than most" : "Plus tard que la plupart";
  return row.place === "below" ? (lang === "en" ? "Fewer than most" : "Moins que la plupart") : lang === "en" ? "More than most" : "Plus que la plupart";
}

/** Whether the gap is the kind to work on: later times and smaller economies, not an earlier Feudal. */
const toWorkOn = (row: MarkRow) => {
  const time = LABEL[row.key].time;
  if (row.key === "secondTc" || row.key === "firstArmy") return false; // a different plan, not a mistake
  return time ? row.place === "above" : row.place === "below";
};

function planSentence(reading: ReturnType<typeof readPlan>, won: boolean, lang: Lang): string {
  const school = reading.school === "boom" ? (lang === "en" ? "a boom" : "un boom") : lang === "en" ? "a pressure plan" : "un plan de pression";
  const part = (v: "below" | "within" | "above" | null, fr: string, en: string) =>
    v === null ? null : v === "below" ? (lang === "en" ? `${en} a bit light` : `${fr} un peu légère`) : lang === "en" ? `${en} on par with the top` : `${fr} au niveau des meilleurs`;
  const eco = part(reading.eco, "économie", "economy");
  const army = part(reading.army, "armée", "army");
  const details = [eco, army].filter(Boolean).join(lang === "en" ? ", " : ", ");
  const head = lang === "en" ? `You played ${school}.` : `Tu as joué ${school}.`;
  const tail = won
    ? lang === "en" ? " It worked: the best players win with both plans." : " Ça a marché : les meilleurs gagnent avec les deux plans."
    : "";
  return `${head}${details ? ` ${details[0].toUpperCase()}${details.slice(1)}.` : ""}${tail}`;
}

function SchoolCard({ title, b, lang, mine }: { title: string; b: Benchmark; lang: Lang; mine: boolean }) {
  const army = b.army10;
  const tc = b.secondTc;
  return (
    <li className={cn("rounded-xl border bg-card p-4 text-sm", mine ? "border-brand/60" : "border-border")}>
      <p className="font-medium">
        {title}
        {mine && <span className="ml-2 text-xs font-normal text-brand-text">{lang === "en" ? "your plan" : "ton plan"}</span>}
      </p>
      <p className="text-xs text-muted-foreground">
        {lang === "en" ? `${b.games} games, ${b.players} players` : `${b.games} parties, ${b.players} joueurs`}
      </p>
      <p className="mt-2">
        {tc ? `${LABEL.secondTc[lang]} ${fmt("secondTc", tc.med, lang)}` : null}
        {tc && army ? " · " : null}
        {army ? `${lang === "en" ? "army at 10:00" : "armée à 10:00"} ${army.med}` : null}
      </p>
    </li>
  );
}

/**
 * Reference marks from strong players (Conqueror, ranked 1v1) for the viewed player's civilization,
 * in the matchup when it is a duel with enough games. The plan is read from the army and the economy,
 * and a different plan from the usual one is never called a mistake: several plans win at the top.
 */
export function ProBenchmarksView({
  mine,
  civ,
  opponent,
  won,
  lang,
}: {
  mine: Partial<Record<MarkName, number>>;
  civ: string;
  /** The single opponent's civilization in a duel, null in a team game. */
  opponent: string | null;
  won: boolean;
  lang: Lang;
}) {
  const ref = proBenchmarkFor(civ, opponent);
  if (!ref) return null;
  const rows = markRows(mine, ref.benchmark);
  if (!rows.length) return null;
  const reading = readPlan(mine, ref.benchmark);
  const schools = schoolsFor(civ);
  const workOn = rows.filter(toWorkOn);
  const civName = civLabel(civ, lang);
  const scope =
    ref.scope === "matchup" && ref.opponent
      ? lang === "en" ? `${civName} against ${civLabel(ref.opponent, lang)}` : `${civName} contre ${civLabel(ref.opponent, lang)}`
      : civName;
  return (
    <section data-reveal className="space-y-3" aria-labelledby="pros-reperes">
      <div>
        <h2 id="pros-reperes" className="text-lg font-semibold">
          {lang === "en" ? "How the best players open" : "Comment ouvrent les meilleurs joueurs"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {lang === "en"
            ? `${scope}: ${ref.benchmark.games} ranked 1v1 games by ${ref.benchmark.players} Conqueror players${ref.scope === "civ" && opponent ? " (not enough games in this matchup, so all matchups)" : ""}. The range is where half of them land.`
            : `${scope} : ${ref.benchmark.games} parties classées 1v1 de ${ref.benchmark.players} joueurs Conquérant${ref.scope === "civ" && opponent ? " (pas assez de parties dans ce match-up, donc tous les match-ups)" : ""}. La fourchette est celle où se trouve la moitié d'entre eux.`}
        </p>
      </div>
      <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm">{planSentence(reading, won, lang)}</p>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[34rem] text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">{lang === "en" ? "Mark" : "Repère"}</th>
              <th className="px-3 py-2 font-medium">{lang === "en" ? "You" : "Toi"}</th>
              <th className="px-3 py-2 font-medium">{lang === "en" ? "Top players (median, range)" : "Meilleurs (médiane, fourchette)"}</th>
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-border">
                <td className="px-3 py-2">{LABEL[r.key][lang]}</td>
                <td className="px-3 py-2 font-medium tabular-nums">{fmt(r.key, r.mine, lang)}</td>
                <td className="px-3 py-2 tabular-nums text-muted-foreground">
                  {fmt(r.key, r.range.med, lang)} <span className="text-xs">({fmtRange(r.key, r.range, lang)})</span>
                </td>
                <td className={cn("px-3 py-2 text-xs", r.place === "within" ? "text-teal-text" : toWorkOn(r) ? "text-brand-text" : "text-muted-foreground")}>{placeText(r, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {workOn.length > 0 && (
        <p className="text-sm">
          {lang === "en" ? "To work on: " : "À travailler : "}
          {workOn.map((r) => LABEL[r.key][lang].toLowerCase()).join(", ")}.{" "}
          {(() => {
            const theme = workOn.map((r) => themeForWeakPoint(r.key)).find(Boolean);
            return theme ? (
              <Link href={basicsHref(theme)} className="font-medium text-brand-text underline-offset-4 hover:underline">
                {lang === "en" ? "The basics: " : "Les bases : "}
                {THEME_LABEL[theme][lang].toLowerCase()}
              </Link>
            ) : null;
          })()}
        </p>
      )}
      {schools && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">{lang === "en" ? `Two schools among ${civName} players` : `Deux écoles chez les ${civName}`}</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            <SchoolCard title={lang === "en" ? "Boom (2nd town center within 10 min)" : "Boom (2e centre-ville avant 10 min)"} b={schools.boom} lang={lang} mine={reading.school === "boom"} />
            <SchoolCard title={lang === "en" ? "Pressure (later, or none detected)" : "Pression (plus tard, ou non détecté)"} b={schools.pressure} lang={lang} mine={reading.school === "pressure"} />
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {lang === "en"
          ? `Source: aoe4world.com, ${PRO_BENCHMARKS_INFO.games} games (patch 17), mostly wins, so these are marks of what wins, not a rule. Villagers count mounted ones too.`
          : `Source : aoe4world.com, ${PRO_BENCHMARKS_INFO.games} parties (patch 17), surtout des victoires : ce sont des repères de ce qui gagne, pas une règle. Les villageois montés comptent aussi.`}
      </p>
    </section>
  );
}
