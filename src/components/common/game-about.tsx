import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { siteUrl } from "@/core/site/url";

export type AboutGame = "aoe4" | "dow4" | "sc2" | "hots" | "pokemon" | "wow";

/**
 * Plain text at the foot of a game's home page (audit 14/12, content SEO 4/10): what the game's section holds, with a link to each
 * part. It gives search engines text and internal links to read, and visitors a map. The ItemList names the same links.
 */
export async function GameAbout({ game, path }: { game: AboutGame; path: string }) {
  const t = await getTranslations("GameAbout");
  const links = t.raw(`${game}.links`) as { href: string; label: string }[];
  const base = siteUrl();
  const data = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t(`${game}.title`),
    itemListElement: links.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.label, url: `${base}${l.href}` })),
  };
  return (
    <section aria-labelledby={`about-${game}`} className="space-y-3 border-t border-border pt-8" data-path={path}>
      <h2 id={`about-${game}`} className="text-xl font-bold">{t(`${game}.title`)}</h2>
      <p className="max-w-3xl text-sm text-muted-foreground">{t(`${game}.text`)}</p>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href as never} className="inline-flex min-h-8 items-center rounded-lg border border-border px-3 text-sm hover:border-info hover:text-info-text">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    </section>
  );
}
