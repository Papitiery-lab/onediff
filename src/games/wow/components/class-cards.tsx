import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { CLASSES, CLASS_SPECS, buildHref, classSlug } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";

/** The 13 classes as cards: the class icon and its specializations as icons, one tap to a spec's builds. Works on a phone (two columns). */
export function ClassCards() {
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {CLASSES.map((cls) => (
        <li key={cls} className="rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card p-3">
          <Link href={`/wow/classe/${classSlug(cls)}`} className="flex items-center gap-2 font-bold hover:text-brand-text">
            <Suspense fallback={<span className="size-8" />}>
              <ClassIcon cls={cls} size={32} />
            </Suspense>
            <span className="truncate">{cls}</span>
          </Link>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {CLASS_SPECS[cls].map((spec) => (
              <li key={spec}>
                <Link href={buildHref(cls, spec)} title={`${spec} ${cls}`} aria-label={`${spec} ${cls}`} className="block rounded-md hover:ring-2 hover:ring-info/60">
                  <Suspense fallback={<span className="inline-block size-6" />}>
                    <ClassIcon cls={cls} spec={spec} size={26} />
                  </Suspense>
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
