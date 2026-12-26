import { Suspense } from "react";
import { connection } from "next/server";
import { OPEN } from "@/core/site/features";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/guides", (await getTranslations("Wow"))("guidesTitle"));
}

const cards = () =>
  [
    {
      href: "/wow/guides/butin",
      k: "pveLoot",
      text: "pveLootText",
      open: OPEN.blizzard,
    },
    {
      href: "/wow/guides/builds",
      k: "pveBuilds",
      text: "buildsIntro",
      open: OPEN.warcraftlogs,
    },
    {
      href: "/wow/mythique-plus/builds",
      k: "topTitle",
      text: "topIntro",
      open: true,
    },
    {
      href: "/wow/talents",
      k: "wowTalents",
      text: "talentsPageIntro",
      open: true,
    },
    {
      href: "/wow/mythique-plus/tier-list",
      k: "tierTitle",
      text: "tierIntro",
      open: true,
    },
    { href: "/wow/routes", k: "routesTitle", text: "routesIntro", open: true },
    {
      href: "/wow/guides/pvp",
      k: "pvpTitle",
      text: "pvpIntro",
      open: OPEN.blizzard,
    },
  ] as const;

/** Read at request time: the Warcraft Logs key is on the server, not in the build. */
async function Cards() {
  await connection();
  const CARDS = cards();
  const t = await getTranslations("Wow");
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {CARDS.filter((c) => c.open).map((c) => (
        <li key={c.href}>
          <Link
            href={c.href}
            className="block h-full rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60"
          >
            <p className="font-semibold">
              {c.k === "wowTalents" ? t("talentsPageTitle") : t(c.k)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t(c.text)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">
          {t("pveTitle")}
        </h1>
        <p className="max-w-prose text-muted-foreground">{t("pveIntro")}</p>
      </header>
      <Suspense fallback={null}>
        <Cards />
      </Suspense>
      <WowSources />
    </div>
  );
}
