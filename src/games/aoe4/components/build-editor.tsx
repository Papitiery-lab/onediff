"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Check, Copy, Plus, Trash2 } from "lucide-react";
import { deleteBuild, saveBuild } from "@/app/[locale]/aoe4/builds/editeur/actions";
import { Link, useRouter } from "@/i18n/navigation";
import { MAX_STEPS, STRATEGIES, type BuildDraft, type DraftStep } from "@/games/aoe4/builds/user-builds";
import { cn } from "@/lib/utils";

export type BuildEditorLabels = Record<
  | "name" | "civ" | "pickCiv" | "style" | "noStyle" | "description" | "video" | "videoHint" | "steps" | "age" | "time" | "villagers" | "food" | "wood" | "gold"
  | "stone" | "what" | "whatPlaceholder" | "addStep" | "duplicate" | "remove" | "up" | "down" | "save" | "saved" | "view" | "delete" | "confirmDelete"
  | "errorInvalid" | "errorLimit" | "errorSignin" | "errorBusy" | "errorNotFound" | "stepN" | "localDraft",
  string
>;

const KEY = "1diff.aoe4.editeur";
const EMPTY_STEP: DraftStep = { age: 1, time: "", villagers: "", food: "", wood: "", gold: "", stone: "", text: "" };
const EMPTY: BuildDraft = { title: "", civ: "", strategy: "", description: "", video: "", steps: [{ ...EMPTY_STEP, time: "0:00", villagers: "6", food: "6" }] };
const input = "w-full rounded-lg border border-border bg-background px-3 py-2 text-base focus-visible:border-info focus-visible:outline-none sm:text-sm";
const small = "w-full rounded-md border border-border bg-background px-1.5 py-1.5 text-center text-base tabular-nums focus-visible:border-info focus-visible:outline-none sm:text-sm";
const RES = [["food", "text-danger"], ["wood", "text-teal-text"], ["gold", "text-mustard-text"], ["stone", "text-muted-foreground"]] as const;

