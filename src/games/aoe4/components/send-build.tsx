"use client";

import { Smartphone } from "lucide-react";
import { toast } from "@/components/common/toaster";

/**
 * Sends the build's address to another device (Martin, 23/12, after aoe4guides' "send to phone"): the system's share
 * sheet where there is one, else the link is copied. The page opened there carries the same timer.
 */
export function SendBuild({ title, label, copied }: { title: string; label: string; copied: string }) {
  const send = async () => {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast(copied);
      }
    } catch {
      /* the share sheet was closed */
    }
  };
  return (
    <button type="button" onClick={send} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">
      <Smartphone className="size-4" aria-hidden />
      {label}
    </button>
  );
}
