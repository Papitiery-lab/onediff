"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A page section whose title folds it on phones only (audit 23/12: signed-in pages ran to 6 to 15 screens). The whole content is in the page
 * either way (details/summary): on a wide screen it stays open, on a phone it starts folded unless `open` says otherwise.
 * `id` lets a link like #badges open it (the browser opens a details that holds its target).
 */
export function FoldSection({ id, title, titleClassName, className, open = false, children }: { id?: string; title: ReactNode; titleClassName?: string; className?: string; open?: boolean; children: ReactNode }) {
  const [isOpen, setOpen] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of the screen width after hydration
    if (!open && window.matchMedia("(max-width: 767px)").matches) setOpen(false);
  }, [open]);
  return (
    <details id={id} open={isOpen} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)} className={cn("group scroll-mt-24", className)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 border-b border-border pb-1 md:pointer-events-none md:cursor-default md:border-0 [&::-webkit-details-marker]:hidden">
        <h2 className={cn("text-lg font-semibold", titleClassName)}>{title}</h2>
        <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 md:hidden" />
      </summary>
      <div className="space-y-3 pt-3">{children}</div>
    </details>
  );
}
