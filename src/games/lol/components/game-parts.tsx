/* eslint-disable @next/next/no-img-element */
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DDRAGON, type ChampionSummary as Champion, type RunePath, type Rune } from "../data/ddragon";
import type { RawParticipant } from "../riot/match";
import { riotIdSlug, type Platform } from "../riot/regions";
import type { Rating } from "../analysis/rating";

// Small pieces shared by the profile rows, the full game analysis and the cumulative page.

export type Dd = { version: string; champs: Map<number, Champion>; keystones: Map<number, Rune> };

export function makeDd(version: string, champions: Champion[], runes: RunePath[]): Dd {
  return {
    version,
    champs: new Map(champions.map((c) => [Number(c.key), c])),
    keystones: new Map(runes.flatMap((r) => r.keystones.map((k) => [k.id, k] as const))),
  };
}

export const itemIcon = (dd: Dd, id: number) => `${DDRAGON}/cdn/${dd.version}/img/item/${id}.png`;
export const cs = (p: RawParticipant) => p.totalMinionsKilled + p.neutralMinionsKilled;

export function ChampIcon({ dd, p, size = 40, className }: { dd: Dd; p: Pick<RawParticipant, "championId" | "championName">; size?: number; className?: string }) {
  const c = dd.champs.get(p.championId);
  return c ? (
    <img src={c.icon} alt={c.name} title={c.name} width={size} height={size} loading="lazy" className={cn("shrink-0 rounded-md", className)} style={{ width: size, height: size }} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-md bg-muted text-xs", className)} style={{ width: size, height: size }}>
      {p.championName.slice(0, 2)}
    </span>
  );
}

export function Items({ dd, p, size = 28 }: { dd: Dd; p: RawParticipant; size?: number }) {
  const ids = [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6];
  return (
    <ul className="flex gap-0.5">
      {ids.map((i, k) => (
        <li key={k} className="rounded-sm bg-muted" style={{ width: size, height: size }}>
          {i > 0 && <img src={itemIcon(dd, i)} alt="" width={size} height={size} loading="lazy" className="rounded-sm" style={{ width: size, height: size }} />}
        </li>
      ))}
    </ul>
  );
}

const AXIS_LABEL: Record<"fr" | "en", Record<string, string>> = {
  fr: { fights: "Combats", farm: "Farm", impact: "Impact", vision: "Vision" },
  en: { fights: "Fights", farm: "Farm", impact: "Impact", vision: "Vision" },
};

/** The 1DIFF score: the same square as on AoE IV, with its axes on hover. */
export function Score({ rating, lang, className }: { rating: Rating; lang: "fr" | "en"; className?: string }) {
  const why = Object.entries(rating.axes)
    .map(([a, v]) => `${AXIS_LABEL[lang][a]} ${v}`)
    .join(" · ");
  return (
    <span
      title={`1DIFF ${rating.score} — ${why}`}
      aria-label={`1DIFF ${rating.score}`}
      className={cn("grid size-10 shrink-0 place-items-center border-2 border-mustard bg-card font-mono text-base font-bold tabular-nums", className)}
    >
      {rating.score}
    </span>
  );
}

export function PlayerLink({ p, platform, className }: { p: RawParticipant; platform: Platform; className?: string }) {
  const name = p.riotIdGameName;
  if (!name || !p.riotIdTagline) return <span className={className}>{name || "—"}</span>;
  return (
    <Link href={`/lol/joueurs/${platform}/${riotIdSlug(name, p.riotIdTagline)}`} className={cn("truncate hover:text-brand-text hover:underline", className)}>
      {name}
      <span className="text-muted-foreground">#{p.riotIdTagline}</span>
    </Link>
  );
}

export const kdaText = (p: RawParticipant) => `${p.kills} / ${p.deaths} / ${p.assists}`;
export const kdaRatio = (p: RawParticipant) => (p.deaths ? (p.kills + p.assists) / p.deaths : p.kills + p.assists);
