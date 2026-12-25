"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "@/components/common/toaster";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { pct, type Lang } from "@/i18n/format";
import { speciesById, speciesName } from "../dex";
import { seasonOf, teamRecords, type Tally } from "../records";
import { MonSprite } from "./marks";
import { newId, type Battle, type SavedTeam } from "./my-data";

const monthLabel = (season: string, lang: Lang) => (/^\d{4}-\d{2}$/.test(season) ? new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${season}-15T12:00:00Z`)) : season);

function Line({ r, lang, label }: { r: Tally; lang: Lang; label: string }) {
  return (
    <span className="flex items-baseline justify-between gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono tabular-nums">
        <span className="font-bold text-success">{r.wins}</span> – <span className="font-bold text-danger">{r.losses}</span>
        <span className="ml-2 text-xs text-muted-foreground">{r.games ? pct(r.rate, lang, 0) : "–"}</span>
      </span>
    </span>
  );
}

/**
 * The simplest way to keep score: pick a saved team, tap Win or Loss. Each team then shows its record this season and
 * overall, and season by season. Ranked games played in the game (Nintendo shares no history), so they are entered here.
 */
export function QuickResults({ teams, battles, onAdd }: { teams: SavedTeam[]; battles: Battle[]; onAdd: (b: Battle) => void }) {
  const t = useTranslations("PokemonPlayer");
  const lang = useLocale() as Lang;
  const [teamId, setTeamId] = useState("");
  const now = new Date().toISOString();
  const season = now.slice(0, 7);
  const chosen = teams.some((x) => x.id === teamId) ? teamId : (teams[0]?.id ?? "");
  const records = useMemo(() => teamRecords(battles, season), [battles, season]);
  const add = (win: boolean) => {
    onAdd({ id: newId(), at: new Date().toISOString(), mode: "double", win, teamId: chosen, picks: [], lead: [], opp: [], oppLead: [], oppName: "", timeline: [], lesson: "", ranked: true });
    toast(win ? t("addedWin") : t("addedLoss"));
  };
  const teamName = (id: string) => teams.find((x) => x.id === id)?.name ?? t("noTeam");
  return (
    <section className="space-y-4 rounded-xl border border-brand/40 bg-brand/10 p-5" aria-labelledby="quick-results">
      <div className="space-y-1">
        <h2 id="quick-results" className="text-xl font-bold">{t("quickTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("quickHint", { season: monthLabel(season, lang) })}</p>
      </div>
      {teams.length === 0 ? (
        <p className="text-sm">
          {t("quickNoTeam")} <Link href="/pokemon-champions/constructeur" className="font-semibold text-brand-text hover:underline">{t("quickBuild")} →</Link>
        </p>
      ) : (
        <div className="space-y-3">
          <label className="block space-y-1 text-sm font-medium">
            {t("quickTeam")}
            <select value={chosen} onChange={(e) => setTeamId(e.target.value)} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-base">
              {teams.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => add(true)} className="btn-press h-14 rounded-xl bg-success text-lg font-bold text-background">{t("quickWin")}</button>
            <button type="button" onClick={() => add(false)} className="btn-press h-14 rounded-xl border border-danger/60 text-lg font-bold text-danger">{t("quickLoss")}</button>
          </div>
        </div>
      )}
      {records.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {records.map((r) => {
            const tm = teams.find((x) => x.id === r.teamId);
            return (
              <li key={r.teamId || "none"} className={cn("space-y-2 rounded-xl border border-border bg-card p-4", r.teamId === chosen && "border-brand/60")}>
                <span className="flex items-center gap-2">
                  <span className="flex">
                    {(tm?.sets ?? []).slice(0, 6).map((s) => {
                      const sp = speciesById(s.species);
                      return sp ? <MonSprite key={s.species} species={sp} size={28} /> : null;
                    })}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{teamName(r.teamId)}</span>
                </span>
                <Line r={r.season} lang={lang} label={t("quickThisSeason")} />
                <Line r={r.total} lang={lang} label={t("quickOverall")} />
                {r.bySeason.length > 1 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-brand-text">{t("quickBySeason")}</summary>
                    <div className="mt-1 space-y-0.5">
                      {r.bySeason.map((s) => (
                        <Line key={s.season} r={s.record} lang={lang} label={monthLabel(s.season, lang)} />
                      ))}
                    </div>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
