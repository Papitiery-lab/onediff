import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { METABOT_BUILD, METABOT_URL, type Cost, type Entry, type Stat, type Tier } from "../codex";

type T = Awaited<ReturnType<typeof getTranslations<"Dow4">>>;

/** The cost of an entry as short chips: "180 R", "20 P", "12 Dominion", "upkeep 1"... */
export const costParts = (c: Cost | undefined, t: T): string[] => {
  if (!c) return [];
  const p: string[] = [];
  if (c.req != null) p.push(`${c.req} ${t("curReq")}`);
  if (c.power != null) p.push(`${c.power} ${t("curPower")}`);
  if (c.dominion != null) p.push(`${c.dominion} ${t("curDominion")}`);
  if (c.waaagh != null) p.push(`${c.waaagh} ${t("curWaaagh")}`);
  if (c.cp != null && c.cp > 0) p.push(`${c.cp} ${t("statCp")}`);
  if (c.upkeep != null) p.push(`${t("statUpkeep")} ${c.upkeep}`);
  return p;
};

export const isUncertain = (e: Entry, s: Stat) => !!e.unc?.includes(s);

const TIER_BG: Record<Tier, string> = { S: "bg-brand text-on-brand", A: "bg-success text-on-brand", B: "bg-info text-on-brand", C: "bg-muted-foreground text-background", D: "bg-danger text-on-brand" };
export function TierBadge({ tier }: { tier: Tier }) {
  return <span className={cn("inline-flex h-6 min-w-7 items-center justify-center px-2 font-mono text-sm font-extrabold", TIER_BG[tier])}>{tier}</span>;
}

/** Which version of the game the numbers describe: beta numbers are flagged because patches change them. */
export async function VersionBadge({ ver, className }: { ver: Entry["ver"]; className?: string }) {
  const t = await getTranslations("Dow4");
  const beta = ver === "beta";
  return (
    <span title={beta ? t("verBetaHint") : t("ver105Hint")} className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold", beta ? "border-brand/60 text-foreground" : "border-info/60 text-info-text", className)}>
      {beta ? t("verBeta") : t("ver105")}
    </span>
  );
}

/** A "?" next to a number that sources contradict or only estimate. */
export async function Unsure() {
  const t = await getTranslations("Dow4");
  return <abbr title={t("uncertain")} className="ml-1 cursor-help font-bold text-brand no-underline">?</abbr>;
}

/** The leading number of a hit-point note ("1 950 pour 3 motos" gives "1 950"), or the whole note when there is none. */
export const hpShort = (hp: string) => hp.match(/^~?\d[\d\s\u202f]*\d/)?.[0] ?? hp;

/** The credit metabot.gg asks for on every page that shows its figures: a plain link (no nofollow). */
export async function MetabotCredit({ className }: { className?: string }) {
  const t = await getTranslations("Dow4");
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      <a href={METABOT_URL} target="_blank" rel="noopener" className="font-semibold text-foreground underline-offset-2 hover:underline">{t("metabotCredit")}</a> · build {METABOT_BUILD}
    </p>
  );
}
