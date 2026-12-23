"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { BuildItem } from "@/games/aoe4/data/catalog";

/**
 * Hotkey mini-game (Martin, 18/12, seen on aoe4academix): the in-game grid of 15 keys (3 rows of 5, the last one
 * is Delete). No public source gives where each civilization's buildings sit in the grid, so each player sets their
 * own keys once (1 or 2 keys: a menu then a building), saved in this browser, then trains against the clock.
 * Keys are read by their place on the keyboard (KeyboardEvent.code), so AZERTY and QWERTY both work.
 */
const GRID: string[][] = [
  ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT"],
  ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG"],
  ["KeyZ", "KeyX", "KeyC", "KeyV", "Delete"],
];
const CODES = new Set(GRID.flat());
const LABELS: Record<"azerty" | "qwerty", Record<string, string>> = {
  azerty: { KeyQ: "A", KeyW: "Z", KeyE: "E", KeyR: "R", KeyT: "T", KeyA: "Q", KeyS: "S", KeyD: "D", KeyF: "F", KeyG: "G", KeyZ: "W", KeyX: "X", KeyC: "C", KeyV: "V", Delete: "Suppr" },
  qwerty: { KeyQ: "Q", KeyW: "W", KeyE: "E", KeyR: "R", KeyT: "T", KeyA: "A", KeyS: "S", KeyD: "D", KeyF: "F", KeyG: "G", KeyZ: "Z", KeyX: "X", KeyC: "C", KeyV: "V", Delete: "Del" },
};
const KEYS_STORE = "1diff.aoe4.touches";
const LAYOUT_STORE = "1diff.aoe4.clavier";
const ROUND = 20;
/** After the first key, the second one has to come within this delay. */
const SEQ_MS = 900;

type Keys = Record<string, string[]>;
type Layout = keyof typeof LABELS;
export type HotkeyLabels = {
  setup: string; train: string; setupHelp: string; press: string; pressHelp: string; ok: string; clear: string; notSet: string;
  needMore: string; start: string; again: string; find: string; right: string; wrong: string; score: string; avg: string; best: string;
  landmarks: string; layout: string; reset: string;
};

function readKeys(civ: string): Keys {
  try {
    return (JSON.parse(localStorage.getItem(KEYS_STORE) ?? "{}") as Record<string, Keys>)[civ] ?? {};
  } catch {
    return {};
  }
}
function writeKeys(civ: string, keys: Keys) {
  try {
    const all = JSON.parse(localStorage.getItem(KEYS_STORE) ?? "{}") as Record<string, Keys>;
    all[civ] = keys;
    localStorage.setItem(KEYS_STORE, JSON.stringify(all));
  } catch {
    // Private mode: the keys hold for this visit only.
  }
}

