import { getTranslations } from "next-intl/server";
import { getPlayerLoadout, type PlayerLoadout } from "@/games/wow/blizzard";
import { popularLoadout } from "@/games/wow/loadout";

export type Who = { region: string; realmSlug: string; name: string };

/** WCL gives a realm name ("Hyjal", "Les Sentinelles"): the slug the profile API wants is the same text, lower case, dashed, without accents or quotes. */
export const realmSlug = (name: string) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const SLOT_KEY: Record<string, string> = { HEAD: "head", NECK: "neck", SHOULDER: "shoulder", BACK: "back", CHEST: "chest", WRIST: "wrist", HANDS: "hands", WAIST: "waist", LEGS: "legs", FEET: "feet", FINGER_1: "rings", MAIN_HAND: "mainHand", OFF_HAND: "offHand" };

/**
 * Enchants, gems and talents of the best players (read from their public profile, up to 8): what to enchant and gem,
 * and which talents they take. Shares are among the players read.
 */
export async function LoadoutSection({ who, locale }: { who: Who[]; locale: string }) {
  const [t, read] = await Promise.all([getTranslations("Wow"), Promise.all(who.slice(0, 8).map((w) => getPlayerLoadout(w.region, w.realmSlug, w.name, locale)))]);
  const players = read.filter((x): x is PlayerLoadout => x !== null);
  if (players.length < 2) return null;
  const r = popularLoadout(players);
  const pct = (x: number) => `${Math.round(x * 100)} %`;
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">{t("loadoutBasis", { n: r.players })}</p>
      {r.talents.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("loadoutTalents")}</h2>
          <ul className="flex flex-wrap gap-2">
            {r.talents.map((x) => (
              <li key={x.name} className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm">
                {x.name} <span className="score text-xs text-muted-foreground">{pct(x.share)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {r.enchants.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("loadoutEnchants")}</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-3 sm:px-4">
            {r.enchants.filter((e) => SLOT_KEY[e.slot]).map((e) => (
              <li key={e.slot} className="grid gap-x-4 gap-y-0.5 py-2.5 text-sm sm:grid-cols-[9rem_1fr]">
                <span className="text-muted-foreground">{t(`slot_${SLOT_KEY[e.slot]}` as "slot_head")}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-0.5">
                  {e.best.map((b, k) => (
                    <span key={b.name} className={k === 0 ? "font-semibold" : "text-muted-foreground"}>
                      {b.name} <span className="score text-xs">{pct(b.share)}</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {r.gems.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("loadoutGems")}</h2>
          <ul className="flex flex-wrap gap-2">
            {r.gems.map((g) => (
              <li key={g.name} className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm">
                {g.name} <span className="score text-xs text-muted-foreground">{pct(g.share)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
