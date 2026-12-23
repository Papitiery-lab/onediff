import { Suspense } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CLASSES, CLASS_SPECS, classLabel, specLabel } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";

/** The 13 classes as cards, each with its specializations as tappable rows (icon and name), like the class grid of the sites players know. Two columns on a phone. */
export function ClassGrid({ href, intro }: { href: (cls: string, spec: string) => string; intro?: string }) {
  const lang = useLocale();
  return (
    <div className="space-y-3">
      {intro && <p className="text-sm text-muted-foreground">{intro}</p>}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {CLASSES.map((cls) => (
          <li key={cls} className="overflow-hidden rounded-xl border border-border bg-gradient-to-br from-muted/70 via-card to-card p-3">
            <p className="flex items-center gap-2 text-sm font-extrabold tracking-wide uppercase sm:text-base">
              <Suspense fallback={<span className="size-9" />}><ClassIcon cls={cls} size={36} /></Suspense>
              <span className="min-w-0 break-words">{classLabel(cls, lang)}</span>
            </p>
            <ul className="mt-2 space-y-0.5">
              {CLASS_SPECS[cls].map((spec) => (
                <li key={spec}>
                  <Link href={href(cls, spec)} className="flex min-h-11 items-center gap-2 rounded-lg px-1.5 text-sm text-muted-foreground transition hover:bg-info/10 hover:text-foreground">
                    <Suspense fallback={<span className="size-6" />}><ClassIcon cls={cls} spec={spec} size={26} /></Suspense>
                    <span className="truncate">{specLabel(spec, lang)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
