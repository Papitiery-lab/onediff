"use client";

import gsap from "gsap";
import { Loader2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { toast } from "./toaster";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Folds a row away (`data-removable`, or `data-removable="chip"` for a chip in a line), or brings it back. */
export function foldAway(row: HTMLElement | null, away: boolean) {
  if (!row) return;
  if (!away) {
    gsap.killTweensOf(row);
    gsap.set(row, { clearProps: "all" });
    return;
  }
  if (reduced()) gsap.to(row, { opacity: 0.35, duration: 0.15 });
  else if (row.dataset.removable === "chip")
    // A chip in a wrapping line: shrink it, then close the gap sideways.
    gsap
      .timeline()
      .to(row, { scale: 0.8, opacity: 0, duration: 0.18, ease: "power2.in" })
      .set(row, { overflow: "hidden" })
      .to(row, { width: 0, paddingLeft: 0, paddingRight: 0, marginLeft: 0, marginRight: 0, borderWidth: 0, duration: 0.18, ease: "power2.inOut" });
  else
    gsap
      .timeline()
      .to(row, { x: 16, opacity: 0, duration: 0.22, ease: "power2.in" })
      .set(row, { overflow: "hidden" })
      .to(row, { height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0, borderWidth: 0, duration: 0.2, ease: "power2.inOut" });
}

/**
 * The cross of a removable row, inside a server-action form. As soon as it is pressed the row folds away,
 * the cross turns into a spinner, and a confirmation shows; if the server refuses, the row comes back.
 * The row is the closest element marked `data-removable`.
 */
export function RemoveButton({ label, done, className }: { label: string; done: string; className?: string }) {
  const { pending } = useFormStatus();
  const ref = useRef<HTMLButtonElement>(null);
  const was = useRef(false);
  useEffect(() => {
    const row = ref.current?.closest<HTMLElement>("[data-removable]") ?? null;
    if (pending) {
      foldAway(row, true);
      toast(done);
    } else if (was.current) foldAway(row, false);
    was.current = pending;
  }, [pending, done]);
  return (
    <button
      ref={ref}
      aria-label={label}
      disabled={pending}
      className={cn(
        "-m-1.5 grid size-10 place-items-center rounded text-muted-foreground transition-[color,background-color,transform] hover:bg-danger/10 hover:text-danger active:scale-90",
        className,
      )}
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <X className="size-4" aria-hidden />}
    </button>
  );
}
