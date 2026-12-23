import { getTranslations } from "next-intl/server";
import { Award, Hammer, Swords } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { num, shortDate, type Lang } from "@/i18n/format";
import type { Extras, PvpBracket } from "@/games/wow/blizzard";
import type { CharacterLogs } from "@/games/wow/wcl";
import { PvpTierBadge } from "@/games/wow/components/pvp-tier-badge";
import { pvpTier } from "@/games/wow/pvp-tier";
import type { Character } from "@/games/wow/raiderio";

const CARD = "rounded-xl border border-border bg-card p-4";

export async function SeasonsBlock({ seasons, names }: { seasons: Character["seasons"]; names: Record<string, string> }) {
  const t = await getTranslations("Wow");
  if (seasons.length === 0) return null;
  return (
    <section className={CARD}>
      <h2 className="mb-3 text-lg font-semibold">{t("seasonsTitle")}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {seasons.map((s) => (
          <li key={s.season} className="flex items-center gap-3 rounded-lg border border-border bg-background/50 px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate font-medium">{names[s.season] ?? s.season}</span>
            <span className="text-xs text-muted-foreground">{[s.tank > 0 && `${t("tank")} ${Math.round(s.tank)}`, s.healer > 0 && `${t("healer")} ${Math.round(s.healer)}`, s.dps > 0 && `${t("dps")} ${Math.round(s.dps)}`].filter(Boolean).join(" · ")}</span>
            <span className="score text-lg font-bold">{Math.round(s.all)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const KINDS = ["2v2", "3v3", "shuffle", "blitz", "rbg"] as const;

/** The best rating of a bracket family (for Shuffle and Blitz, the best of the specializations played). */
function best(extras: Extras | null, kind: (typeof KINDS)[number]) {
  return [...(extras?.pvp ?? [])].filter((b) => b.kind === kind).sort((a, b) => b.rating - a.rating)[0] ?? null;
}

/** The ratings strip at the top of a sheet: Mythic+ score and every PvP rating (2v2, 3v3, Solo Shuffle, Blitz, rated battlegrounds). A missing one shows a dash. */
export async function RatingsStrip({ mplus, season, extras }: { mplus: number | null; season?: string; extras: Extras | null }) {
  const t = await getTranslations("Wow");
  const tile = "min-w-0 rounded-xl border border-border bg-card px-3 py-2.5";
  return (
    <section aria-label={t("ratingsTitle")} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      <div className={`${tile} border-brand/50`}>
        <p className="truncate text-xs text-muted-foreground">{t("ratingMplus")}</p>
        <p className="score text-2xl font-extrabold">{mplus != null && mplus > 0 ? Math.round(mplus) : "–"}</p>
        {season && <p className="truncate text-xs text-muted-foreground">{season}</p>}
      </div>
      {KINDS.map((k) => {
        const b = best(extras, k);
        return (
          <div key={k} className={tile}>
            <p className="truncate text-xs text-muted-foreground">{t(`bracket_${k}` as "bracket_2v2")}</p>
            <p className="score flex items-center gap-1.5 text-2xl font-extrabold">
              {b && <PvpTierBadge rating={b.rating} label={t(`pvpTier_${pvpTier(b.rating)}` as "pvpTier_0")} />}
              {b ? b.rating : "–"}
            </p>
            <p className="truncate text-xs text-muted-foreground">{b ? [t(`pvpTier_${pvpTier(b.rating)}` as "pvpTier_0"), b.spec, b.played > 0 && t("record", { won: b.won, played: b.played })].filter(Boolean).join(" · ") : " "}</p>
          </div>
        );
      })}
    </section>
  );
}

export async function PvpBlock({ extras, detailHref }: { extras: Extras; detailHref?: string }) {
  const t = await getTranslations("Wow");
  const order = (k: PvpBracket["kind"]) => KINDS.indexOf(k);
  const list = [...extras.pvp].sort((a, b) => order(a.kind) - order(b.kind) || b.rating - a.rating);
  return (
    <section className={CARD}>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Swords className="size-5 text-brand-text" aria-hidden /> {t("pvpTitle")}
      </h2>
      <p className="mb-3 text-sm text-muted-foreground">{[extras.honorLevel != null && t("honorLevel", { n: extras.honorLevel }), extras.honorableKills != null && t("honorKills", { n: extras.honorableKills.toLocaleString("fr-FR") })].filter(Boolean).join(" · ")}</p>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("pvpNone")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-3">
          {list.map((b) => (
            <li key={b.label} className="rounded-lg border border-border bg-background/50 px-3 py-2">
              <p className="text-xs text-muted-foreground">{[t(`bracket_${b.kind}` as "bracket_2v2"), b.spec].filter(Boolean).join(" · ")}</p>
              <p className="score text-2xl font-bold">{b.rating}</p>
              {b.played > 0 && (
                <p className="text-xs text-muted-foreground">
                  {t("record", { won: b.won, played: b.played })} · <span className="score font-semibold">{t("pvpWinRate", { pct: Math.round((b.won / b.played) * 100) })}</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {detailHref && (
        <Link href={detailHref} className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
          {t("pvpDetail")}
        </Link>
      )}
      <p className="mt-1 text-xs text-muted-foreground">{t("pvpPast")}</p>
    </section>
  );
}

export async function ProfessionsBlock({ extras }: { extras: Extras }) {
  const t = await getTranslations("Wow");
  if (extras.professions.length === 0) return null;
  return (
    <section className={CARD}>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Hammer className="size-5 text-brand-text" aria-hidden /> {t("profTitle")}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {extras.professions.map((p) => (
          <li key={p.name} className="rounded-lg border border-border bg-background/50 px-3 py-2 text-sm">
            <div className="flex justify-between gap-2">
              <span className="font-medium">{p.name}</span>
              <span className="score text-muted-foreground">{p.max ? `${p.skill}/${p.max}` : p.skill}</span>
            </div>
            {p.max > 0 && (
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (p.skill / p.max) * 100)}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function AchievementsBlock({ extras, lang }: { extras: Extras; lang: Lang }) {
  const t = await getTranslations("Wow");
  if (extras.achievementPoints == null && extras.recentAchievements.length === 0) return null;
  return (
    <section className={CARD}>
      <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <Award className="size-5 text-brand-text" aria-hidden /> {t("achTitle")}
      </h2>
      {extras.achievementPoints != null && <p className="mb-3 text-sm text-muted-foreground">{t("achPoints", { n: num(extras.achievementPoints, lang) })}</p>}
      <ul className="space-y-1.5 text-sm">
        {extras.recentAchievements.map((a) => (
          <li key={a.name + a.at} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">{a.name}</span>
            {a.at > 0 && <span className="shrink-0 text-xs text-muted-foreground">{shortDate(new Date(a.at).toISOString(), lang)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function LogsBlock({ logs, url }: { logs: CharacterLogs; url: string }) {
  const t = await getTranslations("Wow");
  const color = (p: number) => (p >= 95 ? "#ff8f1f" : p >= 75 ? "#b46cff" : p >= 50 ? "#3d8bff" : p >= 25 ? "#2fbf3a" : "#9d9d9d");
  return (
    <section className={CARD}>
      <h2 className="mb-1 text-lg font-semibold">{t("logsTitle")}</h2>
      <p className="mb-3 text-sm text-muted-foreground">{[logs.best != null && t("logsBest", { n: logs.best }), logs.median != null && t("logsMedian", { n: logs.median })].filter(Boolean).join(" · ")}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {logs.bosses.map((b) => (
          <li key={b.name} className="flex items-center gap-3 rounded-lg border border-border bg-background/50 px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{b.name}</span>
            <span className="score text-lg font-bold" style={{ color: color(b.percent) }}>
              {b.percent}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        {t("creditLogs")}{" "}
        <a href={url} target="_blank" rel="noopener" className="underline">
          Warcraft Logs
        </a>
      </p>
    </section>
  );
}

export function GuildLink({ region, realmSlug, name, label }: { region: string; realmSlug: string; name: string; label: string }) {
  return (
    <Link href={`/wow/guilde/${region}/${realmSlug}/${encodeURIComponent(name)}`} className="font-medium text-brand-text hover:underline">
      {label}
    </Link>
  );
}
