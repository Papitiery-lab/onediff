"use client";

import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * The motion of the whole site, in one place (Martin, 05/12: « il manque des animations aux clics »,
 * « un peu plus d'animation sympa sans que ce soit trop »):
 * - every click gets a visible answer: a small press bounce and a blue ring on buttons, tabs, filters,
 *   cards and links, and a progress bar at the top as soon as a link or a search leaves the page;
 * - cards and grid tiles rise in, a few at a time, as they come into view;
 * - big numbers (`.score`, `[data-count]`) count up, rank badges pop in.
 * Nothing moves for people who ask for less motion (prefers-reduced-motion).
 */

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const PRESSABLE = 'a[href], button:not(:disabled), [role="button"], [role="tab"], summary, label:has(> input)';
// Tiles and cards that rise in. Nothing inside <details> or a table: they can be hidden or very long.
// Nor inside [data-still]: a form being filled shows at once.
const REVEAL = 'main :is(ul, ol, div).grid > *, main [data-slot="card"], main .logo-stack, main .shadow-stack';
const COUNT = "main .score, main [data-count]";
const BADGE = "main .rank-badge";

/** A short press bounce and a ring that spreads out, from the element under the pointer. */
function press(e: PointerEvent) {
  if (e.button !== 0 || reduced()) return;
  const el = (e.target as Element | null)?.closest<HTMLElement>(PRESSABLE);
  if (!el || el.closest("[data-no-press]")) return;
  if (getComputedStyle(el).display === "inline") return; // a link inside a sentence
  const big = el.offsetWidth > 240 || el.offsetHeight > 120;
  el.animate([{ scale: 1 }, { scale: big ? 0.985 : 0.94, offset: 0.35 }, { scale: big ? 1.004 : 1.03, offset: 0.7 }, { scale: 1 }], {
    duration: big ? 320 : 280,
    easing: "ease-out",
  });
  const info = getComputedStyle(document.documentElement).getPropertyValue("--info").trim() || "#3d8bff";
  el.animate(
    [
      { outline: `2px solid ${info}aa`, outlineOffset: "0px" },
      { outline: `2px solid ${info}00`, outlineOffset: big ? "6px" : "5px" },
    ],
    { duration: 420, easing: "ease-out" },
  );
}

/** Integers written with spaces between thousands ("6 852"), nothing else. */
function countable(el: HTMLElement) {
  if (el.childNodes.length !== 1 || el.firstChild?.nodeType !== Node.TEXT_NODE) return null;
  const text = el.textContent ?? "";
  if (!/^\d{1,3}([\s  ]\d{3})*$|^\d+$/.test(text.trim())) return null;
  const n = Number(text.replace(/\D/g, ""));
  if (n < 10) return null;
  const sep = text.match(/[\s  ]/)?.[0];
  return { n, text, sep };
}

/**
 * Never touches the text itself: the server-rendered text may not be hydrated yet, and React would
 * then see a different text (error #418). The counting number is drawn over it from an attribute
 * (`.counting` in globals.css) and removed at the end.
 */
function countUp(el: HTMLElement) {
  const c = countable(el);
  if (!c) return;
  const v = { n: 0 };
  const format = (x: number) => {
    const s = String(Math.round(x));
    return c.sep ? s.replace(/\B(?=(\d{3})+(?!\d))/g, c.sep) : s;
  };
  el.dataset.shown = format(0);
  el.classList.add("counting");
  gsap.to(v, {
    n: c.n,
    duration: Math.min(1.2, 0.5 + c.n / 4000),
    ease: "power2.out",
    onUpdate: () => {
      el.dataset.shown = format(v.n);
    },
    onComplete: () => {
      el.classList.remove("counting");
      delete el.dataset.shown;
    },
  });
}

/** Elements of `selector` not seen yet, without those nested in another one (a grid inside a card). */
function fresh(root: ParentNode, selector: string) {
  const all = [...root.querySelectorAll<HTMLElement>(selector)].filter((el) => !el.dataset.motion && !el.closest("details, table, [hidden], [data-still]"));
  const set = new Set(all);
  return all.filter((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false;
    return true;
  });
}

const inView = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight;
};

