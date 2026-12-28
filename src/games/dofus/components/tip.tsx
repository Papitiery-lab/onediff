"use client";

import { useEffect, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";

/** The card shown for one thing (a spell, a fighter): where it hangs from, and if a finger opened it. */
type Tip = { id: number; left: number; top: number; bottom: number; width: number; touch: boolean };
const WIDTH = 336;
/** Height a full card asks for. */
const ROOM = 380;
/** Time before it opens under a mouse, and under a finger that stays. */
const [HOVER, HOLD] = [180, 420];

/** A card that opens at a hover, a keyboard focus, or a long press. `bind`: what goes on each button. */
export function useTip() {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (el: Element, id: number, touch: boolean) => { const { left, top, bottom, width } = el.getBoundingClientRect(); setTip({ id, left, top, bottom, width, touch }); };
  const stop = () => clearTimeout(timer.current);
  const close = () => { stop(); setTip(null); };
  const bind = (id: number) => ({
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const el = e.currentTarget; stop(); timer.current = setTimeout(() => show(el, id, false), tip ? 0 : HOVER); },
    onPointerLeave: (e: PointerEvent) => { if (e.pointerType === "mouse") close(); else stop(); },
    onPointerDown: (e: PointerEvent) => { held.current = false; if (e.pointerType === "mouse") return; const el = e.currentTarget; stop(); timer.current = setTimeout(() => { held.current = true; show(el, id, true); }, HOLD); },
    onPointerUp: stop,
    onPointerCancel: stop,
    onFocus: (e: FocusEvent) => { if (e.currentTarget.matches(":focus-visible")) show(e.currentTarget, id, false); },
    onBlur: () => setTip((x) => (x?.touch ? x : null)),
    onContextMenu: (e: MouseEvent) => { if (held.current) e.preventDefault(); },
    // The finger that held the button does not press it too.
    onClickCapture: (e: MouseEvent) => { if (held.current) { held.current = false; e.preventDefault(); e.stopPropagation(); } },
  });
  return { tip, bind, close, open: show };
}
export type Bind = ReturnType<typeof useTip>["bind"];

/** The card itself, above what it tells about. A finger closes it by touching anywhere else. */
export function TipCard({ tip, label, onClose, children }: { tip: Tip; label: string; onClose: () => void; children: ReactNode }) {
  const wide = typeof window === "undefined" ? WIDTH : Math.min(WIDTH, window.innerWidth - 16);
  const left = typeof window === "undefined" ? 0 : Math.min(Math.max(8, tip.left + tip.width / 2 - wide / 2), window.innerWidth - wide - 8);
  const tall = typeof window === "undefined" ? 0 : window.innerHeight;
  // Above what it tells about; below when there is little room above and more under.
  const under = tip.top < ROOM && tall - tip.bottom > tip.top;
  const place = under ? { top: tip.bottom + 8, maxHeight: Math.max(160, tall - tip.bottom - 16) } : { bottom: tall - tip.top + 8, maxHeight: Math.max(160, tip.top - 16) };
  return (
    <>
      {tip.touch && <div className="fixed inset-0 z-40" onPointerDown={onClose} aria-hidden />}
      <div role="tooltip" aria-label={label} style={{ left, width: wide, ...place }} className={`fixed z-50 space-y-2 overflow-y-auto rounded-xl border border-white/25 bg-[#160d12] p-3 text-left shadow-2xl ${tip.touch ? "" : "pointer-events-none"}`}>{children}</div>
    </>
  );
}
