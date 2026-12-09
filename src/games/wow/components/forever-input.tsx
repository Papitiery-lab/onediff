"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { foreverPath, parseCharacter } from "@/games/wow/model";

const KEY = "onediff:wow-forever-recent";
type Recent = { label: string; q: string };
const read = (): Recent[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is Recent => typeof x?.q === "string" && typeof x?.label === "string") : [];
  } catch {
    return [];
  }
};

function remember(value: string) {
  const c = parseCharacter(value);
  if (!c) return;
  const label = `${c.name} ${c.realm}`.trim();
  localStorage.setItem(KEY, JSON.stringify([{ label, q: value.trim() }, ...read().filter((r) => r.label !== label)].slice(0, 20)));
}

/**
 * WoW Forever search. Blizzard offers no character search for Forever, so suggestions come from the characters this
 * visitor already looked up (kept on this device): same list under the field as the Retail search, honest about its source.
 */
export function ForeverInput({ label, placeholder, recentLabel, className, inputClassName }: { label: string; placeholder: string; recentLabel: string; className?: string; inputClassName?: string }) {
  const router = useRouter();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<Recent[]>([]);
  const [open, setOpen] = useState(false);
  // The form lives in the server component: remember what was typed when it is submitted.
  useEffect(() => {
    const form = field.current?.form;
    const save = () => field.current && remember(field.current.value);
    form?.addEventListener("submit", save);
    return () => form?.removeEventListener("submit", save);
  }, []);
  useEffect(() => {
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const needle = q.trim().toLowerCase();
  const list = recent.filter((r) => !needle || r.label.toLowerCase().includes(needle)).slice(0, 8);
  return (
    <div ref={box} className={`relative ${className ?? ""}`}>
      <input ref={field} name="q" type="text" required value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => { setRecent(read()); setOpen(true); }} autoComplete="off" role="combobox" aria-expanded={open && list.length > 0} aria-controls={id} aria-label={label} placeholder={placeholder} className={inputClassName} />
      {open && list.length > 0 && (
        <ul id={id} role="listbox" aria-label={recentLabel} className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-96 overflow-auto rounded-xl border border-info/25 bg-info-surface p-1 text-left text-sm shadow-lg">
          <li className="px-3 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground">{recentLabel}</li>
          {list.map((r) => (
            <li key={r.label} role="option" aria-selected={false}>
              <button
                type="button"
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-muted"
                onClick={() => {
                  const c = parseCharacter(r.q);
                  setOpen(false);
                  if (c) router.push(foreverPath(c));
                  else setQ(r.q);
                }}
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
