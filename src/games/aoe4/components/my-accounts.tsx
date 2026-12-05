"use client";

import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Check, Plus } from "lucide-react";

/**
 * "Mes comptes" lives in this browser only (no account system yet):
 * a list of aoe4world profile ids in localStorage, mirrored in /aoe4/comptes?ids=…
 */
const KEY = "replaylab.aoe4.comptes";
const EVENT = "replaylab:comptes";
const PATH = "/aoe4/comptes";

function read(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => Number.isInteger(x) && x > 0).slice(0, 10) : [];
  } catch {
    return [];
  }
}

function write(ids: number[]) {
  localStorage.setItem(KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

const snapshot = () => localStorage.getItem(KEY) ?? "[]";

function useMyAccounts(): number[] | null {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  return raw === null ? null : read();
}

export const accountsHref = (ids: number[]) => `${PATH}?ids=${ids.join(",")}`;

/** On a profile or in search results: adds the player to "Mes comptes" and opens the merged view. */
export function AddToMyAccounts({ id, compact = false }: { id: number; compact?: boolean }) {
  const router = useRouter();
  const t = useTranslations("MyAccounts");
  const mine = useMyAccounts();
  const cls = compact
    ? "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-brand-text hover:bg-muted"
    : "inline-flex items-center gap-1.5 rounded-md border border-brand/40 px-3 py-1.5 text-sm text-brand-text hover:bg-brand/10";
  if (mine === null) return null;
  if (mine.includes(id))
    return (
      <Link href={accountsHref(mine)} className={cls} aria-label={compact ? t("inMine") : undefined} title={compact ? t("inMine") : undefined}>
        <Check className="size-3.5" />{" "}
        {/* Compact (search results): the icon alone on phones, so the names keep their room. */}
        <span className={compact ? "max-sm:hidden" : undefined}>
          {t("inMine")}
          {mine.length > 1 ? ` (${mine.length})` : ""}
        </span>
      </Link>
    );
  const next = [...mine, id].slice(-10);
  return (
    <button
      type="button"
      className={cls}
      aria-label={compact ? t("addMine") : undefined}
      title={compact ? t("addMine") : undefined}
      onClick={() => {
        write(next);
        router.push(accountsHref(next));
      }}
    >
      <Plus className="size-3.5" />{" "}
      <span className={compact ? "max-sm:hidden" : undefined}>
        {t("addMine")}
        {mine.length > 0 ? ` (${mine.length + 1})` : ""}
      </span>
    </button>
  );
}

/** Keeps the browser's list in step with the accounts shown on /aoe4/comptes. */
export function SyncMyAccounts({ ids }: { ids: number[] }) {
  const key = ids.join(",");
  useEffect(() => {
    write(key ? key.split(",").map(Number) : []);
  }, [key]);
  return null;
}

/** On /aoe4/comptes without ids: reopens the accounts saved in this browser. */
export function RestoreMyAccounts() {
  const router = useRouter();
  useEffect(() => {
    const ids = read();
    if (ids.length) router.replace(accountsHref(ids));
  }, [router]);
  return null;
}
