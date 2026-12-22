import { clock, num, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import type { RatedPlayer } from "../analysis/rating";
import type { RawMatch, RawParticipant } from "../riot/match";
import type { Platform } from "../riot/regions";
import type { T } from "./game-card";
import { RankTag } from "./rank-tag";
import { ChampIcon, cs, Items, kdaText, PlayerLink, Score, type Dd } from "./game-parts";

/** All the numbers of one side, one line per player, scrolling sideways on a phone. */
export function Scoreboard({
  title,
  win,
  players,
  all,
  minutes,
  puuid,
  mvp,
  ace,
  platform,
  dd,
  t,
  lang,
  queueId,
}: {
  queueId: number;
  title: string;
  win: boolean;
  players: RatedPlayer[];
  all: RatedPlayer[];
  minutes: number;
  puuid: string;
  mvp?: string;
  ace?: string;
  platform: Platform;
  dd: Dd;
  t: T;
  lang: Lang;
}) {
  const maxDamage = Math.max(1, ...all.map((r) => r.p.totalDamageDealtToChampions));
  const head = (s: string, cls?: string) => <th className={cn("px-2 py-2 text-left text-xs font-medium whitespace-nowrap text-muted-foreground", cls)}>{s}</th>;
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <h3 className={cn("border-l-4 px-3 py-2 text-sm font-semibold", win ? "border-l-success text-success" : "border-l-danger text-danger")}>{title}</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] text-sm">
          <thead>
            <tr className="border-y border-border bg-muted/30">
              {head(t("player"))}
              {head("1DIFF")}
              {head("K / D / A")}
              {head("CS")}
              {head(t("damage"), "min-w-28")}
              {head(t("gold"))}
              {head(t("vision"))}
              {head(t("items"))}
            </tr>
          </thead>
          <tbody>
            {players.map((r) => {
              const p: RawParticipant = r.p;
              return (
                <tr key={p.puuid} className={cn("border-b border-border/60 last:border-0", p.puuid === puuid && "bg-brand/10")}>
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <ChampIcon dd={dd} p={p} size={32} />
                      <div className="min-w-0">
                        <PlayerLink p={p} platform={platform} className="block max-w-36 text-sm" />
                        {queueId !== 1700 && <RankTag platform={platform} puuid={p.puuid} flex={queueId === 440} />}
                        <p className="text-xs text-muted-foreground">
                          {p.puuid === mvp && <span className="mr-1 font-bold text-mustard-text">MVP</span>}
                          {p.puuid === ace && <span className="mr-1 font-bold text-mustard-text">ACE</span>}
                          {p.teamPosition ? t(`pos${p.teamPosition}` as "posTOP") : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-1.5">
                    <Score rating={r.rating} lang={lang} className="size-8 text-sm" />
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap">
                    <span className="score">{kdaText(p)}</span>
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap">
                    {cs(p)} <span className="text-xs text-muted-foreground">({num(cs(p) / Math.max(minutes, 1), lang, 1)})</span>
                  </td>
                  <td className="px-2 py-1.5">
                    <span className="block text-xs tabular-nums">{num(p.totalDamageDealtToChampions, lang)}</span>
                    <span className="block h-1.5 rounded-full bg-muted">
                      <span className="block h-1.5 rounded-full bg-brand" style={{ width: `${Math.round((p.totalDamageDealtToChampions / maxDamage) * 100)}%` }} />
                    </span>
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap tabular-nums">{num(p.goldEarned, lang)}</td>
                  <td className="px-2 py-1.5 tabular-nums">{p.visionScore}</td>
                  <td className="px-2 py-1.5">
                    <Items dd={dd} p={p} size={24} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const OBJECTIVES = ["champion", "tower", "dragon", "baron", "riftHerald", "horde", "inhibitor"] as const;

/** Side by side: kills, towers, dragons… of the two teams, and the totals. */
export function TeamCompare({ m, rated, myTeam, t, lang }: { m: RawMatch; rated: RatedPlayer[]; myTeam: number; t: T; lang: Lang }) {
  const teams = m.info.teams;
  const sum = (id: number, f: (p: RawParticipant) => number) => rated.filter((r) => r.p.teamId === id).reduce((s, r) => s + f(r.p), 0);
  const rows: { label: string; a: number; b: number }[] = [
    { label: t("kills"), a: sum(myTeam, (p) => p.kills), b: sum(myTeam === 100 ? 200 : 100, (p) => p.kills) },
    { label: t("gold"), a: sum(myTeam, (p) => p.goldEarned), b: sum(myTeam === 100 ? 200 : 100, (p) => p.goldEarned) },
    { label: t("damage"), a: sum(myTeam, (p) => p.totalDamageDealtToChampions), b: sum(myTeam === 100 ? 200 : 100, (p) => p.totalDamageDealtToChampions) },
    { label: t("vision"), a: sum(myTeam, (p) => p.visionScore), b: sum(myTeam === 100 ? 200 : 100, (p) => p.visionScore) },
  ];
  const mine = teams?.find((x) => x.teamId === myTeam);
  const theirs = teams?.find((x) => x.teamId !== myTeam);
  if (mine?.objectives && theirs?.objectives) {
    for (const o of OBJECTIVES.slice(1)) {
      const a = mine.objectives[o]?.kills ?? 0;
      const b = theirs.objectives[o]?.kills ?? 0;
      if (a + b > 0) rows.push({ label: t(`obj${o}` as "objtower"), a, b });
    }
  }
  void clock;
  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-4">
      <h3 className="flex justify-between text-sm font-semibold">
        <span>{t("myTeam")}</span>
        <span>{t("enemyTeam")}</span>
      </h3>
      <ul className="space-y-2">
        {rows.map((r) => {
          const total = Math.max(1, r.a + r.b);
          return (
            <li key={r.label} className="space-y-0.5 text-sm">
              <div className="flex justify-between tabular-nums">
                <span className="font-semibold">{num(r.a, lang)}</span>
                <span className="text-xs text-muted-foreground">{r.label}</span>
                <span className="font-semibold">{num(r.b, lang)}</span>
              </div>
              <div className="flex h-1.5 overflow-hidden rounded-full bg-danger/40">
                <span className="bg-success" style={{ width: `${(r.a / total) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
