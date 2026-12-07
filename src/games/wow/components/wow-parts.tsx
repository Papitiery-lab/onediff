import { ChevronRight, ExternalLink } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageSources } from "@/components/common/page-sources";
import type { Tournament } from "@/esport/liquipedia/tournaments";
import { intlLocale, type Lang } from "@/i18n/format";
import { WOW_REGIONS } from "@/games/wow/model";

const INPUT = "h-14 w-full rounded-[14px] border border-info bg-info-surface px-5 text-lg placeholder:text-muted-foreground focus:outline-none sm:h-[72px] sm:px-6 sm:text-xl";

/** Character search: "name-realm" (or an armory address) and a region. Goes to /wow/personnage, which sends to the sheet. */
export async function CharacterSearch({ forever = false }: { forever?: boolean } = {}) {
  const t = await getTranslations("Wow");
  return (
    <form action="/wow/personnage" role="search" className="mx-auto flex max-w-[1040px] flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:flex-nowrap">
      <input name="q" type="text" required autoComplete="off" aria-label={t("searchLabel")} placeholder={forever ? t("foreverPlaceholder") : t("searchPlaceholder")} className={`${INPUT} min-w-0 flex-1`} />
      {forever ? (
        <input type="hidden" name="version" value="forever" />
      ) : (
        <select name="version" aria-label={t("version")} defaultValue="retail" className="h-12 rounded-[14px] border border-border bg-card px-4 text-sm sm:h-[52px]">
          <option value="retail">Retail</option>
          <option value="forever">Forever</option>
        </select>
      )}
      <select name="region" aria-label={t("region")} defaultValue="eu" className="h-12 rounded-[14px] border border-border bg-card px-4 text-sm sm:h-[52px]">
        {WOW_REGIONS.map((r) => (
          <option key={r} value={r}>
            {r.toUpperCase()}
          </option>
        ))}
      </select>
      <button className="btn-press h-12 shrink-0 bg-brand px-6 font-bold text-on-brand sm:h-[52px]">{t("search")}</button>
      {!forever && (
        <Link href="/wow/guilde" className="text-center text-sm font-medium text-brand-text hover:underline sm:px-2">
          {t("guildSearch")}
        </Link>
      )}
    </form>
  );
}

/** The goal bar: score reached out of the goal. */
export function GoalBar({ score, goal, label, missing, reached }: { score: number; goal: number; label: string; missing: string; reached: boolean }) {
  const share = Math.min(1, score / goal);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="score text-sm text-muted-foreground">
          {Math.round(score)} / {goal}
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.round(score)}>
        <div className={`h-full rounded-full ${reached ? "bg-success" : "bg-brand"}`} style={{ width: `${Math.max(2, share * 100)}%` }} />
      </div>
      <p className="text-sm text-muted-foreground">{missing}</p>
    </div>
  );
}

function dates(t: Tournament, lang: Lang): string {
  if (!t.start || !t.end) return t.dates;
  const f = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { ...o, timeZone: "UTC" });
  if (t.start === t.end) return f(t.start, { day: "numeric", month: "short", year: "numeric" });
  return `${f(t.start, { day: "numeric", month: "short" })} – ${f(t.end, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** "Arena_World_Championship/2026/MN/S1" from the Liquipedia address: the path of the tournament's page on 1DIFF. */
export const wowTournamentSlug = (url: string) => url.replace(/^https:\/\/liquipedia\.net\/worldofwarcraft\//, "");

/** WoW tournaments: each row opens the tournament's page on 1DIFF. */
export async function WowTournamentList({ list, empty }: { list: Tournament[]; empty: string }) {
  const lang = (await getLocale()) as Lang;
  if (list.length === 0) return <p className="py-3 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {list.map((x) => (
        <li key={x.url}>
          <Link href={`/wow/esport/${wowTournamentSlug(x.url)}`} className="group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
            <span className="min-w-0 flex-1 truncate font-medium">{x.name}</span>
            <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">{dates(x, lang)}</span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ExtLink({ href, title, hint }: { href: string; title: string; hint: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{hint}</span>
      </span>
      <ExternalLink className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
    </a>
  );
}

export async function WowSources() {
  const t = await getTranslations("Wow");
  return (
    <PageSources>
      {t("sourceRaiderio")}
      <br />
      {t("sourceBlizzard")}
    </PageSources>
  );
}
