"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { pct, shortDate, type Lang } from "@/i18n/format";
import { speciesLoose, speciesName } from "../dex";
import type { PlayerSummary } from "../limitless/player";
import { MonSprite } from "./marks";

const KEY = "1diff:pokemon:limitless-name";
/** Not imported from the Limitless client: that file holds server-only cached functions. */
const LIMITLESS = "https://play.limitlesstcg.com";

/**
 * "My tournaments": the results of a Limitless player in the latest VGC tournaments, found by their username. The
 * name is kept in the browser so the list is there on the next visit. Nothing needs an account.
 */
export function LimitlessResults() {
  const t = useTranslations("PokemonPlayer");
  const lang = useLocale() as Lang;
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<"idle" | "none" | "error">("idle");
  const [summary, setSummary] = useState<PlayerSummary | null>(null);

  const load = async (who: string) => {
    if (who.trim().length < 2) return;
    setBusy(true);
    setState("idle");
    try {
      const res = await fetch(`/api/pokemon/limitless-player?name=${encodeURIComponent(who.trim())}`);
      if (res.status === 404) {
        setSummary(null);
        setState("none");
      } else if (!res.ok) throw new Error(String(res.status));
      else {
        setSummary(((await res.json()) as { summary: PlayerSummary }).summary);
        try {
          localStorage.setItem(KEY, who.trim());
        } catch {}
      }
    } catch {
      setState("error");
    }
    setBusy(false);
  };

  useEffect(() => {
    let saved = "";
    try {
      saved = localStorage.getItem(KEY) ?? "";
    } catch {}
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(saved);
      void load(saved);
    }
  }, []);

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
      <h2 className="text-xl font-bold">{t("limitlessTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("limitlessHint")}</p>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void load(name); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("limitlessPlaceholder")} aria-label={t("limitlessTitle")} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm sm:max-w-xs" />
        <button type="submit" disabled={busy || name.trim().length < 2} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand hover:opacity-90 disabled:opacity-50">{busy ? t("importReading") : t("limitlessFind")}</button>
      </form>
      {state === "none" && <p className="text-sm text-muted-foreground">{t("limitlessNone")}</p>}
      {state === "error" && <p role="alert" className="text-sm text-danger">{t("limitlessError")}</p>}
      {summary && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("limitlessSummary", { name: summary.found, n: summary.results.length, wins: summary.wins, losses: summary.losses, rate: pct(summary.winRate, lang, 0) })}</p>
          <ul className="space-y-1.5">
            {summary.results.slice(0, 20).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-background/50 px-3 py-2 text-sm">
                <span className="w-12 shrink-0 text-muted-foreground">{shortDate(r.date, lang)}</span>
                <a href={`${LIMITLESS}/tournament/${r.id}`} className="min-w-0 flex-1 basis-40 truncate font-semibold underline-offset-2 hover:underline">{r.name}</a>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">{r.placing ? t("limitlessPlace", { place: r.placing, of: r.players }) : "–"} · {r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ""}</span>
                <span className="flex">
                  {r.mons.slice(0, 6).map((m) => {
                    const sp = speciesLoose(m);
                    return sp ? <span key={m} title={speciesName(sp, lang)}><MonSprite species={sp} size={26} /></span> : null;
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
