"use client";

import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { foldAway } from "./remove-button";
import { toast } from "./toaster";

/** The cross of a chip whose removal is a link (the list lives in the address): folds the chip away, then navigates. */
export function RemoveChipLink({ href, label, done }: { href: string; label: string; done: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const ref = useRef<HTMLAnchorElement>(null);
  return (
    <a
      ref={ref}
      href={href}
      aria-label={label}
      aria-disabled={pending}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (pending) return;
        foldAway(ref.current?.closest<HTMLElement>("[data-removable]") ?? null, true);
        toast(done);
        start(() => router.push(href, { scroll: false }));
      }}
      className="rounded p-1 text-muted-foreground transition-[color,background-color,transform] hover:bg-danger/10 hover:text-danger active:scale-90"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <X className="size-3.5" aria-hidden />}
    </a>
  );
}
