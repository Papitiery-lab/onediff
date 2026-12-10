"use client";

import { Link, useRouter } from "@/i18n/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Suggestion } from "@/app/api/suggestions/route";
import { cn } from "@/lib/utils";
import { GameTile } from "@/components/common/game-tile";

const GAME_NAME: Record<string, string> = {
  aoe4: "Age of Empires IV",
  lol: "League of Legends",
  sc2: "StarCraft II",
  tft: "Teamfight Tactics",
  hots: "Heroes of the Storm",
  wow: "World of Warcraft",
  "pokemon-champions": "Pokémon Champions",
};

/** One search for every game: type a name, pick the profile and its game. */
export function HomeSearch() {
  const t = useTranslations("HomeSearch");
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Suggestion[]>([]);
  const [loadedFor, setLoadedFor] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);

  // "/" goes to this search, before the header's own shortcut (capture phase on window).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        e.target.closest("input, textarea, select, [contenteditable=true]");
      if (
        e.key !== "/" ||
        typing ||
        e.metaKey ||
        e.ctrlKey ||
        !field.current?.offsetParent
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      field.current.focus();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/suggestions?source=tout&lang=${locale}&q=${encodeURIComponent(query)}`,
          { signal: ctrl.signal },
        );
        const json = (await res.json()) as { hits: Suggestion[] };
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
  }, [q, locale]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const shown = q.trim().length >= 2 && open;
  return (
    <form
      ref={box}
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        const hit = hits[active] ?? hits[0];
        if (hit) router.push(hit.href);
        else if (q.trim())
          router.push(`/aoe4/recherche?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      {/* The logo's stacked shadow and its four-colour band under the field (Martin, 06/12). */}
      <div className="search-stack relative overflow-hidden rounded-2xl">
        <Search
          className="pointer-events-none absolute top-1/2 left-5 z-10 size-5 -translate-y-1/2 text-info sm:left-6 sm:size-6"
          aria-hidden
        />
        <input
          ref={field}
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
          placeholder={t("placeholder")}
          aria-label={t("label")}
          role="combobox"
          aria-expanded={shown}
          aria-controls={id}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          autoComplete="off"
          className="block h-16 w-full rounded-2xl border border-info bg-info-surface pr-6 pl-14 text-lg caret-info placeholder:text-muted-foreground focus:outline-none sm:h-[76px] sm:pr-16 sm:pl-[62px] sm:text-xl [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd
          aria-hidden
          title={t("shortcut")}
          className="pointer-events-none absolute top-1/2 right-5 hidden -translate-y-1/2 rounded-md border border-info/40 px-2 py-0.5 font-mono text-sm text-info-text sm:block"
        >
          /
        </kbd>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
          style={{
            background:
              "linear-gradient(90deg, #ff8f1f 0 25%, #f6b52a 25% 50%, #c8401c 50% 75%, #ff2f7d 75% 100%)",
          }}
        />
      </div>
      {shown && (
        <ul
          id={id}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-2.5 overflow-hidden rounded-[14px] border border-info/25 bg-info-surface p-1.5 shadow-[0_24px_60px_rgb(0_0_0/0.3)]"
        >
          {loadedFor !== q.trim() ? (
            <li className="px-4 py-3 text-sm text-muted-foreground">
              {t("loading")}
            </li>
          ) : hits.length === 0 ? (
            <li className="px-4 py-3 text-sm text-muted-foreground">
              {t("empty")}
            </li>
          ) : (
            hits.map((h, i) => {
              const game = h.game ?? "aoe4";
              return (
                <li
                  key={h.href}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === active}
                >
                  <Link
                    href={h.href}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex items-center gap-3.5 rounded-[10px] px-3 py-2.5",
                      i === active &&
                        "bg-info/15 shadow-[inset_3px_0_0_var(--info)]",
                    )}
                  >
                    <span title={GAME_NAME[game]} className="shrink-0">
                      <GameTile game={game} className="size-9 rounded-[9px]" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {h.label}
                      {h.detail && (
                        <small className="ml-1.5 text-[13px] text-muted-foreground">
                          {h.detail}
                        </small>
                      )}
                    </span>
                    <span className="hidden text-[13px] text-info-text sm:inline">
                      {h.group ? `${h.group} · ` : ""}
                      {GAME_NAME[game]}
                    </span>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      )}
    </form>
  );
}
