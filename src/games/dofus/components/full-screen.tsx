"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize, Minimize, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** The bars and panels laid over the arena. */
export const GLASS = "rounded-xl border border-white/15 bg-[#160d12]/90 shadow-lg";
export const ICON_BUTTON = cn(GLASS, "grid size-11 shrink-0 place-items-center text-foreground hover:border-white/50 aria-pressed:border-info aria-expanded:border-info");

/**
 * A fight takes the whole page: the site around it is hidden and set aside for the keyboard and screen readers. An iPhone gives no page
 * the real full screen, so this never depends on it. Always in the night colours, the arena being lit by torches.
 */
export function FullPage({ label, children }: { label: string; children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = document.createElement("div");
    document.body.append(el);
    const aside = [...document.body.children].filter((x): x is HTMLElement => x instanceof HTMLElement && x !== el && !x.inert && x.getAttribute("aria-live") === null && x.tagName !== "SCRIPT");
    for (const x of aside) x.inert = true;
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHost(el);
    return () => {
      for (const x of aside) x.inert = false;
      document.documentElement.style.overflow = before;
      if (document.fullscreenElement) void document.exitFullscreen();
      el.remove();
      setHost(null);
    };
  }, []);
  return host && createPortal(<main aria-label={label} className="fight-page dark fixed inset-0 z-[var(--z-modal)] overflow-hidden bg-[#160d12] text-foreground">{children}</main>, host);
}

/** The browser's own full screen, where it exists. */
export function FullScreenButton({ labels, className }: { labels: { on: string; off: string }; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const see = () => setOn(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", see);
    return () => document.removeEventListener("fullscreenchange", see);
  }, []);
  if (typeof document === "undefined" || !document.fullscreenEnabled) return null;
  const text = on ? labels.off : labels.on;
  const Icon = on ? Minimize : Maximize;
  return <button type="button" aria-label={text} title={text} onClick={() => void (on ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})} className={cn(ICON_BUTTON, className)}><Icon className="size-5" aria-hidden /></button>;
}

/** A panel over the arena: from the bottom on a phone, on the left of a large screen. Escape, the cross or the arena close it. */
export function Panel({ title, close, onClose, children }: { title: string; close: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const leave = useRef(onClose);
  useEffect(() => { leave.current = onClose; });
  useEffect(() => {
    const from = document.activeElement;
    box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") leave.current(); };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true }); };
  }, []);
  return (
    <>
      <div className="absolute inset-0 z-20 bg-black/40 lg:bg-transparent" onClick={onClose} aria-hidden />
      <div ref={box} tabIndex={-1} role="dialog" aria-label={title} className="fight-panel absolute z-30 flex flex-col border border-white/20 bg-[#160d12] shadow-2xl outline-none">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/15 py-1.5 pr-1.5 pl-4">
          <h2 className="truncate text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={close} title={close} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10"><X className="size-5" aria-hidden /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-4">{children}</div>
      </div>
    </>
  );
}

/** Height of a bar laid over the arena, kept up to date. */
export function useHeight() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!node) return;
    const see = new ResizeObserver(() => setHeight(node.getBoundingClientRect().height));
    see.observe(node);
    return () => see.disconnect();
  }, [node]);
  return [setNode, height] as const;
}
