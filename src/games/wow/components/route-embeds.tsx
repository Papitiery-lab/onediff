import { getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { getPopularRoutes } from "@/games/wow/routes";

/**
 * The most popular Keystone.guru routes of a dungeon, each opened on demand in Keystone.guru's own embed (nothing loads until it is opened),
 * with its author and size, and a link back to the route on Keystone.guru. Falls back to a plain link when the API cannot be reached.
 */
export async function RouteEmbeds({ dungeon }: { dungeon: string }) {
  const [t, routes] = await Promise.all([getTranslations("Wow"), getPopularRoutes(dungeon)]);
  if (!routes) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("routesUnavailable")}{" "}
        <a href="https://keystone.guru" target="_blank" rel="noopener" className="font-medium text-brand-text underline">
          Keystone.guru
        </a>
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {routes.map((r) => (
        <li key={r.key}>
          <details className="group rounded-xl border border-border bg-background/50">
            <summary className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{r.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{[r.author, t("routePulls", { n: r.pulls }), r.forces != null && t("routeForces", { n: r.forces })].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden>
                ▾
              </span>
            </summary>
            <div className="space-y-2 border-t border-border p-2">
              <iframe src={r.embed} title={r.title} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" className="h-[420px] w-full rounded-lg border border-border sm:h-[520px]" />
              <a href={r.view} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-text hover:underline">
                {t("routeOpen")} <ExternalLink className="size-3.5" aria-hidden />
              </a>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
