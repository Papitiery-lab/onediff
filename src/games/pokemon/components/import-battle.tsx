"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";
import { battleFromLog, parseLog, replayId, type ParsedLog } from "../arena/import-log";
import { newId, type Battle } from "./my-data";

/**
 * Imports a battle played on Pokémon Showdown (replay link or pasted log) into the player's results, with the same
 * review and tips as a battle played here. Everything happens in the browser: the text is not sent to 1DIFF.
 */
export function ImportBattle({ onAdd }: { onAdd: (b: Battle) => void }) {
  const t = useTranslations("PokemonPlayer");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [log, setLog] = useState<ParsedLog | null>(null);
  const [me, setMe] = useState<0 | 1>(0);

  const read = async () => {
    setError("");
    setLog(null);
    let raw = text.trim();
    const id = replayId(raw);
    if (id) {
      setBusy(true);
      try {
        const res = await fetch(`https://replay.pokemonshowdown.com/${id}.log`);
        if (!res.ok) throw new Error(String(res.status));
        raw = await res.text();
      } catch {
        setError(t("importFetchError"));
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    const parsed = parseLog(raw);
    if (!parsed) {
      setError(t("importError"));
      return;
    }
    setLog(parsed);
    setMe(0);
  };

  const add = () => {
    if (!log) return;
    onAdd(battleFromLog(log, me, newId(), new Date().toISOString()).battle);
    toast(t("importDone"));
    setText("");
    setLog(null);
  };

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
      <h2 className="text-xl font-bold">{t("importTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("importHint")}</p>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setLog(null);
          setError("");
        }}
        rows={3}
        placeholder={t("importPlaceholder")}
        aria-label={t("importTitle")}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!text.trim() || busy} onClick={read} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand hover:opacity-90 disabled:opacity-50">
          {busy ? t("importReading") : t("importRead")}
        </button>
        {log && (
          <>
            <div role="group" aria-label={t("importWho")} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{t("importWho")}</span>
              <span className="flex rounded-lg border border-border p-0.5">
                {log.players.map((name, i) => (
                  <button key={i} type="button" aria-pressed={me === i} onClick={() => setMe(i as 0 | 1)} className={cn("max-w-40 truncate rounded-md px-3 py-1 text-sm font-semibold transition-colors", me === i ? "bg-brand text-on-brand" : "text-muted-foreground hover:text-foreground")}>
                    {name}
                  </button>
                ))}
              </span>
            </div>
            <button type="button" onClick={add} className="rounded-lg border border-brand px-4 py-2 text-sm font-semibold text-brand-text hover:bg-brand/10">
              {t("importAdd")}
            </button>
          </>
        )}
      </div>
      {log && <p className="text-xs text-muted-foreground">{t("importSummary", { mode: log.doubles ? t("double") : t("solo"), winner: log.winner || "–", turns: log.lines.filter((l) => l.startsWith("|turn|")).length })}</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
}
