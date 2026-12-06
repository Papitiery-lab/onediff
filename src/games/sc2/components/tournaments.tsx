import { ArrowUpRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Tournament } from "@/esport/liquipedia/tournaments";
import { intlLocale, type Lang } from "@/i18n/format";

/** "15 Oct – 14 Nov 2026" in the visitor's language. */
function dates(t: Tournament, lang: Lang): string {
  if (!t.start || !t.end) return t.dates;
  const f = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { ...opts, timeZone: "UTC" });
  if (t.start === t.end) return f(t.start, { day: "numeric", month: "short", year: "numeric" });
  const sameYear = t.start.slice(0, 4) === t.end.slice(0, 4);
  return `${f(t.start, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) })} – ${f(t.end, { day: "numeric", month: "short", year: "numeric" })}`;
}

export async function TournamentList({ list, result, empty }: { list: Tournament[]; result?: boolean; empty: string }) {
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  if (list.length === 0) return <p className="py-3 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {list.map((x) => (
        <li key={x.url}>
          <a href={x.url} className="group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{x.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {result && x.winner ? (
                  <>
                    <span className="text-foreground">{x.winner}</span> {t("beats")} {x.runnerUp ?? "?"}
                  </>
                ) : (
                  [x.location, x.participants && t("participants", { n: x.participants })].filter(Boolean).join(" · ")
                )}
              </span>
            </span>
            <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
              <span className="block">{dates(x, lang)}</span>
              {x.prize && <span className="block text-foreground">{x.prize}</span>}
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
