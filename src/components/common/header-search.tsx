"use client";

import { Search, X } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";
import { cn } from "@/lib/utils";

/**
 * The magnifier of the menu bar, next to the profile, on every page.
 * It opens the same search as the home page (all games, own and favorite accounts first). Shortcuts: "/" or Ctrl+K.
 */
function Search_() {
  const t = useTranslations("HeaderSearch");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable=true]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t(open ? "close" : "open")}
        title={t("shortcut")}
        className={cn(
          "grid size-[38px] place-items-center rounded-full bg-transparent text-foreground transition-colors hover:bg-info-surface hover:text-info-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info",
          open && "border-info text-info-text shadow-[0_0_0_3px_color-mix(in_oklab,var(--info)_25%,transparent)]",
        )}
      >
        {open ? <X className="size-[18px]" aria-hidden /> : <Search className="size-[18px]" aria-hidden />}
      </button>
      {open && (
        <form
          action="/aoe4/recherche"
          role="search"
          className="fixed inset-x-3 top-16 z-50 animate-in rounded-2xl border border-info/30 bg-popover p-2 shadow-[0_24px_60px_rgb(0_0_0/0.35)] fade-in slide-in-from-top-1 duration-150 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[30rem]"
        >
          <Autocomplete
            source="tout"
            label={t("label")}
            placeholder={t("placeholder")}
            autoFocus
            firstOnEnter
            listClassName="static mt-2 max-h-[60vh] border-0 bg-transparent p-0 shadow-none"
            inputClassName="h-12 rounded-xl border border-border bg-card px-4 text-base"
          />
        </form>
      )}
    </div>
  );
}

function ForPath() {
  const pathname = usePathname();
  // A new page closes the search (the key remounts it).
  return <Search_ key={pathname} />;
}

export function HeaderSearch() {
  return (
    <Suspense fallback={<Search_ />}>
      <ForPath />
    </Suspense>
  );
}

/**
 * Phones: a round search button that stays in reach of the thumb, above the bottom bar (Martin, 10/12: "I lose the search
 * bar when I enter a game"). It opens the very same search as the magnifier of the header, wherever the page is scrolled.
 */
export function SearchFab() {
  const t = useTranslations("HeaderSearch");
  const pathname = usePathname();
  // The home page has its own big search field.
  if (pathname === "/") return null;
  return (
    <button
      type="button"
      aria-label={t("open")}
      onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
      className="fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 grid size-12 place-items-center rounded-full border border-info/50 bg-popover text-info-text shadow-[0_8px_24px_rgb(0_0_0/0.35)] transition-transform active:scale-95 md:hidden"
    >
      <Search className="size-5" aria-hidden />
    </button>
  );
}
