"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ClipboardPaste, Save } from "lucide-react";
import type { CapKey } from "../model";

export type Pasted = { worn: number; unknown: string[]; main: CapKey };

/** What to wear at the Poutch: a build to choose, or a pasted list of items. */
export function GearPicker({ children, onPaste, pasted, onSave }: {
  /** The builds to choose from. */ children: ReactNode; onPaste: (text: string) => Pasted;
  /** What the last list gave, while that gear is worn. */
  pasted: Pasted | null; /** Keeps the pasted gear, until it is done. */ onSave: (() => void) | null;
}) {
  const t = useTranslations("Dofus");
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-3">
      {children}
      <div className="space-y-1.5">
        <label htmlFor="poutch-list" className="block text-sm font-semibold">{t("poutchPaste")}</label>
        <textarea id="poutch-list" value={text} onChange={(e) => { setText(e.target.value); setFailed(false); }} rows={4} placeholder={t("importPlaceholder")} className="w-full rounded-lg border border-border bg-background p-2 text-base sm:text-sm" />
        <p className="text-xs text-muted-foreground">{t("poutchPasteHelp")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!text.trim()} onClick={() => setFailed(onPaste(text).worn === 0)} className="btn-press inline-flex h-11 flex-1 items-center justify-center gap-2 bg-brand px-4 text-sm font-bold text-on-brand disabled:opacity-60 sm:flex-none"><ClipboardPaste className="size-4" aria-hidden />{t("poutchWear")}</button>
          {pasted && onSave && <button type="button" onClick={onSave} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted sm:flex-none"><Save className="size-4" aria-hidden />{t("poutchKeep")}</button>}
        </div>
        <div aria-live="polite" className="space-y-1 text-sm">
          {failed ? <p>{t("poutchPasteNone")}</p> : pasted && (
            <>
              <p>{t("poutchPasted", { n: pasted.worn, stat: t(`stat.${pasted.main}`) })}</p>
              {pasted.unknown.length > 0 && <p className="text-muted-foreground">{t("importUnknown")} {pasted.unknown.slice(0, 8).join(", ")}{pasted.unknown.length > 8 ? "…" : ""}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
