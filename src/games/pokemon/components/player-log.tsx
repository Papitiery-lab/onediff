"use client";

import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LocalCombobox, type ComboOption } from "@/components/common/local-combobox";
import { toast } from "@/components/common/toaster";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { pct, shortDate, type Lang } from "@/i18n/format";
import { moveName, speciesById, SPECIES, speciesName } from "../dex";
import { MonSprite } from "./marks";
import { reviewPoints, type Review } from "../arena/review";
import { recurringTips } from "../arena/import-log";
import { ImportBattle } from "./import-battle";
import { ProfileHub } from "./quick-results";
import { LimitlessResults } from "./limitless-results";
import { MODE_PICKS, newId, useBattles, useTeams, type Battle, type Mode } from "./my-data";
import { kindOf, type Kind } from "../records";

const winRate = (list: Battle[]) => (list.length ? (list.filter((e) => e.win).length / list.length) * 100 : 0);
const inputCls = "h-10 rounded-lg border border-border bg-background px-3 text-sm";

/** Win rate of the battles grouped by a Pokémon of each battle (the opponent's, or the one sent first). */
function groupBy(list: Battle[], keys: (b: Battle) => string[]) {
  const m = new Map<string, Battle[]>();
  for (const b of list) for (const k of new Set(keys(b))) m.set(k, [...(m.get(k) ?? []), b]);
  return [...m.entries()].map(([id, v]) => ({ id, n: v.length, rate: winRate(v) }));
}

function Chip({ id, on, onClick, label, lang }: { id: string; on?: boolean; onClick?: () => void; label?: string; lang: Lang }) {
  const sp = speciesById(id);
  if (!sp) return null;
  return (
    <button type="button" onClick={onClick} aria-pressed={on} title={label} className={cn("flex items-center gap-1 rounded-full border py-0.5 pr-2.5 pl-1 text-sm transition-colors", on ? "border-info bg-info/15" : "border-border hover:border-info/50")}>
      <MonSprite species={sp} size={28} /> {speciesName(sp, lang)}
    </button>
  );
}

/**
 * The player's log without an account: saved teams, then each battle with the team used, the Pokémon brought and
 * sent first, the opponent's team and lead, what happened and what to do better. Pokémon Champions has no public
 * history for a Nintendo account, so every result is entered here and stays in the browser.
 */
