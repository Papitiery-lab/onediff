"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { DOFUS_ANKAMA_ART } from "@/core/site/features";
import type { Build } from "../model";
import { OPPONENTS, type Fight } from "../fights";
import { CaptureBox, type Shot } from "./capture-box";
import { FightTeams, type Teams } from "./fight-teams";
import { SegmentedButtons, type ClassOpt } from "./ui";

export const FIELD = "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground";
const three = (l: string[] | undefined, n: number) => Array.from({ length: n }, (_, i) => l?.[i] ?? "");
const two = (n: number) => String(n).padStart(2, "0");
/** What a date field shows, where the player lives. */
const local = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`; };

/** A fight of the log, opened in its place: everything in it can be changed, and a capture can complete it. Nothing is saved before « Save ». */
export function FightEdit({ fight, others, classes, builds, onSave, onCancel }: { fight: Fight; others: Fight[]; classes: ClassOpt[]; builds: Build[]; onSave: (next: Partial<Fight>) => void; onCancel: () => void }) {
  const t = useTranslations("Dofus");
  const [teams, setTeams] = useState<Teams>({ mode: fight.mode, mine: fight.mine, ally: three(fight.ally, 2), opp: three(fight.opp, 3) });
  const [slot, setSlot] = useState<number | null>(null);
  const [win, setWin] = useState(fight.win);
  const [at, setAt] = useState(local(fight.at));
  const [oppName, setOppName] = useState(fight.oppName);
  const [rating, setRating] = useState(fight.rating ? String(fight.rating) : "");
  const [buildId, setBuildId] = useState(fight.buildId ?? "");
  const [note, setNote] = useState(fight.note);
  const [shot, setShot] = useState<Shot | null>(null);
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => { box.current?.scrollIntoView({ block: "nearest" }); box.current?.focus({ preventScroll: true }); }, []);

  const fill = (next: Shot | null) => {
    setShot(next);
    const d = next?.draft;
    if (!d) return;
    setSlot(null);
    setTeams((cur) => ({ mode: d.mode, mine: d.mine || cur.mine, ally: three(d.ally, 2), opp: three(d.opp, 3) }));
    if (d.win !== null) setWin(d.win);
  };
  const save = () => {
    const { mode, mine } = teams, n = OPPONENTS[mode], r = Number(rating), when = Date.parse(at);
    const ally = teams.ally.slice(0, n - 1);
    onSave({
      // The seconds of a date left alone are kept.
      ...(at !== local(fight.at) && !Number.isNaN(when) ? { at: new Date(when).toISOString() } : {}),
      mode, mine, win, opp: teams.opp.slice(0, n), ally: ally.some(Boolean) ? ally : undefined, oppName: oppName.trim().slice(0, 40), note: note.trim().slice(0, 300),
      rating: rating.trim() && Number.isFinite(r) && r > 0 ? Math.round(r) : undefined, buildId: buildId || undefined,
      ...(shot?.draft && shot.draft.mode === mode ? { facts: shot.draft.facts } : {}),
    });
  };
  const field = "block space-y-1 text-xs font-medium text-muted-foreground";
  return (
    <form ref={box} data-still tabIndex={-1} aria-label={t("fightEdit")} onSubmit={(e) => { e.preventDefault(); save(); }} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }} className="scroll-mt-32 space-y-3 rounded-[inherit] bg-info/5 p-4 outline-none">
      <p className="text-sm font-semibold">{t("fightEdit")}</p>
      <SegmentedButtons label={t("fightResult")} value={win ? "win" : "loss"} onChange={(v) => setWin(v === "win")} items={[{ id: "win", label: t("won") }, { id: "loss", label: t("lost") }]} />
      <FightTeams value={teams} slot={slot} setSlot={setSlot} classes={classes} onChange={setTeams} auto={false} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={field}><span>{t("fightAt")}</span><input type="datetime-local" required value={at} max={local(new Date().toISOString())} onChange={(e) => setAt(e.target.value)} className={`${FIELD} dark:[color-scheme:dark]`} /></label>
        <label className={field}><span>{t("oppName")}</span><input value={oppName} maxLength={40} onChange={(e) => setOppName(e.target.value)} className={FIELD} /></label>
        <label className={field}><span>{t("ratingAfter")}</span><input type="number" min={0} max={99999} value={rating} onChange={(e) => setRating(e.target.value)} className={FIELD} /></label>
        {builds.length > 0 && (
          <label className={field}><span>{t("buildUsed")}</span>
            <select value={buildId} onChange={(e) => setBuildId(e.target.value)} className={FIELD}>
              <option value="">–</option>
              {builds.map((b) => <option key={b.id} value={b.id}>{b.name || t("untitled")}</option>)}
            </select>
          </label>
        )}
        <label className={`${field} sm:col-span-2`}><span>{t("fightNote")}</span><input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className={FIELD} /></label>
      </div>
      {DOFUS_ANKAMA_ART && <CaptureBox fights={others} shot={shot} mine={teams.mine} ally={teams.ally} classes={classes} onFill={fill} asked={false} />}
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" disabled={shot !== null && !shot.draft} className="btn-press h-11 bg-brand font-bold text-on-brand disabled:opacity-50">{t("save")}</button>
        <button type="button" onClick={onCancel} className="h-11 rounded-lg border border-border font-semibold hover:bg-muted">{t("fightCancel")}</button>
      </div>
    </form>
  );
}
