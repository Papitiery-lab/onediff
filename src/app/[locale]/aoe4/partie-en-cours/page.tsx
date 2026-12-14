import { Link } from "@/i18n/navigation";
import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { SharedPlayerHead } from "@/games/aoe4/components/shared-player-head";
import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { LivePanel } from "@/games/aoe4/live/live-panel";
import { LIVE_TEXTS } from "@/games/aoe4/live/texts";

type Search = { ids?: string };
type Lang = keyof typeof LIVE_TEXTS;
const langOf = (locale: string): Lang => (locale === "en" ? "en" : "fr");

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/partie-en-cours">) {
  const { locale } = await params;
  return { title: LIVE_TEXTS[langOf(locale)].title };
}

/** The signed-in player's accounts, or the ?ids= of a friend to follow. */
async function Live({ searchParams, lang }: { searchParams: Promise<Search>; lang: Lang }) {
  const t = LIVE_TEXTS[lang];
  const sp = await searchParams;
  const ids = sp.ids ? parseProfileIds([sp.ids], 5) : profileIds(await readSession()).slice(0, 5);
  if (ids.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-muted-foreground">{t.noAccount}</p>
        <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          {t.linkAccount}
        </Link>
      </div>
    );
  }
  return <LivePanel ids={ids} lang={lang} />;
}

/** Someone else's live game: the head of their profile (Martin, 14/12); one's own: the page's title and intro. */
async function Head({ searchParams, own }: { searchParams: Promise<Search>; own: ReactNode }) {
  const [sp, tp] = await Promise.all([searchParams, getTranslations("Aoe4Player")]);
  return <SharedPlayerHead ids={sp.ids} current="en-cours" title={(name) => tp("liveOf", { name })} fallback={own} />;
}

async function Content({ params, searchParams }: PageProps<"/[locale]/aoe4/partie-en-cours">) {
  const lang = langOf((await params).locale);
  const t = LIVE_TEXTS[lang];
  const own = (
    <header className="space-y-2">
      <h1 className="text-4xl font-bold tracking-tight">{t.title}</h1>
      <p className="max-w-2xl text-muted-foreground">{t.intro}</p>
    </header>
  );
  return (
    <div className="space-y-8">
      <Suspense fallback={own}>
        <Head searchParams={searchParams as Promise<Search>} own={own} />
      </Suspense>
      <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
        <Live searchParams={searchParams as Promise<Search>} lang={lang} />
      </Suspense>
    </div>
  );
}

export default function LiveGamePage(props: PageProps<"/[locale]/aoe4/partie-en-cours">) {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
      <Content {...props} />
    </Suspense>
  );
}
