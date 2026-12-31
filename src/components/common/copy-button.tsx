"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";

/** Copies a text (a team export, a rental code) and says so: the icon turns into a tick and a toast appears. */
export function CopyButton({ text, label, done, className }: { text: string; label: string; done: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          toast(done);
          setTimeout(() => setOk(false), 1800);
        } catch {
          toast(text);
        }
      }}
      className={cn("inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-info/60 hover:bg-muted", className)}
    >
      {ok ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {label}
    </button>
  );
}
