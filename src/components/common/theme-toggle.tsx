"use client";

import { useLocale } from "next-intl";
import { pick } from "@/i18n/format";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

/** Night (default, the 1DIFF look) / day switch. The choice is kept in this browser. */
const KEY = "theme";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}
const isDark = () => document.documentElement.classList.contains("dark");

export function ThemeToggle() {
  const lang = useLocale();
  const dark = useSyncExternalStore(subscribe, isDark, () => null);
  if (dark === null) return <span className="size-9" />;
  return (
    <button
      type="button"
      aria-label={dark ? pick(lang, "Passer en mode jour", "Switch to light mode") : pick(lang, "Passer en mode nuit", "Switch to dark mode")}
      title={dark ? pick(lang, "Mode jour", "Light mode") : pick(lang, "Mode nuit", "Dark mode")}
      onClick={() => {
        const next = !dark;
        document.documentElement.classList.toggle("dark", next);
        localStorage.setItem(KEY, next ? "dark" : "light");
      }}
      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {dark ? <Sun className="size-5" strokeWidth={1.75} /> : <Moon className="size-5" strokeWidth={1.75} />}
    </button>
  );
}

/** Runs before the first paint so the page never flashes the wrong theme. */
export const themeScript = `try{var t=localStorage.getItem("${KEY}");if(t!=="light")document.documentElement.classList.add("dark")}catch(e){}`;
