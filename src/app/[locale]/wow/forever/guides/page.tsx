import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ForeverSource } from "@/games/wow/components/forever-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("fgTitle") };
}

const CARDS = [
  { href: "/wow/forever/guides/quetes", k: "fgQuests", text: "fgQuestsText" },
  { href: "/wow/forever/guides/metiers", k: "fgProfs", text: "fgProfsText" },
] as const;

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("fgTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("fgIntro")}</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2">
        {CARDS.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="block h-full rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
              <p className="font-semibold">{t(c.k)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t(c.text)}</p>
            </Link>
          </li>
        ))}
        <li className="rounded-xl border border-dashed border-border p-4">
          <p className="font-semibold">{t("fgWritten")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("fgWrittenText")}</p>
        </li>
      </ul>
      <Link href="/wow/forever/personnage" className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
        {t("foreverGoSheet")}
      </Link>
      <ForeverSource />
    </div>
  );
}
