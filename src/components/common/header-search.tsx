"use client";

import { Search, X } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";
import { cn } from "@/lib/utils";

/**
 * The magnifier of the menu bar, next to the profile, on every page.
 * It opens a search that follows the game: players (own and favorite accounts first) and the
 * encyclopedia on AoE IV, champions on LoL. Shortcuts: "/" or Ctrl+K.
 */
function Search_({ lol }: { lol: boolean }) {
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
          "grid size-[38px] place-items-center rounded-full border border-border bg-card/60 text-foreground transition-[color,border-color,box-shadow] hover:border-info hover:text-info-text",
          open && "border-info text-info-text shadow-[0_0_0_3px_color-mix(in_oklab,var(--info)_25%,transparent)]",
        )}
      >
        {open ? <X className="size-[18px]" aria-hidden /> : <Search className="size-[18px]" aria-hidden />}
      </button>
      {open && (
        <form
          action={lol ? "/lol/champions" : "/aoe4/recherche"}
          role="search"
          className="fixed inset-x-3 top-16 z-50 animate-in rounded-2xl border border-info/30 bg-popover p-2 shadow-[0_24px_60px_rgb(0_0_0/0.35)] fade-in slide-in-from-top-1 duration-150 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[30rem]"
        >
          <Autocomplete
            source={lol ? "champions" : "aoe4"}
            label={t(lol ? "lolLabel" : "aoe4Label")}
            placeholder={t(lol ? "lolPlaceholder" : "aoe4Placeholder")}
            autoFocus
            listClassName="static mt-2 max-h-[60vh] border-0 bg-transparent p-0 shadow-none"
            inputClassName="h-12 rounded-xl border border-border bg-card px-4 text-base"
          />
          {!lol && <p className="px-2 pt-2 text-xs text-muted-foreground">{t("hint")}</p>}
        </form>
      )}
    </div>
  );
}

function ForPath() {
  const pathname = usePathname();
  // A new page closes the search (the key remounts it).
  return <Search_ key={pathname} lol={pathname.startsWith("/lol")} />;
}

export function HeaderSearch() {
  return (
    <Suspense fallback={<Search_ lol={false} />}>
      <ForPath />
    </Suspense>
  );
}
