"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** A statistics block that is closed on phones until its title is tapped, and always open from sm up (server and browser render the same markup). */
export function FoldedBlock({ title, hint, className, children }: { title: string; hint?: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={cn("flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5", className)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex min-h-10 w-full items-center justify-between gap-2 text-left sm:pointer-events-none">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-muted-foreground transition-transform sm:hidden", open && "rotate-180")} />
      </button>
      <div className={cn("flex min-w-0 flex-col gap-3", !open && "max-sm:hidden")}>
        {hint && <p className="-mt-2 text-[13px] text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </section>
  );
}
