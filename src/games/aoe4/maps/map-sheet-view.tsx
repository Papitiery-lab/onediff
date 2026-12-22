import { getTranslations } from "next-intl/server";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { intlLocale, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import type { MapSheet } from "./maps";
import type { MapNote } from "./notes";

type T = Awaited<ReturnType<typeof getTranslations<"Aoe4Maps">>>;

const listOf = (civs: string[], lang: Lang) => new Intl.ListFormat(intlLocale(lang), { type: "conjunction" }).format(civs.map((c) => civLabel(c, lang)));

/** A map note as a sentence, civ slugs written out as names. */
export function mapNoteText(t: T, note: MapNote, lang: Lang): string {
  const civs = note.values.civs ? listOf(note.values.civs, lang) : "";
  return t(`notes.${note.key}`, { civs });
}

const TONE = { good: "bg-teal/15 text-teal-text", mid: "bg-mustard/15 text-mustard-text", bad: "bg-danger/15 text-danger", plain: "bg-muted text-muted-foreground" };

function Tag({ tone = "plain", children }: { tone?: keyof typeof TONE; children: React.ReactNode }) {
  return <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", TONE[tone])}>{children}</span>;
}

/** The map's key traits as tags: water, openness, walls, gold. */
export function MapTags({ t, map }: { t: T; map: MapSheet }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <Tag>{t("kind", { kind: map.kind })}</Tag>
      <Tag>{t("openness", { value: map.openness })}</Tag>
      <Tag tone={map.walls === "easy" ? "good" : map.walls === "medium" ? "mid" : "bad"}>{t("walls", { value: map.walls })}</Tag>
      <Tag tone={map.gold.exposure === "safe" ? "good" : map.gold.exposure === "mixed" ? "mid" : "bad"}>{t("goldExposure", { value: map.gold.exposure })}</Tag>
    </span>
  );
}

/** The whole sheet of a map. */
export function MapSheetView({ t, map, lang }: { t: T; map: MapSheet; lang: Lang }) {
  const levels = [
    ["gold", map.gold.amount],
    ["food", map.food],
    ["wood", map.wood],
  ] as const;
  return (
    <div className="space-y-4">
      <MapTags t={t} map={map} />
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {levels.map(([what, value]) => (
          <span key={what}>{t("level", { what, value })}</span>
        ))}
        <span>{t("sites", { value: map.sacredSites })}</span>
        <span>{t("trade", { value: map.tradePosts })}</span>
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">{t("layout")}</h3>
          <p className="text-sm">{map.layout[lang]}</p>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">{t("resources")}</h3>
          <p className="text-sm">{map.resources[lang]}</p>
        </div>
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">{t("tips")}</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {map.tips.map((tip) => (
            <li key={tip.en}>{tip[lang]}</li>
          ))}
        </ul>
      </div>
      {map.team && (
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">{t("team")}</h3>
          <p className="text-sm">{map.team[lang]}</p>
        </div>
      )}
      {(map.favours.length > 0 || map.hinders.length > 0) && (
        <p className="flex flex-wrap items-center gap-1.5 text-xs">
          {map.favours.length > 0 && <span className="text-muted-foreground">{t("favours")}</span>}
          {map.favours.map((p) => (
            <Tag key={p} tone="good">
              {t("plan", { plan: p })}
            </Tag>
          ))}
          {map.hinders.length > 0 && <span className="ml-2 text-muted-foreground">{t("hinders")}</span>}
          {map.hinders.map((p) => (
            <Tag key={p} tone="bad">
              {t("plan", { plan: p })}
            </Tag>
          ))}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {map.partial && <>{t("partial")} </>}
        <a href={map.source} target="_blank" rel="noreferrer" className="hover:underline">
          {t("source")}
        </a>
      </p>
    </div>
  );
}
