/* eslint-disable @next/next/no-img-element -- avatar from Steam via aoe4world */
import { Link } from "@/i18n/navigation";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { RankBadge } from "./rank-badge";

/** Top of the "Moi" pages: avatar, name, and the solo and team ranks of the season. */
export async function MyProfileHeader({ id }: { id: number }) {
  const p = await getPlayer(id).catch(() => null);
  if (!p) return null;
  const ranks = (
    [
      ["rm_solo", "Solo"],
      ["rm_team", "Équipe"],
    ] as const
  ).map(([k, label]) => ({ label, m: p.modes[k] }));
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
        <Link href={`/aoe4/joueurs/${id}`} className="text-2xl font-bold tracking-tight hover:text-brand-text">
          {p.name}
        </Link>
        {p.country && <p className="text-sm text-muted-foreground">{p.country.toUpperCase()}</p>}
      </div>
      <div className="flex gap-6">
        {ranks.map(({ label, m }) => (
          <div key={label} className="flex items-center gap-3">
            <RankBadge level={m?.rank_level} size={44} label={false} />
            <div>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="font-mono text-lg font-semibold tabular-nums">{m?.rating ?? "—"}</p>
            </div>
          </div>
        ))}
      </div>
    </header>
  );
}
