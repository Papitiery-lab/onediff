"use client";

import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { foreverFullName } from "../forever-surname";

export type RosterRow = { name: string; slug: string; level: number; rank: number; cls: string | null; clsLabel?: string | null; race: string | null; faction: string | null; gradeLabel: string; icon: React.ReactNode };
type Sort = "rank" | "level" | "name" | "cls";

/** A Forever guild roster with sorts (rank, level, name, class), a name filter and the surname of every character. */
export function ForeverRoster({ rows, region, labels }: { rows: RosterRow[]; region: string; labels: { sortBy: string; rank: string; level: string; name: string; cls: string; filter: string; master: string; none: string } }) {
  const [sort, setSort] = useState<Sort>("rank");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const f = q.trim().toLowerCase();
    const full = (r: RosterRow) => foreverFullName(r.name, r.slug);
    return rows
      .filter((r) => !f || full(r).toLowerCase().includes(f))
      .sort((a, b) =>
        sort === "level" ? b.level - a.level || a.rank - b.rank : sort === "name" ? full(a).localeCompare(full(b)) : sort === "cls" ? (a.cls ?? "~").localeCompare(b.cls ?? "~") || b.level - a.level : a.rank - b.rank || b.level - a.level,
      );
  }, [rows, sort, q]);
  const chip = (k: Sort, label: string) => (
    <button key={k} type="button" onClick={() => setSort(k)} aria-pressed={sort === k} className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${sort === k ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
      {label}
    </button>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" aria-label={labels.filter} placeholder={labels.filter} className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm focus:border-info focus:outline-none" />
        <div role="group" aria-label={labels.sortBy} className="flex flex-wrap gap-2">
          {chip("rank", labels.rank)}
          {chip("level", labels.level)}
          {chip("name", labels.name)}
          {chip("cls", labels.cls)}
        </div>
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">{labels.none}</p>}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => (
          <li key={m.slug}>
            <Link href={`/wow/forever/${region}/${encodeURIComponent(m.slug)}`} className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-sm transition hover:border-brand">
              {m.icon}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{foreverFullName(m.name, m.slug)}</span>
                <span className="block truncate text-xs text-muted-foreground">{[m.clsLabel ?? m.cls, m.race, m.faction].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 text-right text-xs text-muted-foreground">
                <span className="block">{m.rank === 0 ? `★ ${labels.master}` : m.gradeLabel}</span>
                <span className="block score">{m.level}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
