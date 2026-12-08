import { ExternalLink } from "lucide-react";
import { getLocale } from "next-intl/server";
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

/** HotS tournaments: each row opens the tournament's page on Liquipedia (no page of our own yet). */
export async function HotsTournamentList({ list, empty }: { list: Tournament[]; empty: string }) {
  const lang = (await getLocale()) as Lang;
  if (list.length === 0) return <p className="py-3 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {list.map((x) => (
        <li key={x.url}>
          <a href={x.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
            <span className="min-w-0 flex-1 font-medium break-words sm:truncate">{x.name}</span>
            <span className="max-w-[40%] shrink-0 text-right text-xs tabular-nums text-muted-foreground sm:max-w-none">{dates(x, lang)}</span>
            <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
