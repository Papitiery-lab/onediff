"use client";

import { Star } from "lucide-react";
import { useState, useTransition } from "react";
import { setSc2Favorite } from "@/games/sc2/actions";
import { refreshQuickAccounts } from "@/components/common/use-quick-accounts";
import { cn } from "@/lib/utils";

/** The follow star: flips at once, saves in the background, goes back if the save fails. */
export function FavoriteStar({ id, favorite, addLabel, removeLabel, className }: { id: number; favorite: boolean; addLabel: string; removeLabel: string; className: string }) {
  const [on, setOn] = useState(favorite);
  const [, start] = useTransition();
  const label = on ? removeLabel : addLabel;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      className={cn(className, on && "border-mustard/60 text-mustard-text")}
      onClick={() => {
        const next = !on;
        setOn(next);
        start(async () => {
          const ok = await setSc2Favorite(id, next).catch(() => false);
          if (!ok) setOn(!next);
          else refreshQuickAccounts();
        });
      }}
    >
      <Star className={cn("size-4 transition-transform", on && "fill-current")} aria-hidden />
    </button>
  );
}
