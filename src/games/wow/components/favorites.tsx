"use client";

import { useSyncExternalStore } from "react";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";

export type Fav = { href: string; label: string; sub: string };
const KEY = "1diff-wow-favs";
const EVENT = "1diff-wow-favs";

function read(): Fav[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Fav[];
    return Array.isArray(v) ? v.filter((x) => x && typeof x.href === "string" && typeof x.label === "string") : [];
  } catch {
    return [];
  }
}
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const snapshot = () => localStorage.getItem(KEY) ?? "[]";
function useFavs(): Fav[] {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return (() => {
    try {
      return JSON.parse(raw) as Fav[];
    } catch {
      return [];
    }
  })();
}

/** Star on a character or guild sheet: adds or removes it from the visitor's favourites (kept in this browser). */
export function FavoriteButton({ fav }: { fav: Fav }) {
  const t = useTranslations("WowFavorites");
  const favs = useFavs();
  const on = favs.some((f) => f.href === fav.href);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        const next = on ? read().filter((f) => f.href !== fav.href) : [fav, ...read().filter((f) => f.href !== fav.href)].slice(0, 50);
        localStorage.setItem(KEY, JSON.stringify(next));
        window.dispatchEvent(new Event(EVENT));
        toast(on ? t("removed", { name: fav.label }) : t("added", { name: fav.label }));
      }}
      className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition ${on ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card hover:border-brand"}`}
    >
      <Star className={`size-4 ${on ? "fill-current" : ""}`} aria-hidden /> {on ? t("saved") : t("save")}
    </button>
  );
}

/** The visitor's favourite characters and guilds. */
export function FavoriteList() {
  const t = useTranslations("WowFavorites");
  const favs = useFavs();
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  if (!ready) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      {favs.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {favs.map((f) => (
            <li key={f.href}>
              <Link href={f.href} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm transition hover:border-brand">
                <span className="min-w-0 truncate font-medium">{f.label}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{f.sub}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
