import { ChevronRight } from "lucide-react";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Tournament } from "@/esport/liquipedia/tournaments";
import { intlLocale, type Lang } from "@/i18n/format";

/** "TFT_Open_Series/TFT_Vegas_Open_2026" from the Liquipedia address: the path of the tournament's page on 1DIFF. */
export const tftTournamentSlug = (url: string) => url.replace(/^https:\/\/liquipedia\.net\/tft\//, "");

/** "15 Oct – 14 Nov 2026" in the visitor's language. */
function dates(t: Tournament, lang: Lang): string {
  if (!t.start || !t.end) return t.dates;
  const f = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { ...opts, timeZone: "UTC" });
  if (t.start === t.end) return f(t.start, { day: "numeric", month: "short", year: "numeric" });
  const sameYear = t.start.slice(0, 4) === t.end.slice(0, 4);
  return `${f(t.start, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) })} – ${f(t.end, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** TFT tournaments: every row opens the tournament's page on 1DIFF. */
export async function TftTournamentList({ list, empty }: { list: Tournament[]; empty: string }) {
  const lang = (await getLocale()) as Lang;
  if (list.length === 0) return <p className="py-3 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {list.map((x) => (
        <li key={x.url}>
          <Link href={`/tft/esport/${tftTournamentSlug(x.url)}`} className="group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
            <span className="min-w-0 flex-1 truncate font-medium">{x.name}</span>
            <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">{dates(x, lang)}</span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
