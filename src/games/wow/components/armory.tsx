/* eslint-disable @next/next/no-img-element -- Blizzard CDN images */
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { QUALITY_COLOR, type Armory } from "@/games/wow/blizzard";

const ORDER = ["HEAD", "NECK", "SHOULDER", "BACK", "CHEST", "SHIRT", "TABARD", "WRIST", "HANDS", "WAIST", "LEGS", "FEET", "FINGER_1", "FINGER_2", "TRINKET_1", "TRINKET_2", "MAIN_HAND", "OFF_HAND"];

/** The armory block of a character sheet: render, equipment with icons, stats, specs and talents. Same layout for every version. */
export async function ArmorySection({ armory, name, subtitle }: { armory: Armory; name: string; subtitle?: string }) {
  const t = await getTranslations("Wow");
  const items = [...armory.items].sort((a, b) => ORDER.indexOf(a.slotType) - ORDER.indexOf(b.slotType)).filter((i) => i.slotType !== "SHIRT" && i.slotType !== "TABARD");
  const active = armory.specs.find((s) => s.active) ?? armory.specs.find((s) => s.talents.length > 0);
  const label = (k: string) => t(`stat_${k}` as "stat_main");
  return (
    <section className="grid gap-4 rounded-xl border border-border bg-card p-4 md:grid-cols-[minmax(0,260px)_1fr]">
      <div className="flex flex-col items-center gap-3">
        {armory.render ? (
          <img src={armory.render} alt={name} className="max-h-80 w-auto object-contain" loading="lazy" />
        ) : armory.avatar ? (
          <img src={armory.avatar} alt={name} width={128} height={128} className="rounded-xl" loading="lazy" />
        ) : null}
        {subtitle && <p className="text-center text-sm text-muted-foreground">{subtitle}</p>}
        {armory.stats.length > 0 && (
          <dl className="w-full space-y-1 text-sm">
            {armory.stats.map((s) => (
              <div key={s.label} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{label(s.label)}</dt>
                <dd className="score font-semibold">
                  {s.value.toLocaleString("fr-FR")}
                  {s.pct !== undefined && <span className="ml-1 text-xs text-muted-foreground">{s.pct} %</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="min-w-0 space-y-4">
        {items.length > 0 && (
          <div>
            <h2 className="mb-2 text-lg font-semibold">{t("equipmentTitle")}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {items.map((i) => (
                <li key={`${i.slotType}${i.id}`}>
                  <Link href={`/wow/guides/butin/objet/${i.id}`} className="flex items-center gap-3 rounded-lg border border-border bg-background/40 p-2 transition hover:border-brand">
                    {i.icon ? <img src={i.icon} alt="" width={40} height={40} className="size-10 shrink-0 rounded-md border-2" style={{ borderColor: QUALITY_COLOR[i.quality] }} loading="lazy" /> : <span className="size-10 shrink-0 rounded-md bg-muted" />}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium" style={{ color: QUALITY_COLOR[i.quality] }}>
                        {i.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[i.slot, i.level && t("ilvl", { n: i.level }), i.enchant].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {active && active.talents.length > 0 && (
          <div>
            <h2 className="mb-2 text-lg font-semibold">{t("talentsTitle", { spec: active.spec })}</h2>
            <ul className="flex flex-wrap gap-1.5">
              {active.talents.map((x) => (
                <li key={x.id} className="rounded-md border border-border bg-background/40 px-2 py-1 text-xs">
                  {x.name}
                  {x.rank > 1 && <span className="ml-1 text-muted-foreground">{x.rank}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