function Icon({ item, size = 40 }: { item: BuildItem; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={item.icon} alt="" width={size} height={size} loading="lazy" className="rounded-md bg-muted" style={{ width: size, height: size }} />;
}

export function HotkeyTrainer({ civ, items, labels, lang }: { civ: string; items: BuildItem[]; labels: HotkeyLabels; lang: "fr" | "en" }) {
  // Rendered in the browser only (hotkey-trainer-lazy.tsx): the saved keys and layout are read at once.
  const [layout, setLayout] = useState<Layout>(() => {
    const saved = localStorage.getItem(LAYOUT_STORE);
    return saved === "azerty" || saved === "qwerty" ? saved : lang === "fr" ? "azerty" : "qwerty";
  });
  const [keys, setKeys] = useState<Keys>(() => readKeys(civ));
  const [mode, setMode] = useState<"setup" | "train">("setup");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [lit, setLit] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const label = (code: string) => LABELS[layout][code] ?? code;
  const seq = (codes: string[] | undefined) => (codes?.length ? codes.map(label).join(" · ") : null);
  const set = items.filter((i) => keys[i.id]?.length);

  const save = useCallback(
    (id: string, codes: string[]) => {
      setKeys((k) => {
        const next = { ...k };
        if (codes.length) next[id] = codes;
        else delete next[id];
        writeKeys(civ, next);
        return next;
      });
      setEditing(null);
      setDraft([]);
    },
    [civ],
  );

  // Setting a key: the first press starts the sequence, a second one within SEQ_MS completes it.
  const pressSetup = useCallback(
    (code: string) => {
      if (!editing) return;
      if (timer.current) clearTimeout(timer.current);
      const next = [...draft, code].slice(0, 2);
      setDraft(next);
      if (next.length === 2) save(editing, next);
      else timer.current = setTimeout(() => save(editing, next), SEQ_MS);
    },
    [draft, editing, save],
  );

  // ----- Training -----
  const [queue, setQueue] = useState<BuildItem[]>([]);
  const [pos, setPos] = useState(0);
  const [typed, setTyped] = useState<string[]>([]);
  const [results, setResults] = useState<{ ok: boolean; ms: number }[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; item: BuildItem } | null>(null);
  const shownAt = useRef(0);
  const [best, setBest] = useState<number | null>(null);
  const bestKey = `1diff.aoe4.touches.record.${civ}`;

  const start = () => {
    const pool = items.filter((i) => keys[i.id]?.length);
    const q = Array.from({ length: ROUND }, () => pool[Math.floor(Math.random() * pool.length)]);
    setQueue(q);
    setPos(0);
    setTyped([]);
    setResults([]);
    setFeedback(null);
    setMode("train");
    shownAt.current = performance.now();
    setBest(Number(localStorage.getItem(bestKey)) || null);
  };
  const current = queue[pos];
  const done = mode === "train" && pos >= queue.length && queue.length > 0;

  const pressTrain = useCallback(
    (code: string) => {
      if (!current || feedback) return;
      const want = keys[current.id] ?? [];
      const next = [...typed, code];
      const ok = next.every((c, i) => c === want[i]);
      if (ok && next.length < want.length) return setTyped(next);
      const result = { ok, ms: Math.round(performance.now() - shownAt.current) };
      setResults((r) => [...r, result]);
      setFeedback({ ok, item: current });
      setTyped([]);
      // A right answer moves on at once; a wrong one shows the right keys a moment.
      setTimeout(
        () => {
          setFeedback(null);
          setPos((p) => p + 1);
          shownAt.current = performance.now();
        },
        ok ? 180 : 1100,
      );
    },
    [current, feedback, keys, typed],
  );

  const score = results.filter((r) => r.ok).length;
  const avg = results.filter((r) => r.ok).length ? Math.round(results.filter((r) => r.ok).reduce((s, r) => s + r.ms, 0) / score) : null;
  useEffect(() => {
    if (!done) return;
    const prev = Number(localStorage.getItem(bestKey)) || 0;
    if (score > prev) localStorage.setItem(bestKey, String(score));
  }, [done, score, bestKey]);

  const press = useCallback(
    (code: string) => {
      setLit(code);
      setTimeout(() => setLit((l) => (l === code ? null : l)), 120);
      if (mode === "setup") pressSetup(code);
      else pressTrain(code);
    },
    [mode, pressSetup, pressTrain],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!CODES.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (mode === "setup" && !editing) return;
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return;
      e.preventDefault();
      press(e.code);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, mode, editing]);

  const highlight = useMemo(() => {
    if (mode === "setup" && editing) return new Set(draft);
    if (feedback && !feedback.ok) return new Set(keys[feedback.item.id] ?? []);
    return new Set<string>();
  }, [mode, editing, draft, feedback, keys]);

  const grid = (
    <div className="mx-auto grid w-full max-w-sm grid-cols-5 gap-1.5" role="group" aria-label={labels.layout}>
      {GRID.flat().map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => press(code)}
          className={cn(
            "flex aspect-square items-end justify-end rounded-lg border border-[#c9a45c]/70 bg-gradient-to-b from-[#2c3a4f] to-[#151c29] p-1.5 text-sm font-semibold text-white transition-colors",
            lit === code && "from-[#4a6487]",
            highlight.has(code) && (feedback && !feedback.ok ? "border-success ring-2 ring-success" : "border-info ring-2 ring-info"),
            code === "Delete" && "text-xs",
          )}
        >
          {label(code)}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="group">
          {(["setup", "train"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              disabled={m === "train" && set.length < 3}
              onClick={() => (m === "train" ? start() : (setMode("setup"), setQueue([])))}
              className={cn("min-h-10 rounded-lg px-3 text-sm font-medium disabled:opacity-50", mode === m ? "bg-brand text-on-brand" : "border border-border hover:bg-muted")}
            >
              {m === "setup" ? labels.setup : labels.train}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1 text-xs" role="group" aria-label={labels.layout}>
          {(["azerty", "qwerty"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={layout === l}
              onClick={() => {
                setLayout(l);
                localStorage.setItem(LAYOUT_STORE, l);
              }}
              className={cn("min-h-9 rounded-md px-2 uppercase", layout === l ? "bg-info/20 text-info-text" : "border border-border hover:bg-muted")}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {mode === "setup" ? (
        <>
          <p className="text-sm text-muted-foreground">{set.length < 3 ? labels.needMore : labels.setupHelp}</p>
          {editing && (
            <div className="sticky top-[calc(var(--page-bar-top)+0.5rem)] z-10 space-y-2 rounded-xl border border-info/60 bg-card p-3 shadow-lg">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Icon item={items.find((i) => i.id === editing)!} size={32} />
                {labels.press.replace("{name}", items.find((i) => i.id === editing)!.name)}
              </p>
              <p className="text-xs text-muted-foreground">{labels.pressHelp}</p>
              {grid}
              <div className="flex justify-end gap-2 text-sm">
                <button type="button" onClick={() => save(editing, [])} className="rounded-md border border-border px-3 py-1.5 hover:bg-muted">{labels.clear}</button>
                <button type="button" onClick={() => { setEditing(null); setDraft([]); }} className="rounded-md bg-brand px-3 py-1.5 text-on-brand">{labels.ok}</button>
              </div>
            </div>
          )}
          {[items.filter((i) => !i.landmark), items.filter((i) => i.landmark)].map((list, k) =>
            list.length ? (
              <section key={k} className="space-y-2">
                {k === 1 && <h3 className="text-xs font-semibold text-muted-foreground">{labels.landmarks}</h3>}
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {list.map((i) => (
                    <li key={i.id}>{item(i)}</li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
          {set.length > 0 && (
            <button type="button" onClick={() => { setKeys({}); writeKeys(civ, {}); }} className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              {labels.reset}
            </button>
          )}
        </>
      ) : done ? (
        <div className="space-y-3 rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-3xl font-bold tabular-nums">{labels.score.replace("{score}", String(score)).replace("{total}", String(queue.length))}</p>
          {avg !== null && <p className="text-sm text-muted-foreground">{labels.avg.replace("{ms}", (avg / 1000).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 2 }))}</p>}
          {best !== null && <p className="text-xs text-muted-foreground">{labels.best.replace("{best}", String(Math.max(best, score)))}</p>}
          <button type="button" onClick={start} className="min-h-10 rounded-lg bg-brand px-4 text-sm font-medium text-on-brand">{labels.again}</button>
        </div>
      ) : current ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
            <span>{pos + 1} / {queue.length}</span>
            <span>{score} ✓</span>
          </div>
          <div className={cn("flex items-center gap-3 rounded-xl border bg-card p-3", feedback ? (feedback.ok ? "border-success" : "border-danger") : "border-border")}>
            <Icon item={current} size={56} />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{labels.find}</p>
              <p className="truncate text-lg font-semibold">{current.name}</p>
              {feedback && <p className={cn("text-sm font-medium", feedback.ok ? "text-success" : "text-danger")}>{feedback.ok ? labels.right : `${labels.wrong} ${seq(keys[feedback.item.id])}`}</p>}
            </div>
          </div>
          {grid}
        </div>
      ) : null}
    </div>
  );

  function item(i: BuildItem) {
    const s = seq(keys[i.id]);
    return (
      <button
        type="button"
        onClick={() => { setEditing(i.id); setDraft([]); }}
        className={cn("flex w-full min-w-0 items-center gap-2 rounded-lg border p-1.5 text-left text-sm font-normal text-foreground transition-colors hover:border-foreground", editing === i.id ? "border-info" : "border-border")}
      >
        <Icon item={i} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{i.name}</span>
          <span className={cn("block text-xs tabular-nums", s ? "font-semibold text-brand-text" : "text-muted-foreground")}>{s ?? labels.notSet}</span>
        </span>
      </button>
    );
  }
}
