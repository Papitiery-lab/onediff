import { Suspense } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { currentUser } from "@/core/account/current";
import { arenaReferences } from "@/games/pokemon/arena/references";
import { DuelRoom } from "@/games/pokemon/components/duel-room";

/** A battle between two 1DIFF players, opened from the link the host shared. Private: never indexed. */
export async function generateMetadata() {
  const t = await getTranslations("PokemonArena");
  return { title: t("duel.pageTitle"), robots: { index: false, follow: false } };
}

export default function DuelPage({ params }: PageProps<"/[locale]/pokemon-champions/combat/duel/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, t, user] = await Promise.all([params, getTranslations("PokemonArena"), currentUser().catch(() => null)]);
  return (
    <>
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("duel.pageTitle")}</h1>
        <p className="text-muted-foreground">{t("duel.pageIntro")}</p>
      </header>
      {user ? <Room id={id} /> : (
        <section className="space-y-3 rounded-xl border border-border bg-card p-6">
          <p className="text-lg font-bold">{t("duel.signInTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("duel.signInHint")}</p>
          <Link href="/compte" className="inline-flex items-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand">{t("duel.signIn")}</Link>
        </section>
      )}
    </>
  );
}

async function Room({ id }: { id: string }) {
  const [references, messages] = await Promise.all([arenaReferences(), getMessages()]);
  return (
    <NextIntlClientProvider messages={{ PokemonArena: messages.PokemonArena }}>
      <DuelRoom id={id} references={references} />
    </NextIntlClientProvider>
  );
}
