import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { hasDatabase } from "@/core/db";
import { Link } from "@/i18n/navigation";

/**
 * The proxy only checks that a session cookie exists (so crawlers and passers-by are stopped cheaply); the session itself is verified
 * here, on the server, so a made-up cookie does not open the members' games (LoL and TFT, because of the Riot key limits).
 * Nothing of the page is rendered for a visitor without a valid account. Without a database (local development) there is nothing to
 * verify against and the section stays open.
 */
async function Gate({ game, children }: { game: "lol" | "tft"; children: ReactNode }) {
  if (hasDatabase() && !(await currentUser().catch(() => null))) {
    const t = await getTranslations("MembersGate");
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">{t(game === "lol" ? "lolTitle" : "tftTitle")}</h1>
        <p className="text-muted-foreground">{t("text")}</p>
        <Link href="/compte" className="btn-press inline-flex h-12 items-center bg-brand px-6 font-bold text-on-brand">
          {t("cta")}
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

export function MembersGate({ game, children }: { game: "lol" | "tft"; children: ReactNode }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}>
      <Gate game={game}>{children}</Gate>
    </Suspense>
  );
}
