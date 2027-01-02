"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImageUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { alreadyIn, draftOf, sameFight, likelyMe, reportOf, whenOf, type Draft } from "../capture/draft";
import type { Report } from "../capture/read";
import type { ClassOpt } from "./ui";
import type { Fight, Split } from "../fights";
import { SourceLine } from "./fight-sources";

/** « 8:23 ». */
export const clockText = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
/** A capture in the form. From the « Summary » tab, `report` lets the player say which one they are; no draft until they did. */
export type Shot = { draft: Draft | null; at: string; report?: Report; me?: number };
type Trouble = "capNone" | "capSmall" | "capWatched" | "capTwice" | "capBad";
/** A fight already in the log, whose capture tells more: where the damage comes from. */
type More = { id: string; split: Split };
const MAX_BYTES = 30_000_000;

/** The pixels of a picture, on this device. */
async function pixels(file: Blob) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    if (!c) throw new Error("no canvas");
    c.drawImage(bitmap, 0, 0);
    return c.getImageData(0, 0, canvas.width, canvas.height);
  } finally { bitmap.close(); }
}

/** Fills the form from captures of the end screen: picked, pasted or dropped, one after the other. Nothing leaves the device. */
export function CaptureBox({ fights, shot, mine, ally, classes, onFill, onMore, quiet, asked = true }: { fights: Fight[]; /** The capture in the form, waiting to be confirmed. */ shot: Shot | null; /** Class and teammates in the form, kept from the last fight. */ mine: string; ally: string[]; classes: ClassOpt[]; onFill: (next: Shot | null) => void; onMore?: (id: string, split: Split) => void; /** The result is still to be tapped: off when a fight is corrected, its result is already there. */ asked?: boolean; /** Another box is open: what is pasted goes there. */ quiet?: boolean }) {
  const t = useTranslations("Dofus");
  const [queue, setQueue] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [more, setMore] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const reading = useRef(false);

  const add = (files: Iterable<File>) => {
    const l = [...files].filter((f) => f.type.startsWith("image/") || !f.type);
    if (l.length) { setTrouble(null); setMore(false); setQueue((q) => [...q, ...l].slice(0, 30)); }
  };
  useEffect(() => {
    if (quiet) return;
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (!files.length) return;
      e.preventDefault();
      add(files);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [quiet]);

  // The next capture waits until the one in the form is saved or taken off.
  useEffect(() => {
    if (shot || reading.current || !queue.length) return;
    const file = queue[0];
    reading.current = true;
    const read = async (): Promise<Trouble | Shot | More> => {
      if (file.size > MAX_BYTES) return "capBad";
      let image: ImageData;
      try { image = await pixels(file); } catch { return "capBad"; }
      const [{ readReport, readSummary }, { HEADS, MARKS }] = await Promise.all([import("../capture/read"), import("../capture/data")]);
      const r = readReport(image, HEADS, MARKS);
      if (r === "small") return "capSmall";
      const at = whenOf(file.lastModified, Date.now());
      if (!r) {
        // The game sometimes leaves the statistics empty: the other tab still says who won and with which classes.
        const s = readSummary(image, HEADS, MARKS);
        if (!s) return "capNone";
        if (s === "small") return "capSmall";
        const report = reportOf(s), me = likelyMe(report, mine, ally), draft = draftOf(report, me);
        if (alreadyIn(fights, { ...(s.secs ? { secs: s.secs } : {}), ...(s.turns ? { turns: s.turns } : {}) })) return "capTwice";
        return { draft, at, report, me };
      }
      const draft = draftOf(r);
      if (!draft) return "capWatched";
      const old = sameFight(fights, draft.facts), { split } = draft.facts;
      if (!old) return { draft, at };
      return onMore && split && !old.facts?.split && old.mine === draft.mine ? { id: old.id, split } : "capTwice";
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBusy(true);
    read().catch((): Trouble => "capBad").then((r) => {
      reading.current = false;
      setBusy(false);
      if (typeof r === "string") setTrouble(r);
      else if ("id" in r) { setTrouble(null); setMore(true); onMore?.(r.id, r.split); }
      else { setTrouble(null); onFill(r); }
      setQueue((q) => q.slice(1));
    });
  }, [queue, shot, fights, mine, ally, onFill, onMore]);

  const d = shot?.draft;
  const unsure = d && !d.missing && [d.mine, ...d.ally, ...d.opp].includes("");
  const report = shot?.report;
  const choose = (me: number) => {
    const draft = report && draftOf(report, me);
    if (shot && draft) onFill({ ...shot, me, draft });
  };
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
      className={cn("space-y-2 rounded-lg border p-3", shot ? "border-info bg-info/10" : "border-dashed border-border", over && "border-info bg-info/15")}>
      {shot ? (
        <div className="space-y-1.5 text-sm" role="status">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold">{t(asked ? "capRead" : "capReadEdit")}</p>
            <button type="button" onClick={() => onFill(null)} aria-label={t("capSkip")} title={t("capSkip")} className="-mt-2 -mr-2 grid size-10 shrink-0 place-items-center rounded-lg hover:bg-muted"><X className="size-4" aria-hidden /></button>
          </div>
          {report && (
            <div role="group" aria-label={t("capWho")} className="space-y-1.5 pb-1">
              <p>{t("capWho")}</p>
              <div className="flex flex-wrap gap-2">
                {report.players.map((x, i) => {
                  const c = classes.find((k) => k.slug === x.cls), name = c?.name ?? "?";
                  return (
                    <button key={i} type="button" aria-pressed={shot.me === i} onClick={() => choose(i)} className={cn("flex min-h-11 items-center gap-1.5 rounded-lg border bg-background px-2.5", shot.me === i ? "border-info font-semibold ring-1 ring-info" : "border-border hover:border-info/60")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {c && <img src={c.img} alt="" width={24} height={24} className="size-6 object-contain" />}
                      <span>{name}<span className="block text-xs font-normal text-muted-foreground">{t(x.side === "blue" ? "won" : "lost")}</span></span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {d && (
            <>
              <p className="font-medium tabular-nums">
                {[d.facts.turns && t("factTurns", { n: d.facts.turns }), d.facts.secs && clockText(d.facts.secs), d.facts.dealt?.[0] != null && t("factDealt", { n: d.facts.dealt[0] })].filter(Boolean).join(" · ")}
              </p>
              {d.facts.split && <SourceLine split={d.facts.split} />}
              {asked && <p>{t(d.win === null ? "capAsk" : d.win ? "capToldWin" : "capToldLoss")}</p>}
              {d.missing > 0 && <p>{t("capMissing", { n: d.missing })}</p>}
              {unsure && <p>{t("capUnsure")}</p>}
            </>
          )}
          {queue.length > 0 && <p className="text-muted-foreground">{t("capQueue", { n: queue.length })}</p>}
        </div>
      ) : (
        <>
          <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { add(e.target.files ?? []); e.target.value = ""; }} />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border-2 border-brand text-sm font-bold hover:bg-brand/15 disabled:opacity-60"><ImageUp className="size-5" aria-hidden />{t(busy ? "capReading" : over ? "capDrop" : asked ? "capTitle" : "capTitleEdit")}</button>
          <p className="text-xs leading-snug text-muted-foreground">{asked && t("capHint")} {t("capOpen")} {t("capPrivate")}</p>
        </>
      )}
      {more && <p role="status" className="rounded-lg bg-info/15 px-3 py-2 text-sm">{t("capMore")}</p>}
      {trouble && <p role="alert" className="rounded-lg bg-mustard/15 px-3 py-2 text-sm">{t(trouble)}</p>}
    </div>
  );
}
