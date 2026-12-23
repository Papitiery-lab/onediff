"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toggleFavorite } from "@/app/[locale]/aoe4/builds/actions";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type FavoriteLabels = Record<"add" | "remove" | "signin" | "limit" | "error", string>;

/** The heart of a build. Signed out, it leads to the sign-in page. */
export function FavoriteButton({ id, on: initial, signedIn, labels: L }: { id: string; on: boolean; signedIn: boolean; labels: FavoriteLabels }) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const look = "inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:border-info";
  if (!signedIn)
    return (
      <Link href="/compte" className={look} title={L.signin}>
        <Heart className="size-4" aria-hidden />
        {L.add}
      </Link>
    );
  const click = () =>
    start(async () => {
      setError(null);
      const res = await toggleFavorite(id);
      if (res.ok) setOn(res.on);
      else setError(res.error === "limit" ? L.limit : L.error);
    });
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={on} disabled={pending} onClick={click} className={cn(look, on && "border-danger/50 text-danger")}>
        <Heart className={cn("size-4", on && "fill-current")} aria-hidden />
        {on ? L.remove : L.add}
      </button>
      {error ? <span role="alert" className="text-sm text-danger">{error}</span> : null}
    </span>
  );
}
