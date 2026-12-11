"use client";

import { useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Autocomplete } from "@/components/common/autocomplete";

/**
 * One search for every game, the same as the one of the header (source "tout": own and favorite accounts first,
 * then players, units, champions… of every game). Here it is big, with the logo's stacked shadow and colour band.
 */
export function HomeSearch() {
  const t = useTranslations("HomeSearch");
  const box = useRef<HTMLFormElement>(null);

  // "/" goes to this search, before the header's own shortcut (capture phase on window).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const field = box.current?.querySelector("input");
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable=true]");
      if (e.key !== "/" || typing || e.metaKey || e.ctrlKey || !field?.offsetParent) return;
      e.preventDefault();
      e.stopPropagation();
      field.focus();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <form ref={box} role="search" action="/aoe4/recherche" className="relative w-full">
      {/* The logo's stacked shadow and its four-colour band under the field (Martin, 06/12). */}
      <div className="search-stack relative rounded-2xl">
        <Search className="pointer-events-none absolute top-1/2 left-5 z-10 size-5 -translate-y-1/2 text-info sm:left-6 sm:size-6" aria-hidden />
        <Autocomplete
          source="tout"
          label={t("label")}
          placeholder={t("placeholder")}
          firstOnEnter
          listClassName="mt-2.5 max-h-[70vh] rounded-[14px] p-1.5"
          inputClassName="block h-16 w-full rounded-2xl border border-info bg-info-surface pr-6 pl-14 text-lg caret-info placeholder:text-muted-foreground focus:outline-none sm:h-[76px] sm:pr-16 sm:pl-[62px] sm:text-xl [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd
          aria-hidden
          title={t("shortcut")}
          className="pointer-events-none absolute top-[38px] right-5 hidden -translate-y-1/2 rounded-md border border-info/40 px-2 py-0.5 font-mono text-sm text-info-text sm:block"
        >
          /
        </kbd>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] overflow-hidden rounded-b-2xl"
          style={{ background: "linear-gradient(90deg, #ff8f1f 0 25%, #f6b52a 25% 50%, #c8401c 50% 75%, #ff2f7d 75% 100%)" }}
        />
      </div>
    </form>
  );
}
