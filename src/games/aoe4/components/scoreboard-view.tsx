import { getLocale, getTranslations } from "next-intl/server";
import type { EndStatus, ScoreRow } from "@/games/aoe4/analysis/scoreboard";
import { SCORE_PARTS } from "@/games/aoe4/analysis/scoreboard";
import { Link } from "@/i18n/navigation";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "./civ-flag";
import { num, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { TitleEmblem } from "./title-emblem";
import { LadderLine } from "./ladder-line";
import type { PlayerLadder } from "@/games/aoe4/ladder";

const ratio = (r: ScoreRow) => r.kills / Math.max(1, r.losses);
const clock = (t: number | null) => (t === null ? "—" : `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`);

// Score parts, always in the same order and colours (legend above the table).
const PART_COLOR: Record<(typeof SCORE_PARTS)[number], string> = {
  military: "bg-[#c8401c] dark:bg-[#ff8f1f]",
  economy: "bg-[#0e8f84] dark:bg-[#14c4b4]",
  technology: "bg-[#1f6fe0] dark:bg-[#3d8bff]",
  society: "bg-[#b0307a] dark:bg-[#ff6fb5]",
};

/**
 * The end-of-game table: one block per team, the score split into its four parts, ages,
 * army and villagers, with the best value of each column marked.
 */
export async function ScoreboardView({ rows, statuses, viewer, ladders }: { rows: ScoreRow[]; statuses: Map<number, EndStatus[]>; viewer: number; ladders?: Map<number, PlayerLadder> }) {
  const t = await getTranslations("GameAnalysis.board");
  const ts = await getTranslations("GameAnalysis.status");
  const tg = await getTranslations("GameAnalysis");
  const lang = (await getLocale()) as Lang;
  const n = (v: number) => num(v, lang);
  const myTeam = rows.find((r) => r.profileId === viewer)?.team;
  const teams = [...new Set(rows.map((r) => r.team))].sort((a, b) => Number(b === myTeam) - Number(a === myTeam) || a - b);
  const maxScore = Math.max(1, ...rows.map((r) => r.scores.total));
  const best = {
    total: Math.max(...rows.map((r) => r.scores.total)),
    kills: Math.max(...rows.map((r) => r.kills)),
    villagers: Math.max(...rows.map((r) => r.villagers)),
    gathered: Math.max(...rows.map((r) => r.gathered)),
    apm: Math.max(...rows.map((r) => r.apm)),
    impact: Math.max(...rows.map((r) => r.impact)),
    ratio: Math.max(...rows.map((r) => ratio(r))),
  };
  const mark = (on: boolean) => (on ? "font-semibold text-mustard-text" : "");
  const ratioText = (r: ScoreRow) => ratio(r).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const detail = (s: EndStatus) => ts(`${s.id}.detail`, { value: s.id === "pioneer" || s.id === "scout" ? clock(s.value) : n(s.value) });
  // The best of the game, a strong point (closest to the best), or plain support.
  const statusText = (s: EndStatus) => (s.id === "support" ? detail(s) : ts(s.best ? "best" : "strong", { detail: detail(s) }));

  return (
    <div className="space-y-2">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>{t("scoreParts")}</span>
        {SCORE_PARTS.map((p) => (
          <span key={p} className="inline-flex items-center gap-1.5">
            <span className={cn("inline-block size-2.5 rounded-sm", PART_COLOR[p])} /> {t(`part.${p}`)}
          </span>
        ))}
      </p>
      {/* Phones: one card per player, nothing cut on the right (UI/UX review, 13/12). */}
      <div className="space-y-3 sm:hidden">
        {teams.map((team, i) => {
          const mates = rows.filter((r) => r.team === team).sort((a, b) => b.scores.total - a.scores.total);
          const won = mates[0]?.won;
          return (
            <section key={team} className="overflow-hidden rounded-xl border border-border bg-card">
              <p className="border-b border-border bg-muted/40 px-3 py-1.5 text-xs font-medium">
                <span className={won ? "text-success" : "text-danger"}>{won ? t("win") : t("loss")}</span>
                <span className="text-muted-foreground"> · {team === myTeam ? t("yourTeam") : t("team", { n: i + 1 })}</span>
              </p>
              <ul className="divide-y divide-border/60">
                {mates.map((r) => {
                  const s = statuses.get(r.profileId);
                  return (
                    <li key={r.profileId} className={cn("space-y-2 px-3 py-3", r.profileId === viewer && "bg-brand/5")}>
                      <div className="flex items-center justify-between gap-3">
                        <p className={cn("flex min-w-0 items-center gap-2 font-medium", r.profileId === viewer && "text-brand-text")}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                          <img src={flagSrc(r.civ)} alt={civLabel(r.civ, lang)} width={30} height={16} loading="lazy" className="h-4 w-auto shrink-0 rounded-[2px]" />
                          {/* The name leads to the player's profile, as in the table (Martin, 21/12: on a phone it did not). */}
                          {r.profileId > 0 ? (
                            <Link href={`/aoe4/joueurs/${r.profileId}`} className="-my-2 min-w-0 truncate py-2 underline decoration-border underline-offset-4 hover:text-info-text hover:decoration-current focus-visible:underline">
                              {r.name}
                            </Link>
                          ) : (
                            <span className="truncate">{r.name}</span>
                          )}
                        </p>
                        <p className={cn("shrink-0 text-base tabular-nums", mark(r.scores.total === best.total))}>{n(r.scores.total)}</p>
                      </div>
                      <div className="flex h-2 overflow-hidden rounded-sm bg-muted" style={{ width: `${(100 * r.scores.total) / maxScore}%` }}>
                        {SCORE_PARTS.map((p) => (
                          <span key={p} className={PART_COLOR[p]} style={{ width: `${r.scores.total ? (100 * r.scores[p]) / r.scores.total : 0}%` }} />
                        ))}
                      </div>
                      <dl className="grid grid-cols-3 gap-x-3 gap-y-2 text-sm">
                        <div>
                          <dt className="text-xs text-muted-foreground">{t("impact")}</dt>
                          <dd className={cn("tabular-nums", mark(r.impact === best.impact))}>{n(r.impact)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">{t("army")}</dt>
                          <dd className={cn("tabular-nums", mark(r.kills === best.kills))}>
                            {n(r.kills)} / {n(r.losses)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">{t("villagers")}</dt>
                          <dd className={cn("tabular-nums", mark(r.villagers === best.villagers))}>{n(r.villagers)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">{t("apm")}</dt>
                          <dd className={cn("tabular-nums", mark(r.apm === best.apm))}>{n(r.apm)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">{t("gathered")}</dt>
                          <dd className={cn("tabular-nums", mark(r.gathered === best.gathered))}>{n(r.gathered)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">{t("ages")}</dt>
                          <dd className="text-xs tabular-nums">
                            II {clock(r.feudalAt)} · III {clock(r.castleAt)}
                          </dd>
                        </div>
                      </dl>
                      {s && s.length > 0 && (
                        <ul aria-label={ts("listLabel", { name: r.name })} className="-ml-1.5 flex flex-wrap items-center">
                          {s.map((x) => (
                            <li key={x.id}>
                              <TitleEmblem id={x.id} label={ts(`${x.id}.label`)} detail={statusText(x)} hollow={!x.best && x.id !== "mvp"} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card sm:block">
        <table className="w-full min-w-[50rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="px-3 py-2 font-medium">{t("player")}</th>
              <th className="px-3 py-2 font-medium">{t("score")}</th>
              <th className="px-3 py-2 text-right font-medium">{t("impact")}</th>
              <th className="px-3 py-2 text-right font-medium">{t("apm")}</th>
              <th className="px-3 py-2 text-right font-medium">{t("ages")}</th>
              <th className="px-3 py-2 text-right font-medium">{t("army")}</th>
              <th className="px-3 py-2 text-right font-medium">{t("villagers")}</th>
              <th className="px-3 py-2 text-right font-medium">{t("gathered")}</th>
            </tr>
          </thead>
          {teams.map((team, i) => {
            const mates = rows.filter((r) => r.team === team).sort((a, b) => b.scores.total - a.scores.total);
            const won = mates[0]?.won;
            return (
              <tbody key={team}>
                <tr className="border-t border-border bg-muted/40">
                  <td colSpan={9} className="px-3 py-1.5 text-xs font-medium">
                    <span className={won ? "text-success" : "text-danger"}>{won ? t("win") : t("loss")}</span>
                    <span className="text-muted-foreground"> · {team === myTeam ? t("yourTeam") : t("team", { n: i + 1 })}</span>
                  </td>
                </tr>
                {mates.map((r) => {
                  const s = statuses.get(r.profileId);
                  return (
                    <tr key={r.profileId} className="border-t border-border/60 align-top">
                      <td className="px-3 py-2.5">
                        <p className={cn("flex items-center gap-2 font-medium", r.profileId === viewer && "text-brand-text")}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                          <img src={flagSrc(r.civ)} alt={civLabel(r.civ, lang)} title={civLabel(r.civ, lang)} width={30} height={16} loading="lazy" className="h-4 w-auto shrink-0 rounded-[2px]" />
                          {r.profileId > 0 ? (
                            <Link href={`/aoe4/joueurs/${r.profileId}`} className="-my-2 min-w-0 truncate py-2 hover:text-info-text hover:underline focus-visible:underline">
                              {r.name}
                            </Link>
                          ) : (
                            <span className="min-w-0 truncate">{r.name}</span>
                          )}
                        </p>
                        <LadderLine ladder={ladders?.get(r.profileId)} solo={tg("ladderSolo")} team={tg("ladderTeam")} className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs" />
                        {s && s.length > 0 && (
                          <ul aria-label={ts("listLabel", { name: r.name })} className="-ml-1.5 mt-1 flex flex-wrap items-center">
                            {s.map((x) => (
                              <li key={x.id}>
                                <TitleEmblem id={x.id} label={ts(`${x.id}.label`)} detail={statusText(x)} hollow={!x.best && x.id !== "mvp"} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                      <td className="w-44 px-3 py-2.5">
                        <p className={cn("tabular-nums", mark(r.scores.total === best.total))}>{n(r.scores.total)}</p>
                        <div className="mt-1 flex h-2 overflow-hidden rounded-sm bg-muted" style={{ width: `${(100 * r.scores.total) / maxScore}%` }}>
                          {SCORE_PARTS.map((p) => (
                            <span
                              key={p}
                              className={PART_COLOR[p]}
                              style={{ width: `${r.scores.total ? (100 * r.scores[p]) / r.scores.total : 0}%` }}
                              title={`${t(`part.${p}`)} ${n(r.scores[p])}`}
                            />
                          ))}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                          {SCORE_PARTS.map((p) => n(r.scores[p])).join(" · ")}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        <p className={mark(r.impact === best.impact)}>{n(r.impact)}</p>
                        {mates.length > 1 && <p className="text-xs text-muted-foreground">{t("teamShare", { n: Math.round(100 * r.impactShare) })}</p>}
                      </td>
                      <td className={cn("px-3 py-2.5 text-right tabular-nums", mark(r.apm === best.apm))}>{n(r.apm)}</td>
                      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-muted-foreground">
                        <p>II {clock(r.feudalAt)}</p>
                        <p>III {clock(r.castleAt)}</p>
                        <p>IV {clock(r.imperialAt)}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        <p className={mark(r.kills === best.kills)}>{t("killed", { n: n(r.kills) })}</p>
                        <p className="text-xs text-muted-foreground">{t("lost", { n: n(r.losses) })}</p>
                        <p className={cn("text-xs", ratio(r) === best.ratio ? "font-semibold text-mustard-text" : "text-muted-foreground")}>{ratioText(r)}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        <p className={mark(r.villagers === best.villagers)}>{t("trained", { n: n(r.villagers) })}</p>
                        <p className="text-xs text-muted-foreground">{t("lost", { n: n(r.villagersLost) })}</p>
                      </td>
                      <td className={cn("px-3 py-2.5 text-right tabular-nums", mark(r.gathered === best.gathered))}>{n(r.gathered)}</td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}