/** The build editor: the build's card, then one block per step. Saved on the player's account; the page reads it like any build. */
export function BuildEditor({ id, initial, civs, ages, strategies, labels: L, signedIn }: {
  id: string | null; initial: BuildDraft | null; civs: { code: string; label: string }[]; ages: string[]; strategies: Record<string, string>; labels: BuildEditorLabels; signedIn: boolean;
}) {
  // A new build keeps its lines on this device until it is saved (a reload or a sign-in in between loses nothing).
  const [d, setD] = useState<BuildDraft>(initial ?? EMPTY);
  useEffect(() => {
    if (initial) return;
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as BuildDraft | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of localStorage after hydration
      if (saved?.steps?.length) setD(saved);
    } catch {
      /* nothing saved */
    }
  }, [initial]);
  const [state, setState] = useState<{ kind: "idle" } | { kind: "saved"; id: string } | { kind: "error"; error: string }>({ kind: "idle" });
  const [pending, start] = useTransition();
  const router = useRouter();

  const update = (next: BuildDraft) => {
    setD(next);
    setState({ kind: "idle" });
    if (!id) {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
    }
  };
  const setStep = (i: number, patch: Partial<DraftStep>) => update({ ...d, steps: d.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const move = (i: number, by: number) => {
    const steps = [...d.steps];
    const j = i + by;
    if (j < 0 || j >= steps.length) return;
    [steps[i], steps[j]] = [steps[j], steps[i]];
    update({ ...d, steps });
  };
  const add = (after: number, copy = false) => {
    if (d.steps.length >= MAX_STEPS) return;
    const base = d.steps[after];
    const fresh: DraftStep = copy ? { ...base } : { ...EMPTY_STEP, age: base?.age ?? 1 };
    update({ ...d, steps: [...d.steps.slice(0, after + 1), fresh, ...d.steps.slice(after + 1)] });
  };

  const save = () =>
    start(async () => {
      const res = await saveBuild(d, id);
      if (!res.ok) return setState({ kind: "error", error: res.error });
      try {
        window.localStorage.removeItem(KEY);
      } catch {
        /* private mode */
      }
      setState({ kind: "saved", id: res.id });
      if (!id) router.replace(`/aoe4/builds/editeur?id=${res.id}`);
    });
  const remove = () => {
    if (!id || !window.confirm(L.confirmDelete)) return;
    start(async () => {
      await deleteBuild(id);
      router.replace("/aoe4/builds/editeur");
      router.refresh();
    });
  };
  const error = state.kind === "error" ? L[`error${state.error[0].toUpperCase()}${state.error.slice(1)}` as keyof BuildEditorLabels] ?? L.errorInvalid : null;
  const ready = d.title.trim() && d.civ && d.steps.some((s) => s.text.trim() || s.villagers);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-5">
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">{L.name}</span>
          <input className={input} value={d.title} maxLength={80} onChange={(e) => update({ ...d, title: e.target.value })} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">{L.civ}</span>
          <select className={input} value={d.civ} onChange={(e) => update({ ...d, civ: e.target.value })}>
            <option value="">{L.pickCiv}</option>
            {civs.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">{L.style}</span>
          <select className={input} value={d.strategy} onChange={(e) => update({ ...d, strategy: e.target.value })}>
            <option value="">{L.noStyle}</option>
            {STRATEGIES.map((s) => <option key={s} value={s}>{strategies[s] ?? s}</option>)}
          </select>
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">{L.description}</span>
          <textarea className={cn(input, "min-h-20")} value={d.description} maxLength={600} onChange={(e) => update({ ...d, description: e.target.value })} />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">{L.video}</span>
          <input className={input} type="url" inputMode="url" placeholder="https://youtu.be/…" value={d.video} maxLength={120} onChange={(e) => update({ ...d, video: e.target.value })} />
          <span className="block text-xs text-muted-foreground">{L.videoHint}</span>
        </label>
      </div>

      <h2 className="text-lg font-semibold">{L.steps}</h2>
      <ol className="space-y-3">
        {d.steps.map((s, i) => (
          <li key={i} data-motion="1" className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
            <div className="flex items-center gap-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/15 text-sm font-bold text-brand-text tabular-nums" aria-label={L.stepN.replace("{n}", String(i + 1))}>{i + 1}</span>
              <select aria-label={L.age} className={cn(input, "min-w-0 flex-1 py-1.5")} value={s.age} onChange={(e) => setStep(i, { age: Number(e.target.value) })}>
                {[1, 2, 3, 4].map((a) => <option key={a} value={a}>{ages[a]}</option>)}
              </select>
              <div className="flex shrink-0">
                {([[L.up, ArrowUp, () => move(i, -1), i === 0], [L.down, ArrowDown, () => move(i, 1), i === d.steps.length - 1], [L.duplicate, Copy, () => add(i, true), d.steps.length >= MAX_STEPS], [L.remove, Trash2, () => update({ ...d, steps: d.steps.filter((_, j) => j !== i) }), d.steps.length === 1]] as const).map(([label, Icon, on, off]) => (
                  <button key={label} type="button" aria-label={label} title={label} disabled={off} onClick={on} className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
                    <Icon className="size-4" aria-hidden />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              <label className="col-span-1 space-y-1">
                <span className="block truncate text-center text-[11px] text-muted-foreground">{L.time}</span>
                <input className={small} inputMode="numeric" placeholder="0:00" value={s.time} maxLength={5} onChange={(e) => setStep(i, { time: e.target.value.replace(/[^\d:]/g, "") })} />
              </label>
              <label className="col-span-1 space-y-1">
                <span className="block truncate text-center text-[11px] text-muted-foreground">{L.villagers}</span>
                <input className={small} inputMode="numeric" value={s.villagers} maxLength={3} onChange={(e) => setStep(i, { villagers: e.target.value.replace(/\D/g, "") })} />
              </label>
              {RES.map(([k, tone]) => (
                <label key={k} className="col-span-1 space-y-1">
                  <span className={cn("block truncate text-center text-[11px] font-semibold", tone)}>{L[k]}</span>
                  <input className={small} inputMode="numeric" value={s[k]} maxLength={3} onChange={(e) => setStep(i, { [k]: e.target.value.replace(/\D/g, "") })} />
                </label>
              ))}
            </div>
            <textarea aria-label={L.what} placeholder={L.whatPlaceholder} className={cn(input, "min-h-16")} value={s.text} maxLength={500} onChange={(e) => setStep(i, { text: e.target.value })} />
          </li>
        ))}
      </ol>
      <button type="button" disabled={d.steps.length >= MAX_STEPS} onClick={() => add(d.steps.length - 1)} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border text-sm font-semibold hover:border-info disabled:opacity-40">
        <Plus className="size-4" aria-hidden />
        {L.addStep}
      </button>

      <div className="sticky bottom-20 z-10 space-y-2 rounded-xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur md:bottom-3">
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        {!signedIn ? (
          <p className="text-sm">
            {L.errorSignin} <Link href="/compte" className="font-semibold text-info-text underline underline-offset-4">→</Link>
            <span className="block text-xs text-muted-foreground">{L.localDraft}</span>
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={!ready || pending} onClick={save} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90 disabled:opacity-50 sm:flex-none">
              {state.kind === "saved" ? <Check className="size-4" aria-hidden /> : null}
              {state.kind === "saved" ? L.saved : L.save}
            </button>
            {id ? (
              <>
                <Link href={`/aoe4/builds/${id}`} className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">{L.view}</Link>
                <button type="button" disabled={pending} onClick={remove} className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-danger hover:bg-danger/10">
                  <Trash2 className="size-4" aria-hidden />
                  {L.delete}
                </button>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
