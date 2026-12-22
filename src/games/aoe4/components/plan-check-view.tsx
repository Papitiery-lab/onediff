import { getTranslations } from "next-intl/server";
import { Check, X } from "lucide-react";
import type { PlanCheck } from "@/games/aoe4/analysis/plan-check";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

/**
 * The plan 1DIFF would have given before the game, set against what each player of the team did:
 * the opening (2 TC, fast Castle, Feudal pressure…) and the army of each age against the enemy's.
 */
export async function PlanCheckView({ check, solo, lang }: { check: PlanCheck; solo: boolean; lang: Lang }) {
  const t = await getTranslations("GameAnalysis.planCheck");
  return (
    <section data-reveal className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("summary", { solo: String(solo), followed: check.followed, players: check.players.length, good: check.armiesGood, rated: check.armiesRated })}
        </p>
      </div>
      <ul className={cn("grid gap-3", check.players.length > 1 && "md:grid-cols-2", check.players.length >= 3 && "xl:grid-cols-3")}>
        {check.players.map((p) => (
          <li key={p.profileId} className="space-y-2 rounded-xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 font-medium">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={flagSrc(p.civ)} alt={civLabel(p.civ, lang)} title={civLabel(p.civ, lang)} width={36} height={24} className="h-5 w-7 shrink-0 rounded object-cover" />
              <span className="truncate">{p.name}</span>
            </p>
            <p className="flex items-start gap-2 text-sm">
              {p.followed ? <Check className="mt-0.5 size-4 shrink-0 text-teal-text" /> : <X className="mt-0.5 size-4 shrink-0 text-brand-text" />}
              <span>
                {p.followed
                  ? t("followedLine", { plan: t("role", { role: p.recommended }) })
                  : t("differedLine", { plan: t("role", { role: p.recommended }), played: t("openingName", { key: p.played }) })}
                {!p.followed && (
                  <span className="block text-xs text-muted-foreground">
                    {check.won
                      ? lang === "en"
                        ? "A different plan, and it won: the best players vary their openings too (see the marks of the top players in Builds)."
                        : "Plan différent, mais gagnant : les meilleurs joueurs varient aussi leurs ouvertures (voir les repères des meilleurs dans Builds)."
                      : t(`why.${p.recommended}`)}
                  </span>
                )}
              </span>
            </p>
            {p.armies.map((a) => (
              <p key={a.age} className="flex items-start gap-2 text-sm">
                {a.good === null ? (
                  <span className="mt-0.5 size-4 shrink-0" />
                ) : a.good ? (
                  <Check className="mt-0.5 size-4 shrink-0 text-teal-text" />
                ) : (
                  <X className="mt-0.5 size-4 shrink-0 text-brand-text" />
                )}
                <span>
                  <span className="font-medium">{t("age", { age: a.age })}</span> {t("made", { units: a.made.join(", ") })}
                  {a.good === false && a.better.length > 0 && (
                    <span className="block text-xs text-muted-foreground">{t("better", { units: a.better.join(", ") })}</span>
                  )}
                </span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{t("source")}</p>
    </section>
  );
}
