/* eslint-disable @next/next/no-img-element -- avatar from Steam via aoe4world */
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
 * With several accounts added up, one line per account under "All my accounts".
 */
export async function MyProfileHeader({ ids }: { ids: number[] }) {
  const players = (await Promise.all(ids.map((id) => getPlayer(id).catch(() => null)))).filter((p) => p !== null);
  const p = players[0];
  if (!p) return null;
  const t = await getTranslations("Aoe4MyAccounts");
  const several = players.length > 1;
  return (
    <header className="shadow-stack mr-2.5 mb-2.5 flex flex-wrap items-center gap-5 rounded-xl border border-border bg-card p-5">
      {p.avatars?.medium ? (
        <img src={p.avatars.medium} alt="" width={64} height={64} className="size-16 rounded-full" />
      ) : (
        <span className="grid size-16 place-items-center rounded-full bg-brand text-2xl font-extrabold text-on-brand">
          {p.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {several ? (
          <>
            <p className="text-2xl font-bold tracking-tight">{t("all")}</p>
            <p className="text-sm text-muted-foreground">{t("combined", { count: players.length, names: players.map((x) => x.name).join(" + ") })}</p>
          </>
        ) : (
          <>
            <Link href={`/aoe4/joueurs/${p.profile_id}`} className="text-2xl font-bold tracking-tight hover:text-brand-text">
              {p.name}
            </Link>
            {p.country && <p className="text-sm text-muted-foreground">{p.country.toUpperCase()}</p>}
          </>
        )}
      </div>
      {several ? (
        <div className="flex w-full flex-col gap-3 sm:w-auto">
          {players.map((x) => (
            <div key={x.profile_id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <Link href={`/aoe4/joueurs/${x.profile_id}`} className="min-w-28 font-medium hover:text-brand-text">
                {x.name}
              </Link>
              <Ranks p={x} size={36} />
            </div>
          ))}
        </div>
      ) : (
        <Ranks p={p} size={44} />
      )}
    </header>
  );
}
