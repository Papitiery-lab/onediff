"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One line of a long list, whose details open with a tap on phones only: on a wide screen everything shows, as before.
 * The details are in the page either way. `head`: phrasing content (it sits in a button).
 */
export function FoldRow({ head, children, className, bodyClassName }: { head: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={className}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="flex min-h-11 w-full items-center gap-3 text-left md:hidden">
        {head}
        <ChevronDown aria-hidden className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <div className="hidden items-start gap-3 md:flex">{head}</div>
      <div id={id} className={cn(!open && "max-md:hidden", bodyClassName)}>{children}</div>
    </div>
  );
}
