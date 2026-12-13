import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import type { Tip } from "./types";
import wow from "./wow.json";
import pokemon from "./pokemon.json";
import tft from "./tft.json";

/** Tips read in creators' videos (scripts/video-tips.mjs), by game. Opinions with their source, never measures. */
const TIPS: Record<"wow" | "pokemon" | "tft", Tip[]> = { wow: wow as Tip[], pokemon: pokemon as Tip[], tft: tft as Tip[] };
export type TipGame = keyof typeof TIPS;

const wrap = (n: number, len: number) => ((n % len) + len) % len;
/** Today's pick (UTC day) in a pool. */
const pickToday = (pool: Tip[]) => pool[wrap(Math.floor(Date.now() / 86_400_000), pool.length)];

function Source({ tip, label }: { tip: Tip; label: string }) {
  return (
    <a href={`https://youtu.be/${tip.video}`} target="_blank" rel="noopener noreferrer" className="font-medium whitespace-nowrap text-info-text hover:underline">
      ▶ {label}
    </a>
  );
}

/** One tip of the day (UTC day), the same all day for everybody. Wrap it in <Suspense>: it reads the clock. */
export async function GameDayTip({ game, tags }: { game: TipGame; tags?: string[] }) {
  await connection();
  const [t, locale] = await Promise.all([getTranslations("CreatorTips"), getLocale()]);
  const pool = TIPS[game].filter((x) => !tags || x.tags.some((g) => tags.includes(g)));
  if (pool.length === 0) return null;
  const tip = pickToday(pool);
  return (
    <section className="min-h-36 rounded-xl border border-info/50 bg-info-surface p-5">
      <p className="text-xs font-semibold tracking-wide text-info-text uppercase">{t("dayTitle")}</p>
      <p className="mt-1.5 text-lg leading-snug font-semibold">{locale === "en" ? tip.en : tip.fr}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("dayNote")} <Source tip={tip} label={tip.channel ?? "YouTube"} />
      </p>
    </section>
  );
}

/** Under a tier list or a meta page: what creators think, as dated opinions with a link to the video. Hidden when no tip matches. */
export async function CreatorOpinions({ game, tags, limit = 6, title }: { game: TipGame; tags?: string[]; limit?: number; title?: string }) {
  const [t, locale] = await Promise.all([getTranslations("CreatorTips"), getLocale()]);
  const rows = TIPS[game].filter((x) => !tags || x.tags.some((g) => tags.includes(g))).slice(0, limit);
  if (rows.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby={`opinions-${game}`}>
      <div className="space-y-1">
        <h2 id={`opinions-${game}`}>{title ?? t("opinionsTitle")}</h2>
        <p className="text-xs text-muted-foreground">{t("opinionsNote")}</p>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {rows.map((k) => (
          <li key={k.id} className="space-y-1 rounded-xl border border-border bg-card p-3">
            <p className="text-sm">{locale === "en" ? k.en : k.fr}</p>
            <p className="text-xs text-muted-foreground">
              <Source tip={k} label={t("source", { channel: k.channel ?? "YouTube" })} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
