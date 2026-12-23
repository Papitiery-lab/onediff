"use client";

import { useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { FavoriteList, useFavs } from "./favorites";

/** The player's WoW Forever favourites (shown at the top of the armory); a plain sentence when there are none. */
export function ForeverMine({ empty, cta }: { empty: string; cta?: string }) {
  const favs = useFavs().filter((f) => f.href.startsWith("/wow/forever/"));
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!ready)
    return <div className="h-32 animate-pulse rounded-xl bg-muted/60" />;
  if (favs.length === 0)
    return (
      <EmptyState
        action={
          cta ? (
            <Link
              href="/wow/forever/personnage"
              className="btn-press inline-flex h-11 items-center bg-brand px-5 font-bold text-on-brand"
            >
              {cta}
            </Link>
          ) : undefined
        }
      >
        {empty}
      </EmptyState>
    );
  return <FavoriteList only="/wow/forever/" />;
}
