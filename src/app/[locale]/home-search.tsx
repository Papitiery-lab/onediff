"use client";

import { useRouter } from "@/i18n/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import type { SearchHit } from "@/app/api/recherche/route";
import { cn } from "@/lib/utils";

const GAME_MARK: Record<SearchHit["game"], { short: string; name: string; color: string }> = {
  aoe4: { short: "IV", name: "Age of Empires IV", color: "bg-game-aoe4 text-[#120904]" },
  lol: { short: "LoL", name: "League of Legends", color: "bg-game-lol text-white" },
};

/** One search for every game: type a name, pick the profile and its game. */
export function HomeSearch() {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loadedFor, setLoadedFor] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 3) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/recherche?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        const json = (await res.json()) as { hits: SearchHit[] };
        setHits(json.hits);
        setLoadedFor(query);
        setActive(-1);
        setOpen(true);
      } catch {
        /* aborted or offline: keep the last list */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const shown = q.trim().length >= 3 && open;
  return (
    <form
      ref={box}
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        const hit = hits[active] ?? hits[0];
        if (hit) router.push(hit.href);
        else if (q.trim()) router.push(`/aoe4/recherche?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, hits.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, -1));
          } else if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Un pseudo, dans tous les jeux"
        aria-label="Chercher un joueur"
        role="combobox"
        aria-expanded={shown}
        aria-controls={id}
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        className="h-[76px] w-full rounded-2xl border-2 border-brand bg-card pr-5 pl-14 text-xl shadow-[4px_4px_0_#c8401c] placeholder:text-muted-foreground focus:shadow-[4px_4px_0_#c8401c,0_0_32px_rgb(255_143_31/0.35)] focus:outline-none"
      />
      {shown && (
        <ul id={id} role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-xl">
          {loadedFor !== q.trim() ? (
            <li className="px-4 py-3 text-sm text-muted-foreground">Recherche…</li>
          ) : hits.length === 0 ? (
            <li className="px-4 py-3 text-sm text-muted-foreground">Aucun profil trouvé.</li>
          ) : (
            hits.map((h, i) => {
              const g = GAME_MARK[h.game];
              return (
                <li key={h.href} id={`${id}-${i}`} role="option" aria-selected={i === active}>
                  <a
                    href={h.href}
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex items-center gap-3 px-4 py-2.5", i === active && "bg-accent")}
                  >
                    <span title={g.name} className={cn("grid size-7 shrink-0 place-items-center rounded-md font-mono text-[10px] font-semibold", g.color)}>
                      {g.short}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">{h.name}</span>
                    {h.detail && <span className="font-mono text-xs text-muted-foreground">{h.detail}</span>}
                    <span className="hidden text-xs text-muted-foreground sm:inline">{g.name}</span>
                  </a>
                </li>
              );
            })
          )}
        </ul>
      )}
    </form>
  );
}
