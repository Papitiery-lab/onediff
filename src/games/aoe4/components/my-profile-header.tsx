/* eslint-disable @next/next/no-img-element -- avatar from Steam via aoe4world */
import { CountryFlag } from "@/components/common/country-flag";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import type { Player } from "@/games/aoe4/aoe4world/types";
import { RankBadge } from "./rank-badge";

const LADDERS = [
  ["rm_solo", "solo"],
  ["rm_team", "team"],
] as const;

async function Ranks({ p, size }: { p: Player; size: number }) {
  const t = await getTranslations("Aoe4MyAccounts");
  return (
    <div className="flex gap-6">
      {LADDERS.map(([k, label]) => {
        const m = p.modes[k];
        return (
          <div key={k} className="flex items-center gap-3">
            <RankBadge level={m?.rank_level} size={size} label={false} />
            <div>
              <p className="text-xs text-muted-foreground">{t(label)}</p>
              <p className="font-mono text-lg font-semibold tabular-nums">{m?.rating ?? "—"}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Top of the "Moi" pages: avatar, name, and the solo and team ranks of the season.
 * With several accounts added up, "All my accounts" and their names (each account's ranks are on its thumbnail).
 * `aside` (the account thumbnails) takes the place of the ranks, on the right; under the name on mobile.
 */
export async function MyProfileHeader({ ids, aside }: { ids: number[]; aside?: ReactNode }) {
  const players = (await Promise.all(ids.map((id) => getPlayer(id).catch(() => null)))).filter((p) => p !== null);
  const p = players[0];
  if (!p) return null;
  const t = await getTranslations("Aoe4MyAccounts");
  const several = players.length > 1;
  return (
    <header key={ids.join("-")} className="animate-in fade-in zoom-in-95 duration-300 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card px-4 py-3">
      {p.avatars?.medium ? (
        <img src={p.avatars.medium} alt="" width={48} height={48} className="size-12 rounded-full" />
      ) : (
        <span className="grid size-12 place-items-center rounded-full bg-brand text-xl font-extrabold text-on-brand">
          {p.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="min-w-40 flex-1">
        {several ? (
          <>
            <p className="text-xl font-bold tracking-tight">{t("all")}</p>
            <p className="text-sm text-muted-foreground">{t("combined", { names: players.map((x) => x.name).join(" · ") })}</p>
          </>
        ) : (
          <>
            <Link href={`/aoe4/joueurs/${p.profile_id}`} className="text-xl font-bold tracking-tight hover:text-brand-text">
              {p.name}
            </Link>
            {p.country && <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><CountryFlag code={p.country} /></p>}
          </>
        )}
      </div>
      {aside ? <div className="min-w-0 basis-full sm:basis-auto sm:max-w-[60%]">{aside}</div> : !several && <Ranks p={p} size={36} />}
    </header>
  );
}
