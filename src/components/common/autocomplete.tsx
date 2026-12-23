"use client";

import { Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Source, Suggestion } from "@/app/api/suggestions/route";
import { fuzzyRank } from "@/lib/fuzzy";
import { cn } from "@/lib/utils";
import { useQuickAccounts, useQuickRiot } from "./use-quick-accounts";
import { AOE4_NAV } from "@/games/aoe4/nav";
import { GameTile } from "@/components/common/game-tile";
import { GAME_NAME } from "@/components/common/game-names";
import { useFavs } from "@/games/wow/components/favorites";

/** Every page of the game's menu, in the visitor's language, for "Go to" in the header search. */
function useSitePages(enabled: boolean): (Suggestion & { tab: string })[] {
  const t = useTranslations("Nav");
  return useMemo(() => {
    if (!enabled) return [];
    const tr = (k: string) => t(k as Parameters<typeof t>[0]);
    return AOE4_NAV.tabs.flatMap((tab) =>
      (tab.links ?? []).map((l) => ({ label: tr(l.label), href: l.href, detail: l.desc ? tr(l.desc) : undefined, tab: tr(tab.label) })),
    );
  }, [enabled, t]);
}

/**
 * A search input with suggestions under it, as you type, forgiving typos.
 * Drop it in place of the `<input>` of an existing form: Enter without a pick still submits the form.
 * Picking opens the suggestion, or with `pick="submit"` fills the field and submits (filters, rankings, adding an account).
 */
