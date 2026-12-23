"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "@/i18n/navigation";
import { foreverPath, parseCharacter } from "@/games/wow/model";
import { Link } from "@/i18n/navigation";
import { useFavs } from "@/games/wow/components/favorites";

const KEY = "onediff:wow-forever-recent";
type Recent = { label: string; q: string; href?: string; fav?: boolean };
const read = (): Recent[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is Recent => typeof x?.q === "string" && typeof x?.label === "string") : [];
  } catch {
    return [];
  }
};

/** A sheet that was opened: kept on this device, so the search and the home can offer it again. */
export function ForeverVisit({ label, href }: { label: string; href: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([{ label, q: label, href }, ...read().filter((r) => r.label !== label)].slice(0, 20)));
    } catch {
      /* private mode: nothing to keep */
    }
  }, [label, href]);
  return null;
}

/** The characters already opened, as tappable cards (home of Forever). */
export function ForeverHistory({ title, empty }: { title: string; empty: string }) {
  const raw = useSyncExternalStore(() => () => {}, () => localStorage.getItem(KEY) ?? "[]", () => null);
  if (raw === null) return null;
  const list = read().filter((r) => r.href);
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, 9).map((r) => (
            <li key={r.href}>
              <Link href={r.href!} className="block truncate rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium transition hover:border-brand">{r.label}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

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
export function ForeverInput({ label, placeholder, guildPlaceholder, recentLabel, favLabel, className, inputClassName }: { label: string; placeholder: string; guildPlaceholder: string; recentLabel: string; favLabel: string; className?: string; inputClassName?: string }) {
  const router = useRouter();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<Recent[]>([]);
  // Favourites first (Forever ones only), then what was opened or typed before.
  const favs = useFavs(false).filter((f) => f.href.startsWith("/wow/forever/")).map((f): Recent => ({ label: f.label, q: f.label, href: f.href, fav: true }));
  const [open, setOpen] = useState(false);
  // The search type (character or guild) is a select of the form: a guild is typed by its name alone, with no suggestions of characters.
  const [guild, setGuild] = useState(false);
  useEffect(() => {
    const sel = field.current?.form?.elements.namedItem("type") as HTMLSelectElement | null;
    if (!sel) return;
    const sync = () => setGuild(sel.value === "guilde");
    sync();
    sel.addEventListener("change", sync);
    return () => sel.removeEventListener("change", sync);
  }, []);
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
  const list = [...favs, ...recent.filter((r) => !favs.some((f) => f.href === r.href && r.href))]
    .filter((r) => !needle || r.label.toLowerCase().includes(needle))
    .slice(0, 10);
  return (
    <div ref={box} className={`relative ${className ?? ""}`}>
<<<<<<< HEAD
      <input ref={field} name="q" type="text" required value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => { setRecent(read()); setOpen(true); }} autoComplete="off" role="combobox" aria-expanded={open && list.length > 0} aria-controls={id} aria-label={label} placeholder={guild ? guildPlaceholder : placeholder} className={inputClassName} />
      {open && !guild && list.length > 0 && (
        <ul id={id} role="listbox" aria-label={recentLabel} className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-96 overflow-auto rounded-xl border border-info/25 bg-info-surface p-1 text-left text-sm shadow-lg">
=======
      <input ref={field} name="q" type="text" required value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => { setRecent(read()); setOpen(true); }} autoComplete="off" role="combobox" aria-expanded={open && list.length > 0} aria-controls={id} aria-label={label} placeholder={placeholder} className={inputClassName} />
      {open && list.length > 0 && (
        <ul id={id} role="listbox" aria-label={recentLabel} className="absolute inset-x-0 top-full z-[var(--z-popover)] mt-1.5 max-h-96 overflow-auto rounded-xl border border-info/25 bg-info-surface p-1 text-left text-sm shadow-lg">
>>>>>>> origin/fix/menus-opaques-2312
          <li className="px-3 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground">{favs.length ? `${favLabel} · ${recentLabel}` : recentLabel}</li>
          {list.map((r) => (
            <li key={r.label} role="option" aria-selected={false}>
              <button
                type="button"
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-muted"
                onClick={() => {
                  const c = parseCharacter(r.q);
                  setOpen(false);
                  if (r.href) router.push(r.href);
                  else if (c) router.push(foreverPath(c));
                  else setQ(r.q);
                }}
              >
                {r.fav && <span aria-hidden className="mr-1.5 text-brand-text">★</span>}{r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