export function PlayerLog({ refTeams = [] }: { refTeams?: { name: string; species: string[] }[] }) {
  const t = useTranslations("PokemonPlayer");
  const lang = useLocale() as Lang;
  const [battles, updateBattles] = useBattles();
  const [teams, updateTeams] = useTeams();

  const [mode, setMode] = useState<Mode>("solo");
  const [teamId, setTeamId] = useState("");
  const [picks, setPicks] = useState<string[]>([]);
  const [lead, setLead] = useState<string[]>([]);
  const [opp, setOpp] = useState<string[]>([]);
  const [oppLead, setOppLead] = useState<string[]>([]);
  const [oppName, setOppName] = useState("");
  const [timeline, setTimeline] = useState("");
  const [lesson, setLesson] = useState("");

  const limits = MODE_PICKS[mode];
  const team = teams.find((x) => x.id === teamId);
  const teamMons = team?.sets.map((s) => s.species) ?? [];
  const options = useMemo<ComboOption[]>(() => SPECIES.map((s) => ({ value: s.id, label: speciesName(s, lang), aliases: [s.name, s.fr] })), [lang]);
  const refOptions = useMemo<ComboOption[]>(() => refTeams.map((r, i) => ({ value: String(i), label: r.name })), [refTeams]);
  const toggle = (list: string[], id: string, max: number) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < max ? [...list, id] : [...list.slice(1), id]);

  const reset = () => {
    setPicks([]);
    setLead([]);
    setOpp([]);
    setOppLead([]);
    setOppName("");
    setTimeline("");
    setLesson("");
  };
  const add = (win: boolean) => {
    // Brought Pokémon not picked yet: the ones sent first are brought by definition.
    const brought = [...new Set([...picks, ...lead])];
    updateBattles((cur) => [
      { id: newId(), at: new Date().toISOString(), mode, win, teamId, picks: brought, lead, opp, oppLead: oppLead.filter((x) => opp.includes(x)), oppName: oppName.trim(), timeline: timeline.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 60), lesson: lesson.trim().slice(0, 600) },
      ...cur,
    ]);
    reset();
    toast(win ? t("addedWin") : t("addedLoss"));
  };

  // Ranked, training and duels are three separate records: every figure below follows the tab chosen in the profile.
  const [kind, setKind] = useState<Kind>("ranked");
  const shown = battles.filter((b) => kindOf(b) === kind);
  const hasSolo = shown.some((b) => b.mode === "solo");
  const last10 = shown.slice(0, 10);
  const recurring = recurringTips(shown.slice(0, 10));
  const vsOpp = groupBy(shown, (b) => b.opp).filter((x) => x.n >= 2).sort((a, b) => a.rate - b.rate || b.n - a.n);
  const myLeads = groupBy(shown, (b) => b.lead).filter((x) => x.n >= 2).sort((a, b) => b.rate - a.rate || b.n - a.n);
  const oppLeads = groupBy(shown, (b) => b.oppLead).filter((x) => x.n >= 2).sort((a, b) => a.rate - b.rate || b.n - a.n);
  const byTeam = teams.map((tm) => ({ tm, list: shown.filter((b) => b.teamId === tm.id) })).filter((x) => x.list.length);
  const trouble = vsOpp.filter((x) => x.rate < 50).slice(0, 3);
  const bestLead = myLeads[0];

  return (
    <div className="space-y-8">
      <ProfileHub kind={kind} onKind={setKind} teams={teams} battles={battles} onAdd={(b) => updateBattles((cur) => [b, ...cur])} onTeams={updateTeams} />

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {[
          [t("games"), String(shown.length)],
          [t("winRate"), shown.length ? pct(winRate(shown), lang, 0) : "–"],
          [t("last10"), last10.length ? pct(winRate(last10), lang, 0) : "–"],
          ...(hasSolo ? [[t("solo"), pct(winRate(shown.filter((b) => b.mode === "solo")), lang, 0)]] : []),
        ].map(([label, v]) => (
          <div key={label} className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="font-mono text-2xl font-bold tabular-nums">{v}</p>
          </div>
        ))}
      </section>

      {kind === "training" && (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand/40 bg-brand/10 px-5 py-4">
        <div className="space-y-0.5">
          <p className="font-semibold">{t("trainCta")}</p>
          <p className="text-sm text-muted-foreground">{t("trainCtaHint")}</p>
        </div>
        <Link href="/pokemon-champions/combat" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand hover:opacity-90">{t("trainCta")}</Link>
      </div>
      )}

      {kind === "ranked" && (
        <>
          <LimitlessResults />
          <ImportBattle onAdd={(b) => updateBattles((cur) => [b, ...cur])} />
        </>
      )}

      {recurring.length > 0 && (
        <section className="space-y-2 rounded-xl border border-info/40 bg-info/10 p-5">
          <h2 className="text-xl font-bold">{t("recurringTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("recurringHint")}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {recurring.map((r) => {
              const sp = (id?: string) => { const x = id ? speciesById(id) : undefined; return x ? speciesName(x, lang) : (id ?? ""); };
              return <li key={`${r.kind}:${r.mon}:${r.foe}`}>{(t as unknown as (k: string, v: Record<string, string | number>) => string)(`recurring.${r.kind}`, { n: r.count, mon: sp(r.mon), foe: sp(r.foe) })}</li>;
            })}
          </ul>
        </section>
      )}

      {kind === "ranked" && (
      <section className="space-y-5 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">{t("addGame")}</h2>

        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label={t("mode")} className="flex rounded-lg border border-border p-0.5">
            {(["solo", "double"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setPicks((p) => p.slice(0, MODE_PICKS[m].picks)); setLead((l) => l.slice(0, MODE_PICKS[m].lead)); setOppLead((l) => l.slice(0, MODE_PICKS[m].lead)); }} className={cn("rounded-md px-4 py-1.5 text-sm font-semibold transition-colors", mode === m ? "bg-brand text-on-brand" : "text-muted-foreground hover:text-foreground")}>
                {t(m)}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t(`${mode}Hint`)}</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("myTeam")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <select value={teamId} onChange={(e) => { setTeamId(e.target.value); setPicks([]); setLead([]); }} className={cn(inputCls, "min-w-56")} aria-label={t("myTeam")}>
              <option value="">{t("noTeam")}</option>
              {teams.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <Link href="/pokemon-champions/constructeur" className="text-sm font-medium text-brand-text hover:underline">{t("buildTeam")}</Link>
          </div>
          {teamMons.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">{t("pickHint", { n: limits.picks })} ({picks.length}/{limits.picks})</p>
              <div className="flex flex-wrap gap-2">
                {teamMons.map((id) => <Chip key={id} id={id} lang={lang} on={picks.includes(id)} onClick={() => { setPicks(toggle(picks, id, limits.picks)); if (picks.includes(id)) setLead(lead.filter((x) => x !== id)); }} />)}
              </div>
              {picks.length > 0 && (
                <>
                  <p className="text-xs text-muted-foreground">{t("leadHint", { n: limits.lead })}</p>
                  <div className="flex flex-wrap gap-2">
                    {picks.map((id) => <Chip key={id} id={id} lang={lang} on={lead.includes(id)} onClick={() => setLead(toggle(lead, id, limits.lead))} />)}
                  </div>
                </>
              )}
            </div>
          )}
          {!team && (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">{t("noTeamHint")}</p>
              <div className="flex flex-wrap items-center gap-2">
                {lead.map((id) => <Chip key={id} id={id} on lang={lang} onClick={() => setLead(lead.filter((x) => x !== id))} />)}
                {lead.length < limits.lead && <LocalCombobox key={lead.length} inputClassName={inputCls} options={options.filter((o) => !lead.includes(o.value))} label={t("yourLead")} placeholder={t("yourLead")} onPick={(o) => setLead([...lead, o.value])} className="min-w-56 flex-1 sm:max-w-xs" />}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("oppTeam")}</p>
          {refOptions.length > 0 && (
            <LocalCombobox key={`ref${opp.join()}`} inputClassName={inputCls} options={refOptions} label={t("oppFromRef")} placeholder={t("oppFromRef")} className="max-w-md" onPick={(o) => { const r = refTeams[Number(o.value)]; if (!r) return; setOpp(r.species.slice(0, 6)); setOppLead([]); if (!oppName.trim()) setOppName(r.name.slice(0, 40)); }} />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {opp.map((id) => <Chip key={id} id={id} lang={lang} on={oppLead.includes(id)} label={t("oppLeadTap")} onClick={() => setOppLead(toggle(oppLead, id, limits.lead))} />)}
            {opp.length < 6 && <LocalCombobox key={opp.length} inputClassName={inputCls} options={options.filter((o) => !opp.includes(o.value))} label={t("oppAdd")} placeholder={t("oppAdd")} onPick={(o) => setOpp([...opp, o.value])} className="min-w-56 flex-1 sm:max-w-xs" />}
          </div>
          {opp.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {t("oppLeadTap")} · <button type="button" className="underline underline-offset-2 hover:text-danger" onClick={() => { setOpp([]); setOppLead([]); }}>{t("clearOpp")}</button>
            </p>
          )}
          <input value={oppName} onChange={(e) => setOppName(e.target.value)} maxLength={40} placeholder={t("opponent")} aria-label={t("opponent")} className={cn(inputCls, "w-full sm:max-w-xs")} />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-semibold">{t("timeline")}</span>
            <textarea value={timeline} onChange={(e) => setTimeline(e.target.value)} rows={5} placeholder={t("timelineHint")} className="w-full rounded-lg border border-border bg-background p-2 text-sm" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-semibold">{t("lesson")}</span>
            <textarea value={lesson} onChange={(e) => setLesson(e.target.value)} rows={5} placeholder={t("lessonHint")} className="w-full rounded-lg border border-border bg-background p-2 text-sm" />
          </label>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => add(true)} className="btn-press h-10 rounded-lg bg-success px-5 text-sm font-semibold text-white dark:text-[#120904]">{t("win")}</button>
          <button type="button" onClick={() => add(false)} className="h-10 rounded-lg border border-danger/60 px-5 text-sm font-semibold text-danger hover:bg-danger/10">{t("loss")}</button>
        </div>
      </section>
      )}

      {shown.length >= 3 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{t("analysis")}</h2>
          <ul className="space-y-1.5 text-sm">
            {trouble.length > 0 && (
              <li className="rounded-lg border border-border bg-card px-3 py-2">
                {t("troubleLine")} {trouble.map((x) => { const sp = speciesById(x.id); return sp ? `${speciesName(sp, lang)} (${pct(x.rate, lang, 0)}, ${x.n})` : ""; }).filter(Boolean).join(", ")}.
              </li>
            )}
            {bestLead && (
              <li className="rounded-lg border border-border bg-card px-3 py-2">
                {t("bestLeadLine", { name: speciesName(speciesById(bestLead.id)!, lang), rate: pct(bestLead.rate, lang, 0), n: bestLead.n })}
              </li>
            )}
            {trouble.length === 0 && !bestLead && <li className="text-muted-foreground">{t("moreData")}</li>}
          </ul>
          <div className="grid gap-4 lg:grid-cols-3">
            {[
              [t("vsOpp"), vsOpp],
              [t("byLead"), myLeads],
              [t("vsOppLead"), oppLeads],
            ].map(([title, rows]) => (
              <div key={title as string} className="space-y-2">
                <h3 className="text-sm font-semibold">{title as string}</h3>
                {(rows as typeof vsOpp).length === 0 ? <p className="text-xs text-muted-foreground">{t("moreData")}</p> : (
                  <ul className="space-y-1.5">
                    {(rows as typeof vsOpp).slice(0, 6).map((x) => {
                      const sp = speciesById(x.id);
                      return sp ? (
                        <li key={x.id} className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1">
                          <MonSprite species={sp} size={32} />
                          <span className="min-w-0 flex-1 truncate text-sm">{speciesName(sp, lang)}</span>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">{t("nGames", { n: x.n })}</span>
                          <span className={cn("w-12 text-right font-mono text-sm font-bold tabular-nums", x.rate >= 50 ? "text-success" : "text-danger")}>{pct(x.rate, lang, 0)}</span>
                        </li>
                      ) : null;
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
          {byTeam.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">{t("byTeam")}</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {byTeam.map(({ tm, list }) => (
                  <li key={tm.id} className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{tm.name}</span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{t("nGames", { n: list.length })}</span>
                    <span className="font-mono text-lg font-bold tabular-nums">{pct(winRate(list), lang, 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{t("history")}</h2>
        {shown.length === 0 ? (
          <p className="text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="space-y-1.5">
            {shown.slice(0, 80).map((e) => {
              const tm = teams.find((x) => x.id === e.teamId);
              return (
                <li key={e.id} className="rounded-lg border border-border bg-card text-sm">
                  <details>
                    <summary className="flex cursor-pointer items-center gap-3 px-3 py-2">
                      <span className={cn("w-16 shrink-0 rounded-md px-2 py-0.5 text-center text-xs font-bold", e.win ? "bg-success/20 text-success" : "bg-danger/15 text-danger")}>{e.win ? t("win") : t("loss")}</span>
                      <span className="w-12 shrink-0 text-muted-foreground">{shortDate(e.at, lang)}</span>
                      <span className="hidden shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs sm:inline">{t(e.mode)}</span>
                      <span className="flex shrink-0 items-center">{e.lead.map((id) => { const s = speciesById(id); return s ? <MonSprite key={id} species={s} size={28} /> : null; })}</span>
                      <span className="text-muted-foreground">{t("vs")}</span>
                      <span className="flex min-w-0 flex-1 items-center overflow-hidden">{(e.oppLead.length ? e.oppLead : e.opp.slice(0, 2)).map((id) => { const s = speciesById(id); return s ? <MonSprite key={id} species={s} size={28} /> : null; })}<span className="ml-2 truncate text-muted-foreground">{e.oppName}</span>{e.training && <span className="ml-2 shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand-text">{t("training")}</span>}</span>
                    </summary>
                    <div className="space-y-3 border-t border-border px-3 py-3">
                      {tm && <p className="text-xs text-muted-foreground">{t("withTeam", { name: tm.name })}</p>}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase">{t("brought")}</p>
                          <div className="flex flex-wrap">{e.picks.map((id) => { const s = speciesById(id); return s ? <MonSprite key={id} species={s} size={36} /> : null; })}</div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase">{t("oppTeam")}</p>
                          <div className="flex flex-wrap">{e.opp.map((id) => { const s = speciesById(id); return s ? <Link key={id} href={`/pokemon-champions/simulateur?a=${e.lead[0] ?? e.picks[0] ?? ""}&b=${id}`} title={t("simulateVs")}><MonSprite species={s} size={36} /></Link> : null; })}</div>
                        </div>
                      </div>
                      {e.timeline.length > 0 && (
                        <ol className="list-decimal space-y-0.5 pl-5 text-muted-foreground">{e.timeline.map((l, i) => <li key={i}>{l}</li>)}</ol>
                      )}
                      {e.lesson && <p className="rounded-md bg-muted/60 px-3 py-2"><span className="font-semibold">{t("lesson")} : </span>{e.lesson}</p>}
                      {e.review && <BattleReview review={e.review} />}
                      <button type="button" onClick={() => { updateBattles((cur) => cur.filter((x) => x.id !== e.id)); toast(t("removed")); }} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-danger">
                        <Trash2 className="size-3.5" aria-hidden /> {t("remove")}
                      </button>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/** What went well and what to work on in a training battle, read from its log. */
function BattleReview({ review }: { review: Review }) {
  const t = useTranslations("PokemonPlayer");
  const lang = useLocale() as Lang;
  const { good, work } = reviewPoints(review);
  const say = (k: string, v?: Record<string, number>) => t(`review.${k}` as "review.kos", v as { n: number; of: number });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1 rounded-md border border-success/30 bg-success/10 px-3 py-2">
        <p className="text-xs font-semibold text-success uppercase">{t("review.goodTitle")}</p>
        <ul className="list-disc space-y-0.5 pl-4">{good.map((p) => <li key={p.key}>{say(p.key, p.values)}</li>)}</ul>
      </div>
      <div className="space-y-1 rounded-md border border-warning/40 bg-warning/10 px-3 py-2">
        <p className="text-xs font-semibold text-warning uppercase">{t("review.workTitle")}</p>
        <ul className="list-disc space-y-0.5 pl-4">{work.map((p) => <li key={p.key}>{say(p.key, p.values)}</li>)}</ul>
      </div>
      {review.tips && review.tips.length > 0 && (
        <div className="space-y-1 rounded-md border border-info/40 bg-info/10 px-3 py-2 sm:col-span-2">
          <p className="text-xs font-semibold text-info uppercase">{t("review.tipsTitle")}</p>
          <ul className="list-disc space-y-1 pl-4">
            {review.tips.map((tip, i) => {
              const sp = (id?: string) => { const x = id ? speciesById(id) : undefined; return x ? speciesName(x, lang) : (id ?? ""); };
              const values = { turn: tip.turn, mon: sp(tip.mon), foe: sp(tip.foe), move: tip.move ? moveName(tip.move, lang) : "", better: tip.better ? moveName(tip.better, lang) : "" };
              const key = `review.tip.${tip.kind}${(tip.kind === "immune" || tip.kind === "resisted" || tip.kind === "anticipate") && tip.better ? "Better" : ""}`;
              return <li key={i}>{(t as unknown as (k: string, v: Record<string, string | number>) => string)(key, values)}</li>;
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