export function Autocomplete({
  source,
  name = "q",
  defaultValue,
  placeholder,
  label,
  pick = "open",
  send = "value",
  firstOnEnter = false,
  className,
  inputClassName,
  listClassName,
  type = "search",
  quick = true,
  autoFocus = false,
}: {
  source: Source;
  name?: string;
  defaultValue?: string;
  placeholder?: string;
  label: string;
  pick?: "open" | "submit";
  /** With pick="submit": send the suggestion's value (a profile id) or its label (a name). */
  send?: "value" | "label";
  /** Enter picks the first suggestion when none is highlighted (fields that only accept a pick, like an id). */
  firstOnEnter?: boolean;
  className?: string;
  inputClassName?: string;
  listClassName?: string;
  type?: "search" | "text";
  /** Player searches: offer the player's own and favorite accounts first, even before typing. */
  quick?: boolean;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const t = useTranslations("Autocomplete");
  const locale = useLocale();
  const id = useId();
  const [q, setQ] = useState(defaultValue ?? "");
  const [hits, setHits] = useState<Suggestion[]>([]);
  const [loadedFor, setLoadedFor] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const min = source === "joueurs-aoe4" || source === "joueurs-sc2" ? 3 : 2;
  const query = q.trim();
  const players = source === "joueurs-aoe4" || source === "aoe4";
  const sc2 = source === "joueurs-sc2";
  const all = source === "tout";
  const accounts = useQuickAccounts((players || sc2 || all) && quick, sc2 ? "sc2" : "aoe4");
  const sc2Accounts = useQuickAccounts(false, "sc2"); // SC2 is paused (PAUSED_GAMES): no SC2 account in the home search
  // LoL search: the player's own and favorite Riot IDs, all before typing; on the home search only those that match.
  const riotGame = source === "tft" || source === "joueurs-tft" ? "tft" : "lol";
  const riotOnly = source === "lol" || source === "joueurs-lol" || riotGame === "tft";
  const riot = useQuickRiot((riotOnly || source === "tout") && quick);
  // WoW character search: the visitor's favorite characters and guilds (kept in this browser and account), all of them before typing, then those that match.
  const wowFavs = useFavs(source === "wow" || all);
  // The header search also finds the site's pages: "simu" leads to the simulator.
  const sitePages = useSitePages(source === "aoe4");
  const pages = useMemo<Suggestion[]>(() => {
    if (query.length < 2 || !sitePages.length) return [];
    return fuzzyRank(query, sitePages, (p) => [p.label, p.tab], (p) => p.label, 3).map((p) => ({
      label: p.label,
      href: p.href,
      detail: p.detail,
      group: t("goTo"),
    }));
  }, [query, sitePages, t]);
  // Own and favorite accounts: all of them before typing, then those that match, always on top.
  const pinned = useMemo<Suggestion[]>(() => {
    if (source === "wow") {
      const favs = wowFavs.map((f) => ({ label: f.label, href: f.href, detail: f.sub, group: t("favorite") }));
      return query ? fuzzyRank(query, favs, (x) => [x.label, x.detail ?? ""], (x) => x.label, 6) : favs.slice(0, 8);
    }
    if (all) {
      // The one search of the site (home and header): own accounts first, then favorites, from every game.
      const rank = (g: string) => (g === t("mine") ? 0 : 1);
      const everyone: Suggestion[] = [
        ...accounts.map((a) => ({ label: a.name, href: `/aoe4/joueurs/${a.profileId}`, value: String(a.profileId), icon: a.avatar, group: t(a.kind === "mine" ? "mine" : "favorite"), game: "aoe4" })),
        ...sc2Accounts.map((a) => ({ label: a.name, href: `/sc2/joueurs/${a.profileId}`, value: String(a.profileId), icon: a.avatar, group: t(a.kind === "mine" ? "mine" : "favorite"), game: "sc2" })),
        ...riot.map((r) => ({ label: r.name, href: r.lol, group: t(r.kind === "mine" ? "mine" : "favorite"), game: "lol" })),
        ...wowFavs.map((f) => ({ label: f.label, href: f.href, detail: f.sub, group: t("favorite"), game: "wow" })),
      ].sort((a, b) => rank(a.group ?? "") - rank(b.group ?? ""));
      return query ? fuzzyRank(query, everyone, (x) => [x.label, x.detail ?? ""], (x) => x.label, 5) : everyone.slice(0, 8);
    }
    if (riotOnly) {
      const mine = riot.map((r) => ({ label: r.name, href: r[riotGame], group: t(r.kind === "mine" ? "mine" : "favorite"), game: riotGame }));
      return query ? fuzzyRank(query, mine, (x) => [x.label], (x) => x.label, 4) : mine.slice(0, 8);
    }
    const list = accounts.map((a) => ({
      label: a.name,
      href: `/${sc2 ? "sc2" : "aoe4"}/joueurs/${a.profileId}`,
      value: String(a.profileId),
      icon: a.avatar,
      group: t(a.kind === "mine" ? "mine" : "favorite"),
    }));
    return query ? fuzzyRank(query, list, (x) => [x.label], (x) => x.label, 4) : list.slice(0, 8);
  }, [accounts, sc2Accounts, all, riot, riotOnly, riotGame, wowFavs, source, sc2, query, t]);

  useEffect(() => {
    if (query.length < min) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggestions?source=${source}&q=${encodeURIComponent(query)}&lang=${locale}`, { signal: ctrl.signal });
        setHits(((await res.json()) as { hits: Suggestion[] }).hits);
        setLoadedFor(query);
        setActive(-1);
      } catch {
        /* aborted or offline: keep the last list */
      }
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, source, min, locale]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const choose = (h: Suggestion) => {
    setOpen(false);
    if (pick === "open") return router.push(h.href);
    setQ(h.label);
    // The form reads the field now, before React shows the label: send the value (an id) when there is one.
    if (input.current) input.current.value = send === "value" ? (h.value ?? h.label) : h.label;
    input.current?.form?.requestSubmit();
  };

  const searching = query.length >= min;
  const loading = searching && loadedFor !== query;
  const top = [...pages, ...pinned];
  const list = [...top, ...(searching ? hits.filter((h) => !top.some((p) => p.href === h.href)) : [])];
  const shown = open && (searching || top.length > 0);
  return (
    <div ref={box} className={cn("relative", className)}>
      <input
        ref={input}
        type={type}
        name={name}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, list.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, -1));
          } else if (e.key === "Escape") setOpen(false);
          else if (e.key === "Enter" && shown && !loading) {
            const h = list[active] ?? (firstOnEnter ? list[0] : undefined);
            if (h) {
              e.preventDefault();
              choose(h);
            }
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={shown}
        aria-controls={id}
        aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        className={cn("w-full focus:border-info", inputClassName)}
      />
      {shown && (
        <ul
          id={id}
          role="listbox"
          aria-label={label}
          className={cn(
            "absolute inset-x-0 top-full z-[var(--z-popover)] mt-1.5 max-h-96 min-w-64 animate-in overflow-auto rounded-xl border border-info/25 bg-info-surface p-1 text-left text-sm shadow-[0_18px_48px_rgb(0_0_0/0.3)] fade-in slide-in-from-top-1 duration-150",
            listClassName,
          )}
        >
          {loading && list.length === 0 ? (
            <li className="flex items-center gap-2 px-3 py-2.5 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> {t("searching")}
            </li>
          ) : !loading && list.length === 0 ? (
            <li className="px-3 py-2.5 text-muted-foreground">{t("empty", { query })}</li>
          ) : (
            list.map((h, i) => (
              <li key={h.href} id={`${id}-${i}`} role="option" aria-selected={i === active}>
                <a
                  href={h.href}
                  onMouseEnter={() => setActive(i)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    // Runs on click only; the compiler mistakes this handler inside .map for render code.
                    // eslint-disable-next-line react-hooks/refs
                    choose(h);
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors",
                    i === active && "bg-info/15 shadow-[inset_3px_0_0_var(--info)]",
                    loading && i >= top.length && "opacity-60",
                  )}
                >
                  {all && h.game && !h.icon && <GameTile game={h.game} className="size-7 shrink-0 rounded-md" />}
                  {h.icon && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={h.icon} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md" />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{h.label}</span>
                    {h.detail && <span className="ml-2 text-xs text-muted-foreground">{h.detail}</span>}
                  </span>
                  {/* The game's name shows even when the result has no group (LoL champions, audit 23/12). */}
                  {(h.group || (all && h.game && GAME_NAME[h.game])) && (
                    <span className="shrink-0 text-xs text-info-text">{[h.group, all && h.game ? GAME_NAME[h.game] : ""].filter(Boolean).join(" · ")}</span>
                  )}
                </a>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
