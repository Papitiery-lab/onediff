"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

const FADE = {
  none: undefined,
  right: "linear-gradient(to right, black calc(100% - 48px), transparent)",
  left: "linear-gradient(to right, transparent, black 48px)",
  both: "linear-gradient(to right, transparent, black 48px, black calc(100% - 48px), transparent)",
};

/**
 * A row of tabs that scrolls sideways on small screens: the edges fade only where more tabs hide,
 * and the current tab (aria-current) is scrolled into view.
 */
export function ScrollRow({ className, style, children, ...props }: ComponentProps<"nav">) {
  const ref = useRef<HTMLElement>(null);
  const [fade, setFade] = useState<keyof typeof FADE>("none");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const current = el.querySelector<HTMLElement>("[aria-current=page]");
    // Centre the current tab without moving the page vertically.
    if (current && el.scrollWidth > el.clientWidth)
      el.scrollLeft = current.offsetLeft - (el.clientWidth - current.offsetWidth) / 2;
    const update = () => {
      const left = el.scrollLeft > 4;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
      setFade(left && right ? "both" : left ? "left" : right ? "right" : "none");
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [children]);

  return (
    <nav
      ref={ref}
      {...props}
      className={cn("relative overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}
      style={{ ...style, maskImage: FADE[fade], WebkitMaskImage: FADE[fade] }}
    >
      {children}
    </nav>
  );
}
