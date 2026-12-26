"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "@/components/common/toaster";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { pct, type Lang } from "@/i18n/format";
import { speciesById } from "../dex";
import { exportTeam } from "../showdown";
import { CopyButton } from "@/components/common/copy-button";
import { KINDS, seasonAt, teamRecords, type Kind, type Tally } from "../records";
import { MonSprite } from "./marks";
import { newId, type Battle, type SavedTeam } from "./my-data";

/** "M-9" for a season of the game, the month ("December 2026") for a date after the last season we know. */
const seasonLabel = (season: string, lang: Lang) => (/^\d{4}-\d{2}$/.test(season) ? new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${season}-15T12:00:00Z`)) : season);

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
 * The player's profile: every saved team with its record this season, overall and season by season, and the three kinds
 * of result kept apart (ranked games played in the game and entered by hand, training against the site, duels against
 * other 1DIFF players). Ranked results are entered in one tap: pick a team, press Win or Loss.
 */
export function ProfileHub({ teams, battles, onAdd, onTeams, kind, onKind }: { kind: Kind; onKind: (k: Kind) => void; teams: SavedTeam[]; battles: Battle[]; onAdd: (b: Battle) => void; onTeams: (fn: (cur: SavedTeam[]) => SavedTeam[]) => void }) {
  const t = useTranslations("PokemonPlayer");
  const lang = useLocale() as Lang;
  const [teamId, setTeamId] = useState("");
  const [renaming, setRenaming] = useState("");
  const [newName, setNewName] = useState("");
  const [askDelete, setAskDelete] = useState("");
  const season = seasonAt(new Date().toISOString());
  const chosen = teams.some((x) => x.id === teamId) ? teamId : (teams[0]?.id ?? "");
  const records = useMemo(() => teamRecords(battles, season, kind), [battles, season, kind]);
  const add = (win: boolean) => {
    onAdd({ id: newId(), at: new Date().toISOString(), mode: "double", win, teamId: chosen, picks: [], lead: [], opp: [], oppLead: [], oppName: "", timeline: [], lesson: "", ranked: true });
    toast(win ? t("addedWin") : t("addedLoss"));
  };
  const teamName = (id: string) => teams.find((x) => x.id === id)?.name ?? t("noTeam");
  // Every saved team is listed, even before its first game; games without a team come last.
  const rows = [
    ...teams.map((tm) => records.find((r) => r.teamId === tm.id) ?? { teamId: tm.id, season: EMPTY, total: EMPTY, bySeason: [] }),
    ...records.filter((r) => !teams.some((tm) => tm.id === r.teamId)),
  ];
  const all = records.reduce((n, r) => n + r.total.games, 0);
  return (
    <section className="space-y-4" aria-labelledby="profile-records">
      <div className="space-y-1">
        <h2 id="profile-records" className="text-2xl font-bold">{t("profileTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("profileHint", { season: seasonLabel(season, lang) })}</p>
      </div>

      <div role="tablist" aria-label={t("profileTitle")} className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1">
        {KINDS.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => onKind(k)} className={cn("min-h-11 rounded-lg px-1 text-sm font-semibold leading-tight", kind === k ? "bg-brand text-on-brand" : "text-muted-foreground hover:bg-muted")}>
            {t(`kind.${k}`)}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{t(`kindHint.${kind}`)}</p>

      {kind === "ranked" && (
        <div className="space-y-3 rounded-xl border border-brand/40 bg-brand/10 p-4">
          <h3 className="font-bold">{t("quickTitle")}</h3>
          {teams.length === 0 ? (
            <p className="text-sm">
              {t("quickNoTeam")} <Link href="/pokemon-champions/constructeur" className="font-semibold text-brand-text hover:underline">{t("quickBuild")} →</Link>
            </p>
          ) : (
            <>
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
            </>
          )}
        </div>
      )}
      {kind !== "ranked" && all === 0 && (
        <p className="text-sm">
          <Link href="/pokemon-champions/combat" className="font-semibold text-brand-text hover:underline">{t(`kindGo.${kind}`)} →</Link>
        </p>
      )}

      {rows.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => {
            const tm = teams.find((x) => x.id === r.teamId);
            return (
              <li key={r.teamId || "none"} className="space-y-2 rounded-xl border border-border bg-card p-4">
                <span className="flex items-center gap-2">
                  <span className="flex">
                    {(tm?.sets ?? []).slice(0, 6).map((s) => {
                      const sp = speciesById(s.species);
                      return sp ? <MonSprite key={s.species} species={sp} size={28} /> : null;
                    })}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{teamName(r.teamId)}</span>
                </span>
                {tm && kind === "ranked" && (
                  <div className="flex flex-wrap items-center gap-2">
                    {renaming === tm.id ? (
                      <>
                        <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={50} aria-label={t("teamRename")} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-base" />
                        <button type="button" className="btn-press h-10 rounded-lg bg-brand px-3 text-sm font-semibold text-on-brand" onClick={() => { const label = newName.trim(); if (label) onTeams((cur) => cur.map((x) => (x.id === tm.id ? { ...x, name: label.slice(0, 50), at: new Date().toISOString() } : x))); setRenaming(""); }}>{t("teamSave")}</button>
                      </>
                    ) : (
                      <>
                        <button type="button" className={act} onClick={() => { setRenaming(tm.id); setNewName(tm.name); }}>{t("teamRename")}</button>
                        <CopyButton text={exportTeam(tm.sets)} label={t("teamCopy")} done={t("teamCopied")} className={act} />
                        <Link href="/pokemon-champions/constructeur#mes-equipes" className={act}>{t("teamEdit")}</Link>
                        <button
                          type="button"
                          className={cn(act, askDelete === tm.id ? "border-danger bg-danger/10 text-danger" : "text-muted-foreground")}
                          onClick={() => {
                            if (askDelete !== tm.id) return setAskDelete(tm.id);
                            onTeams((cur) => cur.filter((x) => x.id !== tm.id));
                            setAskDelete("");
                            toast(t("teamDeleted"));
                          }}
                        >
                          {askDelete === tm.id ? t("teamDeleteSure") : t("teamDelete")}
                        </button>
                      </>
                    )}
                  </div>
                )}
                {r.total.games === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("noGameYet")}</p>
                ) : (
                  <>
                    <Line r={r.season} lang={lang} label={t("quickThisSeason")} />
                    <Line r={r.total} lang={lang} label={t("quickOverall")} />
                    {r.bySeason.length > 0 && (
                      <details className="text-sm">
                        <summary className="cursor-pointer py-1 text-brand-text">{t("quickBySeason")}</summary>
                        <div className="mt-1 space-y-0.5">
                          {r.bySeason.map((s) => (
                            <Line key={s.season} r={s.record} lang={lang} label={seasonLabel(s.season, lang)} />
                          ))}
                        </div>
                      </details>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-sm">
        <Link href="/pokemon-champions/constructeur#mes-equipes" className="font-semibold text-brand-text hover:underline">{t("manageTeams")} →</Link>
      </p>
    </section>
  );
}

const act = "inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted";
const EMPTY: Tally = { wins: 0, losses: 0, games: 0, rate: 0 };
