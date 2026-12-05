"use client";

import { useEffect, useRef, type ComponentProps } from "react";

/**
 * A <details> menu that closes like a real menu: on a click or tap outside it, on Escape,
 * and when a link inside it is followed (the header stays mounted between pages, so it would stay open).
 */
export function DismissibleDetails(props: ComponentProps<"details">) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onPointerDown = (e: PointerEvent) => {
      if (el.open && !el.contains(e.target as Node)) el.removeAttribute("open");
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !el.open) return;
      el.removeAttribute("open");
      el.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <details
      ref={ref}
      {...props}
      onClick={(e) => {
        props.onClick?.(e);
        if ((e.target as Element).closest("a")) ref.current?.removeAttribute("open");
      }}
    />
  );
}
