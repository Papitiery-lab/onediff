import type { Match, MatchGroup } from "@/esport/liquipedia/tournament";
import { roundLabel } from "./format";
import { MatchCard } from "./match";
import type { Lang } from "@/i18n/format";
import { useLocale } from "next-intl";

type Section = { key: string; title: string | null; columns: { label: string | null; matches: Match[] }[] };

/** Splits a double-elimination bracket into upper, lower and final sections, each in columns by round. */
export function sections(matches: Match[], lang: Lang = "fr"): Section[] {
  const kind = (m: Match) => (/^upper/i.test(m.label ?? "") ? "upper" : /^lower/i.test(m.label ?? "") ? "lower" : /grand final/i.test(m.label ?? "") ? "final" : "main");
  const order = ["upper", "main", "lower", "final"];
  const titles: Record<string, string | null> = lang === "en" ? { upper: "Upper bracket", lower: "Lower bracket", final: null, main: null } : { upper: "Tableau principal", lower: "Tableau des perdants", final: null, main: null };
  const out: Section[] = [];
  for (const key of order) {
    const ms = matches.filter((m) => kind(m) === key);
    if (!ms.length) continue;
    const rounds = [...new Set(ms.map((m) => m.round))].sort((a, b) => a - b);
    out.push({
      key,
      title: titles[key],
      columns: rounds.map((r) => {
        const col = ms.filter((m) => m.round === r);
        const label = roundLabel(col[0].label, lang)?.replace(/ du tableau (principal|des perdants)$/, "").replace(/^Tableau (principal|des perdants), /, "") ?? null;
        return { label: label ? label.charAt(0).toUpperCase() + label.slice(1) : null, matches: col };
      }),
    });
  }
  // The grand final sits at the end of the upper bracket, as one more column.
  const final = out.find((s) => s.key === "final");
  const upper = out.find((s) => s.key === "upper");
  if (final && upper) {
    upper.columns.push(...final.columns);
    out.splice(out.indexOf(final), 1);
  }
  return out;
}

export function Bracket({ group, now, matchHref }: { group: MatchGroup; now: number; matchHref?: (m: Match) => string }) {
  const lang = useLocale() as Lang;
  return (
    <div className="space-y-6">
      {sections(group.matches, lang).map((s) => (
        <section key={s.key} className="space-y-2">
          {s.title && <h3 className="text-sm font-semibold text-muted-foreground">{s.title}</h3>}
          <div className="-mx-4 overflow-x-auto px-4 pb-2">
            <ol className="flex min-w-max gap-4">
              {s.columns.map((c, i) => (
                <li key={i} className="flex w-52 flex-col">
                  <p className="mb-2 truncate font-pixel text-[10px] text-muted-foreground uppercase">{c.label}</p>
                  <ul className="flex flex-1 flex-col justify-around gap-3">
                    {c.matches.map((m) => (
                      <li key={m.key}>
                        <MatchCard m={m} now={now} href={matchHref?.(m)} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ))}
    </div>
  );
}

/** A small group (GSL or round robin): its matches in play order, each with its round name. */
export function GroupCard({
  group,
  now,
  title,
  matchHref,
}: {
  group: MatchGroup;
  now: number;
  title: string | null;
  matchHref?: (m: Match) => string;
}) {
  const lang = useLocale() as Lang;
  const ms = [...group.matches].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || a.round - b.round);
  return (
    <section className="min-w-0 space-y-2">
      {title && <h3 className="font-semibold">{title}</h3>}
      <ul className="space-y-2">
        {ms.map((m) => (
          <li key={m.key}>
            <MatchCard m={m} now={now} label={roundLabel(m.label, lang)} href={matchHref?.(m)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
