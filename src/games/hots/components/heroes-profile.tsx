import { ExternalLink } from "lucide-react";
import { getTranslations } from "next-intl/server";

const BASE = "https://www.heroesprofile.com";

/**
 * Outbound links to Heroes Profile (tier list and talents). No data of theirs is shown or copied.
 * Agreed with them: visible link, no rel="noreferrer" (they want the referrer for attribution).
 */
export async function HeroesProfileLinks() {
  const t = await getTranslations("Hots");
  const links = [
    { href: `${BASE}/Global/Hero/`, label: t("hpHeroes") },
    { href: `${BASE}/Global/Talents/`, label: t("hpTalents") },
    { href: `${BASE}/`, label: t("hpHome") },
  ];
  return (
    <section className="rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card p-5">
      <h2 className="text-[26px] font-bold tracking-tight">{t("hpTitle")}</h2>
      <p className="mt-1 max-w-2xl text-base text-muted-foreground">{t("hpText")}</p>
      <ul className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {links.map((l) => (
          <li key={l.href}>
            <a
              href={l.href}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-info/60 px-4 text-base font-semibold text-info-text hover:bg-info-surface sm:w-auto"
            >
              {l.label} <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only">{t("hpOut")}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
