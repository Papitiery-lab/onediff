"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImageUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { alreadyIn, draftOf, whenOf, type Draft } from "../capture/draft";
import type { Fight } from "../fights";

/** « 8:23 ». */
export const clockText = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
type Trouble = "capNone" | "capSmall" | "capWatched" | "capTwice" | "capBad";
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
export function CaptureBox({ fights, shot, onFill }: { fights: Fight[]; /** The capture in the form, waiting to be confirmed. */ shot: Draft | null; onFill: (next: { draft: Draft; at: string } | null) => void }) {
  const t = useTranslations("Dofus");
  const [queue, setQueue] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const reading = useRef(false);

  const add = (files: Iterable<File>) => {
    const l = [...files].filter((f) => f.type.startsWith("image/") || !f.type);
    if (l.length) { setTrouble(null); setQueue((q) => [...q, ...l].slice(0, 30)); }
  };
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (!files.length) return;
      e.preventDefault();
      add(files);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);

  // The next capture waits until the one in the form is saved or taken off.
  useEffect(() => {
    if (shot || reading.current || !queue.length) return;
    const file = queue[0];
    reading.current = true;
    const read = async (): Promise<Trouble | { draft: Draft; at: string }> => {
      if (file.size > MAX_BYTES) return "capBad";
      let image: ImageData;
      try { image = await pixels(file); } catch { return "capBad"; }
      const [{ readReport }, { HEADS, MARKS }] = await Promise.all([import("../capture/read"), import("../capture/data")]);
      const r = readReport(image, HEADS, MARKS);
      if (!r) return "capNone";
      if (r === "small") return "capSmall";
      const draft = draftOf(r);
      if (!draft) return "capWatched";
      return alreadyIn(fights, draft.facts) ? "capTwice" : { draft, at: whenOf(file.lastModified, Date.now()) };
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBusy(true);
    read().catch((): Trouble => "capBad").then((r) => {
      reading.current = false;
      setBusy(false);
      if (typeof r === "string") setTrouble(r); else { setTrouble(null); onFill(r); }
      setQueue((q) => q.slice(1));
    });
  }, [queue, shot, fights, onFill]);

  const unsure = shot && !shot.missing && [shot.mine, ...shot.ally, ...shot.opp].includes("");
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
      className={cn("space-y-2 rounded-lg border p-3", shot ? "border-info bg-info/10" : "border-dashed border-border", over && "border-info bg-info/15")}>
      {shot ? (
        <div className="space-y-1.5 text-sm" role="status">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold">{t("capRead")}</p>
            <button type="button" onClick={() => onFill(null)} aria-label={t("capSkip")} title={t("capSkip")} className="-mt-2 -mr-2 grid size-10 shrink-0 place-items-center rounded-lg hover:bg-muted"><X className="size-4" aria-hidden /></button>
          </div>
          <p className="font-medium tabular-nums">
            {[shot.facts.turns && t("factTurns", { n: shot.facts.turns }), shot.facts.secs && clockText(shot.facts.secs), shot.facts.dealt?.[0] != null && t("factDealt", { n: shot.facts.dealt[0] })].filter(Boolean).join(" · ")}
          </p>
          <p>{t(shot.win ? "capWin" : "capLoss")}</p>
          {shot.missing > 0 && <p>{t("capMissing", { n: shot.missing })}</p>}
          {unsure && <p>{t("capUnsure")}</p>}
          {queue.length > 0 && <p className="text-muted-foreground">{t("capQueue", { n: queue.length })}</p>}
        </div>
      ) : (
        <>
          <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { add(e.target.files ?? []); e.target.value = ""; }} />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border-2 border-brand text-sm font-bold hover:bg-brand/15 disabled:opacity-60"><ImageUp className="size-5" aria-hidden />{t(busy ? "capReading" : over ? "capDrop" : "capTitle")}</button>
          <p className="text-xs leading-snug text-muted-foreground">{t("capHint")} {t("capPrivate")}</p>
        </>
      )}
      {trouble && <p role="alert" className="rounded-lg bg-mustard/15 px-3 py-2 text-sm">{t(trouble)}</p>}
    </div>
  );
}
