/* eslint-disable @next/next/no-img-element -- avatars from Steam via aoe4world */
import { getTranslations } from "next-intl/server";
import { X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { ScrollRow } from "@/components/common/scroll-row";
import { cn } from "@/lib/utils";
import { RankBadge } from "./rank-badge";

/**
 * The signed-in player's own accounts as thumbnails that scroll sideways (Martin, 05/12).
 * All accounts are added up by default; a tap on a thumbnail shows that account alone,
 * a second tap on it goes back to all of them. Shown only with more than one account.
 */
export async function AccountSwitch({
  accounts,
  current,
  allHref,
  accountHref,
  inline = false,
}: {
  /** Inside the header line: no hint sentence, smaller thumbnails (Martin, 14/12). */
  inline?: boolean;
  accounts: number[];
  current: number | "all";
  allHref: string;
  accountHref: (id: number) => string;
}) {
  if (accounts.length < 2) return null;
  const t = await getTranslations("Aoe4MyAccounts");
  const players = await Promise.all(accounts.map((id) => getPlayer(id).catch(() => null)));
  return (
    <div className={inline ? "" : "space-y-2"}>
      {!inline && <p className="text-sm text-muted-foreground">{current === "all" ? t("hintAll") : t("hintOne")}</p>}
      <ScrollRow
        aria-label={t("label")}
        title={inline ? (current === "all" ? t("hintAll") : t("hintOne")) : undefined}
        className={inline ? "flex snap-x gap-2 overflow-x-auto pt-1 pb-1" : "-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pt-1 pb-2"}
      >
        {accounts.map((id, i) => {
          const p = players[i];
          const name = p?.name ?? String(id);
          const active = current === id;
          return (
            <Link
              key={id}
              href={active ? allHref : accountHref(id)}
              scroll={false}
              aria-current={active ? "page" : undefined}
              aria-label={active ? t("backToAll", { name }) : t("showOnly", { name })}
              style={{ animationDelay: `${i * 70}ms` }}
              className={cn(
                "min-w-44 max-w-[85vw]",
                "group relative flex shrink-0 snap-start items-center gap-2.5 rounded-xl border bg-card px-3 py-2 transition-[transform,border-color,background-color] duration-200 animate-in fade-in slide-in-from-right-6 fill-mode-both hover:-translate-y-0.5 active:scale-[0.97]",
                active ? "border-info bg-info/10 shadow-[inset_0_-2px_0_var(--info)] [animation:settle_320ms_cubic-bezier(0.3,1.5,0.5,1)]" : "border-border hover:border-info/60",
              )}
            >
              {p?.avatars?.small ? (
                <img src={p.avatars.small} alt="" width={32} height={32} className="size-8 shrink-0 rounded-full" />
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-extrabold text-on-brand">
                  {name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{name}</span>
                <span className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                  {(["rm_solo", "rm_team"] as const).map((k) => (
                    <span key={k} className="flex items-center gap-1">
                      <RankBadge level={p?.modes[k]?.rank_level} size={20} label={false} />
                      <span className="font-mono tabular-nums">{p?.modes[k]?.rating ?? "—"}</span>
                    </span>
                  ))}
                </span>
              </span>
              {active && (
                <X className="absolute top-2 right-2 size-4 text-info-text opacity-80 group-hover:opacity-100" aria-hidden />
              )}
            </Link>
          );
        })}
      </ScrollRow>
    </div>
  );
}
