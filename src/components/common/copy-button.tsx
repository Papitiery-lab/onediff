"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";

/**
 * Puts on the clipboard a text that takes a moment to come. The copy starts within the click, with a promise:
 * Safari refuses one that starts after an answer from the server.
 */
async function copyLater(text: Promise<string>): Promise<void> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    try {
      return await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((x) => new Blob([x], { type: "text/plain" })) })]);
    } catch {
      /* an older browser that wants the text itself */
    }
  }
  await navigator.clipboard.writeText(await text);
}

/** Copies a text (a team export, a rental code) and says so: the icon turns into a tick and a toast appears. The text can be made on the click (a short link). */
export function CopyButton({ text, label, done, className }: { text: string | (() => Promise<string>); label: string; done: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const later = typeof text === "function" ? text() : null;
        try {
          await (later ? copyLater(later) : navigator.clipboard.writeText(text as string));
          setOk(true);
          toast(done);
          setTimeout(() => setOk(false), 1800);
        } catch {
          toast(later ? await later : (text as string));
        }
      }}
      className={cn("inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-info/60 hover:bg-muted", className)}
    >
      {ok ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {label}
    </button>
  );
}
