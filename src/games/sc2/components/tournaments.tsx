import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Tournament } from "@/esport/liquipedia/tournaments";
import { intlLocale, type Lang } from "@/i18n/format";

/** "Kung_Fu_Cup/2026/Grand_Finals" from the Liquipedia address: the path of the tournament's page on 1DIFF. */
export const sc2TournamentSlug = (url: string) => url.replace(/^https:\/\/liquipedia\.net\/starcraft2\//, "");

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
          <Link href={`/sc2/esport/tournois/${sc2TournamentSlug(x.url)}`} className="group flex items-center gap-2 py-3 text-sm hover:text-brand-text sm:gap-3">
            <span className="min-w-0 flex-1">
              <span className="block font-medium break-words sm:truncate">{x.name}</span>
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
            <span className="max-w-[40%] shrink-0 text-right text-xs tabular-nums text-muted-foreground sm:max-w-none">
              <span className="block">{dates(x, lang)}</span>
              {x.prize && <span className="block text-foreground">{x.prize}</span>}
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
