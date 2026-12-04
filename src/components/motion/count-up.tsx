"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/** Counts from 0 to `value` once on mount. Renders the final value without JavaScript or with reduced motion. */
const FORMATS = {
  int: (n: number) => Math.round(n).toString(),
  time: (n: number) => `${Math.floor(n / 60)} min ${String(Math.round(n % 60)).padStart(2, "0")}`,
};

export function CountUp({ value, as = "int" }: { value: number; as?: keyof typeof FORMATS }) {
  const format = FORMATS[as];
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const state = { n: 0 };
      gsap.to(state, {
        n: value,
        duration: 0.9,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = format(state.n);
        },
      });
    });
    return () => mm.revert();
  });

  return <span ref={ref}>{format(value)}</span>;
}
