import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { isPausedGame, PAUSED_GAMES } from "@/core/site/features";
import { GAME_NAME } from "@/components/common/game-names";

/**
 * Shown by the proxy (src/proxy.ts) for every address of a game on pause (PAUSED_GAMES), in both languages.
 * Not indexed. The game's code and data are kept: see the project memory note "jeux-en-pause".
 */
export function generateStaticParams() {
  return PAUSED_GAMES.map((game) => ({ game }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/jeu-en-pause/[game]">) {
  const { game } = await params;
  const t = await getTranslations("GamePaused");
  return { title: t("title", { game: GAME_NAME[game] ?? game }), robots: { index: false, follow: true } };
}

export default async function GamePausedPage({ params }: PageProps<"/[locale]/jeu-en-pause/[game]">) {
  const { locale, game } = await params;
  if (!isPausedGame(game)) notFound();
  if (hasLocale(routing.locales, locale)) setRequestLocale(locale);
  const t = await getTranslations("GamePaused");
  const name = GAME_NAME[game] ?? game;
  return (
    <section className="max-w-xl space-y-4 py-10">
      <span className="inline-block rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-semibold text-brand">{t("badge")}</span>
      <h1 className="text-3xl font-bold tracking-tight">{t("heading", { game: name })}</h1>
      <p className="text-muted-foreground">{game === "dofus" ? t("bodyDofus") : t("body", { game: name })}</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          {t("home")}
        </Link>
        <Link href="/aoe4" className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm hover:border-info/60">
          {t("aoe4")}
        </Link>
      </div>
    </section>
  );
}
