import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";
import type { Messages } from "next-intl";
import { getTranslations } from "next-intl/server";

type Key = Exclude<keyof Messages["Aoe4Tools"], "title">;

/** The encyclopedia lives with the tools (feedback from a tester, 05/12). */
const TOOLS: { href: string; key: Key }[] = [
  { href: "/aoe4/encyclopedie", key: "encyclopedia" },
  { href: "/aoe4/outils/arbre", key: "arbre" },
  { href: "/aoe4/outils/matchups", key: "matchups" },
  { href: "/aoe4/outils/simulateur", key: "simulateur" },
  { href: "/aoe4/outils/production", key: "production" },
  { href: "/aoe4/outils/cartes", key: "cartes" },
  { href: "/aoe4/outils/meilleures-parties", key: "meilleuresParties" },
];

export async function generateMetadata() {
  const t = await getTranslations("Aoe4Tools");
  return { title: `${t("title")} Age of Empires IV` };
}

export default async function ToolsPage() {
  const t = await getTranslations("Aoe4Tools");
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map(({ href, key }, i) => (
          <li key={href}>
            <Link
              href={href}
              className={cn(
                "group block h-full rounded-xl border border-border bg-card/60 p-4 transition-colors hover:border-info",
                i === 0 && "shadow-stack mr-2.5 mb-2.5",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{t(`${key}.title`)}</h2>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-info-text" />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t(`${key}.text`)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
