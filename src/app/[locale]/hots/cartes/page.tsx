import { Anchor, Bomb, Bot, Bug, Castle, Flag, Flame, Gem, Landmark, Moon, Rocket, Skull, Sprout, Swords, type LucideIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { HotsSources } from "@/games/hots/components/sources";
import { SavoirList } from "@/games/hots/components/savoir";
import { SAVOIR } from "@/games/hots/model";
import { MAPS } from "@/games/hots/maps";

/** Our own map art: a colour and a pictogram per battleground (no Blizzard artwork, so no licence to worry about). */
const LOOK: Record<string, { hue: number; Icon: LucideIcon }> = {
  "alterac-pass": { hue: 215, Icon: Flag },
  "battlefield-of-eternity": { hue: 265, Icon: Swords },
  "blackhearts-bay": { hue: 195, Icon: Anchor },
  "braxis-holdout": { hue: 305, Icon: Bug },
  "cursed-hollow": { hue: 280, Icon: Moon },
  "dragon-shire": { hue: 25, Icon: Flame },
  "garden-of-terror": { hue: 140, Icon: Sprout },
  "hanamura-temple": { hue: 350, Icon: Rocket },
  "infernal-shrines": { hue: 8, Icon: Skull },
  "sky-temple": { hue: 50, Icon: Landmark },
  "tomb-of-the-spider-queen": { hue: 165, Icon: Gem },
  "towers-of-doom": { hue: 240, Icon: Castle },
  "volskaya-foundry": { hue: 330, Icon: Bot },
  "warhead-junction": { hue: 85, Icon: Bomb },
};

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Hots"), getLocale()]);
  return seoMetadata({ path: "/hots/cartes", locale, title: t("mapsTitle"), description: t("mapsHint") });
}

export default async function Maps() {
  const [t, lang] = await Promise.all([getTranslations("Hots"), getLocale() as Promise<Lang>]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("mapsTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("mapsHint")}</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {MAPS.map((m) => (
          <li key={m.id} id={m.id} className="scroll-mt-28 overflow-hidden rounded-xl border border-border bg-card">
            {(() => {
              const { hue, Icon } = LOOK[m.id] ?? { hue: 220, Icon: Flag };
              return (
                <div
                  aria-hidden
                  className="relative grid h-24 place-items-center overflow-hidden"
                  style={{ background: `linear-gradient(135deg, oklch(0.42 0.14 ${hue}), oklch(0.22 0.07 ${(hue + 40) % 360}))` }}
                >
                  <Icon className="size-16 text-white/85 drop-shadow-lg" strokeWidth={1.4} />
                  <span className="absolute right-3 bottom-2 font-mono text-xs text-white/80">{t("lanes", { n: m.lanes })}</span>
                </div>
              );
            })()}
            <div className="p-4">
              <h2 className="text-lg font-bold">{lang === "en" ? m.en : m.fr}</h2>
              <p className="text-xs text-muted-foreground">{lang === "en" ? m.fr : m.en} · {t("lanes", { n: m.lanes })}</p>
              <p className="mt-2 text-sm text-muted-foreground">{lang === "en" ? m.objectiveEn : m.objectiveFr}</p>
              {SAVOIR.maps[m.id] && (
                <details className="mt-3 border-t border-border pt-3">
                  <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold">{t("mapTipsTitle")}</summary>
                  <SavoirList lines={SAVOIR.maps[m.id].lines} />
                </details>
              )}
            </div>
          </li>
        ))}
      </ul>
      <HotsSources />
    </div>
  );
}
