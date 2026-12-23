"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** The sticky row of anchors of a long page: the section being read is bold with a 2 px underline. */
export function SectionTabs({ label, items }: { label: string; items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const onScroll = () => {
      let cur = items[0]?.id;
      for (const i of items) {
        const el = document.getElementById(i.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.35) cur = i.id;
      }
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);
  return (
    <nav aria-label={label} className="sticky top-[var(--page-bar-top)] z-10 -mx-4 border-b border-border bg-background/95 px-4 backdrop-blur-md">
      <ul className="flex gap-1 overflow-x-auto py-1 [scrollbar-width:none]">
        {items.map((s) => (
          <li key={s.id} className="shrink-0">
            <a
              href={`#${s.id}`}
              aria-current={active === s.id ? "true" : undefined}
              className={cn("flex min-h-11 items-center border-b-2 px-3 text-sm md:min-h-9", active === s.id ? "border-current font-bold text-foreground" : "border-transparent text-muted-foreground hover:border-current hover:text-foreground")}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