/**
 * Prepares what is new in the page. On the first load, what is already on screen was painted by the
 * server: it stays as it is, only what is further down will rise in.
 */
function enhance(firstLoad: boolean) {
  const items = fresh(document, REVEAL);
  const counts = [...document.querySelectorAll<HTMLElement>(COUNT)].filter((el) => !el.dataset.motion);
  const badges = [...document.querySelectorAll<HTMLElement>(BADGE)].filter((el) => !el.dataset.motion);
  for (const el of [...items, ...counts, ...badges]) el.dataset.motion = "1";

  const rise = items.filter((el) => !(firstLoad && inView(el)));
  if (rise.length) {
    gsap.set(rise, { opacity: 0, y: 14 });
    ScrollTrigger.batch(rise, {
      start: "top 96%",
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", stagger: 0.05, overwrite: true, clearProps: "transform,opacity" }),
    });
  }
  for (const el of counts) {
    if (firstLoad && inView(el)) continue;
    ScrollTrigger.create({ trigger: el, start: "top 98%", once: true, onEnter: () => countUp(el) });
  }
  for (const el of badges) {
    if (firstLoad && inView(el)) continue;
    gsap.set(el, { opacity: 0, scale: 0.6, rotation: -8 });
    ScrollTrigger.create({
      trigger: el,
      start: "top 98%",
      once: true,
      onEnter: () => gsap.to(el, { opacity: 1, scale: 1, rotation: 0, duration: 0.5, ease: "back.out(2.2)", clearProps: "transform,opacity" }),
    });
  }
}

/** The thin bar in the logo's colours at the very top, from the click until the next page is there. */
function useProgress(bar: React.RefObject<HTMLDivElement | null>, key: string) {
  const running = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const start = () => {
      if (!bar.current || reduced()) return;
      running.current?.kill();
      gsap.set(bar.current, { opacity: 1, scaleX: 0 });
      running.current = gsap
        .timeline()
        .to(bar.current, { scaleX: 0.7, duration: 1.2, ease: "power2.out" })
        .to(bar.current, { scaleX: 0.92, duration: 6, ease: "power1.out" })
        .to(bar.current, { opacity: 0, duration: 0.3 });
    };
    const onClick = (e: MouseEvent) => {
      // Capture phase: next/link cancels the native click afterwards, on its own.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page or a hash
      start();
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (!e.defaultPrevented && form.method.toLowerCase() === "get") start();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
    };
  }, [bar]);

  // The new page is there: fill the bar and fade it out.
  useEffect(() => {
    if (!running.current || !bar.current) return;
    running.current.kill();
    running.current = gsap
      .timeline()
      .to(bar.current, { scaleX: 1, duration: 0.2, ease: "power1.out" })
      .to(bar.current, { opacity: 0, duration: 0.25 });
  }, [key, bar]);
}

function Layer() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const key = `${pathname}?${search}`;
  const bar = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useProgress(bar, key);

  useEffect(() => {
    document.addEventListener("pointerdown", press, { passive: true });
    // A <details> that opens or a page that grows: let the scroll triggers measure again.
    const refresh = () => ScrollTrigger.refresh();
    document.addEventListener("toggle", refresh, true);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("toggle", refresh, true);
    };
  }, []);

  // Before paint on every page change, then for what streams in later (Suspense).
  useLayoutEffect(() => {
    if (reduced()) return;
    const firstLoad = first.current;
    first.current = false;
    const ctx = gsap.context(() => enhance(firstLoad));
    const main = document.querySelector("main");
    let timer: number | undefined;
    const obs = new MutationObserver(() => {
      ctx.add(() => enhance(false));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    if (main) obs.observe(main, { childList: true, subtree: true });
    return () => {
      obs.disconnect();
      window.clearTimeout(timer);
      ctx.revert();
    };
  }, [key]);

  return (
    <div
      ref={bar}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] origin-left opacity-0"
      style={{ background: "linear-gradient(to right, #ff8f1f, #f6b52a, #c8401c, #ff2f7d)", transform: "scaleX(0)" }}
    />
  );
}

export function MotionLayer() {
  return (
    <Suspense fallback={null}>
      <Layer />
    </Suspense>
  );
}
