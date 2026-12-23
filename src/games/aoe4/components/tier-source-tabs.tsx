import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";

/** Switch between the ladder tier list (everyone's ranked games) and the pro one (tournaments). */
export async function TierSourceTabs({ current }: { current: "ladder" | "pro" }) {
  const t = await getTranslations("ProTier");
  const items = [
    { id: "ladder", href: "/aoe4/civilisations", label: t("ladder"), desc: t("ladderDesc") },
    { id: "pro", href: "/aoe4/esport/tier-list", label: t("pro"), desc: t("proDesc") },
  ] as const;
  return (
    <nav aria-label={t("source")} className="inline-flex rounded-lg border border-border p-1">
      {items.map((i) => (
        <Link
          key={i.id}
          href={i.href}
          aria-current={current === i.id ? "page" : undefined}
          title={i.desc}
          className={cn("rounded-md px-3 py-1.5 text-sm", current === i.id ? "bg-brand/15 font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
