"use client";

import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/common/toaster";
import { LocalCombobox, type ComboOption } from "@/components/common/local-combobox";
import { cn } from "@/lib/utils";
import { pct, shortDate, type Lang } from "@/i18n/format";
import { speciesById, SPECIES, speciesName } from "../dex";
import { MonSprite } from "./marks";

const KEY = "1diff:pokemon:results";
type Entry = { id: string; at: string; win: boolean; lead: string[]; opponent: string; note: string };

const winRate = (list: Entry[]) => (list.length ? (list.filter((e) => e.win).length / list.length) * 100 : 0);

/**
 * A player log without an account: Pokémon Champions has no public API for match history, so the player enters
 * each result (win or loss, the two leads, the opponent). Everything stays in the browser.
 */
export function PlayerLog() {
  const t = useTranslations("PokemonPlayer");
  const lang = useLocale() as Lang;
  const [list, setList] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [lead, setLead] = useState<string[]>([]);
  const [opponent, setOpponent] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setList((JSON.parse(localStorage.getItem(KEY) ?? "[]") as Entry[]).filter((e) => e && typeof e.win === "boolean"));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(list.slice(0, 500)));
  }, [list, ready]);

  const options = useMemo<ComboOption[]>(() => SPECIES.filter((s) => !s.mega).map((s) => ({ value: s.id, label: speciesName(s, lang), aliases: [s.name, s.fr] })), [lang]);
  const add = (win: boolean) => {
    setList((l) => [{ id: crypto.randomUUID(), at: new Date().toISOString(), win, lead, opponent: opponent.trim(), note: note.trim() }, ...l]);
    setLead([]);
    setOpponent("");
    setNote("");
    toast(win ? t("addedWin") : t("addedLoss"));
  };

  const byMon = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of list) for (const id of e.lead) m.set(id, [...(m.get(id) ?? []), e]);
    return [...m.entries()].filter(([, v]) => v.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 8);
  }, [list]);
  const last10 = list.slice(0, 10);

  return (
    <div className="space-y-8">
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          [t("games"), String(list.length)],
          [t("winRate"), list.length ? pct(winRate(list), lang, 0) : "–"],
          [t("last10"), last10.length ? pct(winRate(last10), lang, 0) : "–"],
        ].map(([label, v]) => (
          <div key={label} className="rounded-xl border border-border bg-card px-5 py-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="font-mono text-3xl font-bold tabular-nums">{v}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">{t("addGame")}</h2>
        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("yourLead")}</p>
          <div className="flex flex-wrap items-center gap-2">
            {lead.map((id) => {
              const s = speciesById(id);
              return s ? (
                <button key={id} type="button" onClick={() => setLead(lead.filter((x) => x !== id))} className="flex items-center gap-1 rounded-full border border-border py-0.5 pr-2.5 pl-1 text-sm hover:border-danger/60" title={t("remove")}>
                  <MonSprite species={s} size={28} /> {speciesName(s, lang)} ×
                </button>
              ) : null;
            })}
            {lead.length < 4 && <LocalCombobox inputClassName="h-10 rounded-lg border border-border bg-background px-3 text-sm" key={lead.length} options={options.filter((o) => !lead.includes(o.value))} label={t("yourLead")} placeholder={t("pickPokemon")} onPick={(o) => setLead([...lead, o.value])} className="min-w-56 flex-1 sm:max-w-xs" />}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={opponent} onChange={(e) => setOpponent(e.target.value)} maxLength={40} placeholder={t("opponent")} aria-label={t("opponent")} className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder={t("note")} aria-label={t("note")} className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => add(true)} className="btn-press h-10 rounded-lg bg-success px-5 text-sm font-semibold text-[#120904]">{t("win")}</button>
          <button type="button" onClick={() => add(false)} className="h-10 rounded-lg border border-danger/60 px-5 text-sm font-semibold text-danger hover:bg-danger/10">{t("loss")}</button>
        </div>
      </section>

      {byMon.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{t("byLead")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {byMon.map(([id, v]) => {
              const s = speciesById(id);
              return s ? (
                <li key={id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2">
                  <MonSprite species={s} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{speciesName(s, lang)}</span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{t("nGames", { n: v.length })}</span>
                  </span>
                  <span className="font-mono text-lg font-bold tabular-nums">{pct(winRate(v), lang, 0)}</span>
                </li>
              ) : null;
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{t("history")}</h2>
        {list.length === 0 ? (
          <p className="text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="space-y-1.5">
            {list.slice(0, 60).map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm">
                <span className={cn("w-16 shrink-0 rounded-md px-2 py-0.5 text-center text-xs font-bold", e.win ? "bg-success/20 text-success" : "bg-danger/15 text-danger")}>{e.win ? t("win") : t("loss")}</span>
                <span className="w-12 shrink-0 text-muted-foreground">{shortDate(e.at, lang)}</span>
                <span className="flex shrink-0 items-center">{e.lead.map((id) => { const s = speciesById(id); return s ? <MonSprite key={id} species={s} size={28} /> : null; })}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{[e.opponent && `vs ${e.opponent}`, e.note].filter(Boolean).join(" · ")}</span>
                <button type="button" onClick={() => { setList(list.filter((x) => x.id !== e.id)); toast(t("removed")); }} aria-label={t("remove")} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-danger">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
