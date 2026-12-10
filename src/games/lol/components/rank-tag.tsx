"use client";

import { useEffect, useRef, useState } from "react";
import { RankEmblem } from "./rank-emblem";

const SHORT: Record<string, string> = { IRON: "F", BRONZE: "B", SILVER: "S", GOLD: "G", PLATINUM: "P", EMERALD: "E", DIAMOND: "D", MASTER: "M", GRANDMASTER: "GM", CHALLENGER: "C" };
const DIV: Record<string, string> = { I: "1", II: "2", III: "3", IV: "4" };
type Rank = { tier: string; division: string; lp: number };

/** Small rank of a player (solo/duo, or flex in a flex game): fetched once the tag is on screen, so a closed game costs nothing. */
export function RankTag({ platform, puuid, flex = false, unranked = "–" }: { platform: string; puuid: string; flex?: boolean; unranked?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [rank, setRank] = useState<Rank | null | undefined>(undefined);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        fetch(`/api/lol/rang?platform=${platform}&puuid=${puuid}&queue=${flex ? "flex" : "solo"}`)
          .then((r) => r.json() as Promise<{ rank: Rank | null }>)
          .then((d) => setRank(d.rank))
          .catch(() => setRank(null));
      },
      { rootMargin: "80px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [platform, puuid, flex]);
  const apex = rank && ["MASTER", "GRANDMASTER", "CHALLENGER"].includes(rank.tier);
  return (
    <span ref={ref} className="inline-flex min-w-12 items-center gap-1 text-xs text-muted-foreground" title={rank ? `${rank.tier} ${rank.division} · ${rank.lp} LP` : undefined}>
      {rank ? (
        <>
          <RankEmblem tier={rank.tier} size={16} />
          <span className="font-mono">
            {SHORT[rank.tier] ?? "?"}
            {apex ? "" : DIV[rank.division] ?? ""}
          </span>
        </>
      ) : rank === null ? (
        unranked
      ) : (
        <span className="size-4 animate-pulse rounded-full bg-muted/60" aria-hidden />
      )}
    </span>
  );
}
