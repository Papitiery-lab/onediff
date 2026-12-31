"use client";

/* eslint-disable @next/next/no-img-element -- civ flags are small local images */
import { LadderLine } from "./ladder-line";
import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, ChevronDown, MapPin } from "lucide-react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { GamePreview } from "@/games/aoe4/analysis/preview";
import { CURVES } from "@/games/aoe4/analysis/scoreboard";
import { ScoreChart } from "./score-chart";

type State = { status: "idle" | "loading" | "error" } | { status: "ready"; data: GamePreview };

/**
 * A history row that unfolds in place (Martin, 06/12): a tap shows the army value and score curves
 * and a short table of every player; the arrow on the right opens the full analysis.
 */
export function GameRowShell({
  href,
  profileId,
  gameId,
  tone,
  map,
  children,
}: {
  href: string;
  profileId: number;
  gameId: number;
  tone: "win" | "loss" | "none";
  /** Name of the map, linked to the maps page in the unfolded panel (the folded row is one link: no link inside a link). */
  map?: string;
  children: ReactNode;
}) {
  const t = useTranslations("Aoe4Preview");
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>({ status: "idle" });

  const toggle = () => {
    setOpen((o) => !o);
    if (state.status !== "idle" && state.status !== "error") return;
    setState({ status: "loading" });
    fetch(`/api/aoe4/apercu?p=${profileId}&g=${gameId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: GamePreview) => setState({ status: "ready", data }))
      .catch(() => setState({ status: "error" }));
  };

  const panelId = `apercu-${gameId}`;
  return (
    <div
      className={cn(
        "border-l-4 text-sm transition-colors",
        tone === "win" ? "border-success bg-success/10" : tone === "loss" ? "border-danger bg-danger/10" : "border-border bg-card",
      )}
    >
      <div className="flex items-stretch">
        <button
          type="button"
          aria-expanded={open}
          data-game-row
          aria-controls={panelId}
          onClick={toggle}
          className={cn(
            "group relative flex min-w-0 flex-1 items-center gap-x-3 py-2.5 pr-2 pl-3 text-left transition-colors",
            tone === "win" ? "hover:bg-success/5" : tone === "loss" ? "hover:bg-danger/5" : "hover:bg-muted/40",
          )}
        >
          {/* The row's content wraps in its own box: the chevron stays at the right edge, and the content's last block
              (rating, Elo, date) is alone to take the free space, so it sits at the same place on every row. */}
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">{children}</span>
          <ChevronDown aria-hidden className={cn("size-4 shrink-0 self-center text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
          <span className="sr-only">{open ? t("fold") : t("unfold")}</span>
        </button>
        <Link
          href={href}
          aria-label={t("full")}
          title={t("full")}
          className="flex w-11 shrink-0 items-center justify-center border-l border-border/60 text-brand-text transition-colors hover:bg-brand/15"
        >
          <ArrowRight className="size-4" />
        </Link>
      </div>
      {open && (
        <div id={panelId} className="min-w-0 space-y-4 overflow-hidden border-t border-border/60 bg-background/40 px-3 py-4 animate-in fade-in slide-in-from-top-1">
          {state.status === "ready" ? (
            <Preview data={state.data} viewer={profileId} href={href} map={map} />
          ) : state.status === "error" ? (
            <p className="text-muted-foreground">{t("missing")}</p>
          ) : (
            <p className="animate-pulse text-muted-foreground">{t("loading")}</p>
          )}
        </div>
      )}
    </div>
  );
}

function Preview({ data, viewer, href, map }: { data: GamePreview; viewer: number; href: string; map?: string }) {
  const t = useTranslations("Aoe4Preview");
  const lang = useLocale() === "en" ? "en" : "fr";
  const fmt = (n: number) => n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
  const myTeam = data.rows.find((r) => r.profileId === viewer)?.team;
  const teams = [...new Set(data.rows.map((r) => r.team))].sort((a, b) => Number(b === myTeam) - Number(a === myTeam));
  const best = (k: "score" | "military" | "workers" | "kills") => Math.max(...data.rows.map((r) => r[k]));
  const cols = [
    { k: "score", label: t("score") },
    { k: "military", label: t("military"), cls: "hidden sm:table-cell" },
    { k: "workers", label: t("workers") },
    { k: "kills", label: t("kd") },
  ] as const;
  const civFlag = (civ: string, cls: string) => {
    const name = civLabel(civ, lang);
    return (
      <Link href={`/aoe4/encyclopedie/civilisations/${civ}`} aria-label={t("civLink", { civ: name })} title={name} className="shrink-0">
        <img src={`/aoe4/flags/${civ}.png`} alt="" width={36} height={20} className={cn("w-auto", cls)} />
      </Link>
    );
  };
  return (
    <>
      {map ? (
        <Link href="/aoe4/outils/cartes" className="inline-flex items-center gap-1.5 text-sm font-medium text-info-text hover:underline">
          <MapPin className="size-4" aria-hidden />
          {t("mapLink", { map })}
        </Link>
      ) : null}
      <ScoreChart
        curves={data.curves}
        viewer={viewer}
        ages={[]}
        lang={lang}
        initial="army"
        labels={{
          metrics: Object.fromEntries(CURVES.map((c) => [c, t(`metrics.${c}`)])) as Record<(typeof CURVES)[number], string>,
          note: "",
          aria: t("chartAria"),
        }}
      />
      {/* Phone: one card per player (the table lost its names and cut its figures at 390 px, Martin 10/12). */}
      <div className="space-y-2.5 sm:hidden">
        {teams.map((team) => (
          <ul key={team} className="divide-y divide-border/50 rounded-lg border border-border/60">
            {data.rows
              .filter((r) => r.team === team)
              .map((r) => (
                <li key={r.profileId} className={cn("space-y-1.5 p-2.5", r.profileId === viewer && "bg-muted/30 font-semibold")}>
                  <span className="flex min-w-0 items-center gap-2">
                    <span aria-hidden className={cn("h-5 w-1 shrink-0 rounded-full", r.won ? "bg-success" : "bg-danger")} />
                    {civFlag(r.civ, "h-4")}
                    {r.profileId > 0 ? (
                      <Link href={`/aoe4/joueurs/${r.profileId}`} className="min-w-0 break-words hover:text-info-text hover:underline">
                        {r.name}
                      </Link>
                    ) : (
                      <span className="min-w-0 break-words">{r.name}</span>
                    )}
                  </span>
                  <LadderLine ladder={data.ladders?.[r.profileId]} solo={t("ladderSolo")} team={t("ladderTeam")} className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-3 text-xs font-normal" />
                  <dl className="grid grid-cols-3 gap-2 pl-3 text-xs font-normal">
                    {(
                      [
                        { k: "score", label: t("score"), v: fmt(r.score), top: r.score === best("score") },
                        { k: "workers", label: t("workers"), v: fmt(r.workers), top: r.workers === best("workers") },
                        { k: "kills", label: t("kd"), v: `${fmt(r.kills)} / ${fmt(r.deaths)}`, top: r.kills === best("kills") },
                      ] as const
                    ).map((c) => (
                      <div key={c.k} className="min-w-0">
                        <dt className="truncate text-muted-foreground">{c.label}</dt>
                        <dd className={cn("font-mono text-sm font-semibold tabular-nums", c.top && "text-mustard-text")}>{c.v}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
          </ul>
        ))}
      </div>
      <table className="hidden w-full text-sm sm:table">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th scope="col" className="py-1.5 font-medium">{t("player")}</th>
            {cols.map((c) => (
              <th key={c.k} scope="col" className={cn("whitespace-nowrap py-1.5 pl-3 text-right font-medium", "cls" in c && c.cls)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        {teams.map((team) => (
          <tbody key={team} className="border-t-2 border-border">
            {data.rows
              .filter((r) => r.team === team)
              .map((r) => (
                <tr key={r.profileId} className={cn("border-t border-border/50", r.profileId === viewer && "font-semibold")}>
                  <td className="py-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className={cn("h-5 w-1 shrink-0 rounded-full", r.won ? "bg-success" : "bg-danger")} />
                      {civFlag(r.civ, "h-4")}
                      {r.profileId > 0 ? (
                        <Link href={`/aoe4/joueurs/${r.profileId}`} className="max-w-[7.5rem] truncate hover:text-info-text hover:underline sm:max-w-none">
                          {r.name}
                        </Link>
                      ) : (
                        <span className="max-w-[7.5rem] truncate sm:max-w-none">{r.name}</span>
                      )}
                    </span>
                    <LadderLine ladder={data.ladders?.[r.profileId]} solo={t("ladderSolo")} team={t("ladderTeam")} className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pl-3 text-xs font-normal" />
                  </td>
                  {cols.map((c) => {
                    const v = c.k === "kills" ? null : r[c.k];
                    return (
                      <td
                        key={c.k}
                        className={cn("whitespace-nowrap py-2 pl-3 text-right font-mono tabular-nums", "cls" in c && c.cls, c.k !== "kills" && v === best(c.k) && "text-mustard-text")}
                      >
                        {c.k === "kills" ? (
                          <>
                            <span className={r.kills === best("kills") ? "text-mustard-text" : undefined}>{fmt(r.kills)}</span>
                            <span className="text-muted-foreground"> / {fmt(r.deaths)}</span>
                          </>
                        ) : (
                          fmt(v ?? 0)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
          </tbody>
        ))}
      </table>
      <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{t("legend")}</span>
        <Link href={href} className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline">
          {t("full")} <ArrowRight className="size-3.5" />
        </Link>
      </p>
    </>
  );
}
