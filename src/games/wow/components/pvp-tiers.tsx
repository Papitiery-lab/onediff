import { TierBlock, TierCard } from "@/components/common/tier-block";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { recordPvpDay } from "@/games/wow/pvp-history";
import { classLabel, specLabel } from "@/games/wow/classes";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { PVP_BRACKETS, type PvpBracketId } from "@/games/wow/blizzard";
import { getPvpSpecUsage, offeredFloors, PVP_FLOORS, withFloor, type PvpSpec } from "@/games/wow/pvp";
import { DataStamp } from "@/games/wow/components/data-stamp";
import { ClassIcon } from "@/games/wow/components/class-icon";

export const TIER_COLOR: Record<PvpSpec["tier"], string> = { S: "#ff8f1f", A: "#f6b52a", B: "#14c4b4", C: "#3d8bff" };
export const CLASS_COLOR: Record<string, string> = {
  "Death Knight": "#C41E3A", "Demon Hunter": "#A330C9", Druid: "#FF7C0A", Evoker: "#33937F", Hunter: "#AAD372", Mage: "#3FC7EB", Monk: "#00FF98", Paladin: "#F48CBA", Priest: "#FFFFFF", Rogue: "#FFF468", Shaman: "#0070DD", Warlock: "#8788EE", Warrior: "#C69B6D",
};

export const parseBracket = (v: string | string[] | undefined): PvpBracketId => {
  const b = (Array.isArray(v) ? v[0] : v) ?? "";
  return (PVP_BRACKETS as readonly string[]).includes(b) ? (b as PvpBracketId) : "3v3";
};

export async function BracketTabs({ base, bracket }: { base: string; bracket: PvpBracketId }) {
  const t = await getTranslations("Wow");
  return (
    <nav className="flex flex-wrap gap-2" aria-label={t("pvpMetaTitle")}>
      {PVP_BRACKETS.map((x) => (
        <Link key={x} href={`${base}?mode=${x}`} className={`inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium transition ${x === bracket ? "border-info bg-info/15 text-foreground" : "border-border bg-card hover:border-info"}`}>
          {t(`bracket_${x}` as "bracket_2v2")}
        </Link>
      ))}
    </nav>
  );
}

export const parseFloor = (v: string | string[] | undefined): number => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return (PVP_FLOORS as readonly number[]).includes(n) ? n : 0;
};

/** Rating floor pills (all, 1800+, 2150+, 2400+): the usage and win rate are recomputed on the players above it. */
export async function FloorTabs({ base, bracket, floor }: { base: string; bracket: PvpBracketId; floor: number }) {
  const [t, raw] = await Promise.all([getTranslations("Wow"), getPvpSpecUsage(bracket)]);
  const floors = [0, ...(raw ? offeredFloors(raw) : []), ...(floor && !(raw && offeredFloors(raw).includes(floor)) ? [floor] : [])];
  if (floors.length < 2) return null;
  return (
    <nav className="flex flex-wrap items-center gap-2" aria-label={t("pvpFloorLabel")}>
      <span className="text-sm text-muted-foreground">{t("pvpFloorLabel")}</span>
      {floors.map((x) => (
        <Link key={x} href={`${base}?mode=${bracket}${x ? `&min=${x}` : ""}`} className={`inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium transition ${x === floor ? "border-info bg-info/15 text-foreground" : "border-border bg-card hover:border-info"}`}>
          {x ? `${x}+` : t("pvpFloorAll")}
        </Link>
      ))}
    </nav>
  );
}

/** The spec tier list of a ladder: S to C, with class and spec icons, the share of the sample playing each, win rate and faction split. */
export async function PvpTiers({ bracket, floor = 0 }: { bracket: PvpBracketId; floor?: number }) {
  const [t, raw, lang] = await Promise.all([getTranslations("Wow"), getPvpSpecUsage(bracket), getLocale()]);
  if (!raw) return <EmptyState>{t("pvpDown")}</EmptyState>;
  recordPvpDay();
  const data = withFloor(raw, floor);
  if (data.specs.length === 0) return <EmptyState>{t("pvpFloorEmpty", { floor })}</EmptyState>;
  return (
    <div className="space-y-3">
      <DataStamp season={raw.season ? t("pvpSeason", { n: raw.season }) : ""} at={raw.at} />
      <p className="text-sm text-muted-foreground">{t("pvpTierBasis", { n: data.players, min: data.minRating })}</p>
      {(["S", "A", "B", "C"] as const).map((tier) => {
        const row = data.specs.filter((s) => s.tier === tier);
        if (row.length === 0) return null;
        return (
          <TierBlock key={tier} tier={tier} label={t("tier")} featured={tier === "S"}>
            {row.map((s) => (
              <TierCard
                key={s.cls + s.spec}
                icon={<Suspense fallback={null}><ClassIcon cls={s.cls} spec={s.spec} size={32} /></Suspense>}
                name={specLabel(s.spec, lang)}
                sub={[classLabel(s.cls, lang), s.winRate !== null ? t("pvpWinRate", { pct: Math.round(s.winRate * 100) }) : null, s.horde !== null ? t("pvpHorde", { pct: Math.round(s.horde * 100) }) : null].filter(Boolean).join(" · ")}
                figure={`${Math.round(s.share * 100)} %`}
                title={t("pvpTierShare", { pct: Math.round(s.share * 100) })}
              />
            ))}
          </TierBlock>
        );
      })}
    </div>
  );
}

/** The PvP guide: per spec, the best players who play it (to open their sheet) and a link to compare the talents of the two best. */
export async function PvpGuide({ bracket }: { bracket: PvpBracketId }) {
  const [t, data, lang] = await Promise.all([getTranslations("Wow"), getPvpSpecUsage(bracket), getLocale()]);
  if (!data) return <EmptyState>{t("pvpDown")}</EmptyState>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {data.specs.map((s) => {
        const [a, b] = s.players;
        const compare = a && b ? `/wow/talents?${new URLSearchParams({ ar: "eu", arealm: a.realmSlug, aname: a.name, br: "eu", brealm: b.realmSlug, bname: b.name })}` : null;
        return (
          <li key={s.cls + s.spec} className="space-y-2 rounded-xl border border-border bg-card p-3" style={{ borderLeft: `4px solid ${CLASS_COLOR[s.cls] ?? "#888"}` }}>
            <div className="flex items-center gap-2">
              <Suspense fallback={null}>
                <ClassIcon cls={s.cls} spec={s.spec} size={32} />
              </Suspense>
              <h2 className="min-w-0 flex-1 truncate font-semibold">
                {specLabel(s.spec, lang)} <span className="font-normal text-muted-foreground">{classLabel(s.cls, lang)}</span>
              </h2>
              <span className="score rounded-md px-2 py-0.5 text-sm font-extrabold text-black" style={{ background: TIER_COLOR[s.tier] }}>
                {s.tier}
              </span>
            </div>
            <ul className="divide-y divide-border text-sm">
              {s.players.slice(0, 5).map((p) => (
                <li key={p.name + p.realmSlug}>
                  <Link href={`/wow/personnage/eu/${p.realmSlug}/${encodeURIComponent(p.name)}`} className="flex min-h-11 items-center gap-3 hover:text-brand-text">
                    <span className="score w-10 shrink-0 text-muted-foreground">#{p.rank}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                    <span className="score shrink-0 font-bold">{p.rating}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/wow/guides/pvp/build?${new URLSearchParams({ mode: bracket, classe: s.cls, spec: s.spec })}`} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
              {t("pvpSeeBuild")}
            </Link>
            {compare && (
              <Link href={compare} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
                {t("pvpCompareTop")}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
