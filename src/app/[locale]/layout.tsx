import { CONTACT_EMAIL, FEEDBACK_EMAIL } from "@/core/contact";
import { donateUrl } from "@/core/donate";
import { siteUrl } from "@/core/site/url";
import type { Metadata, Viewport } from "next";
import { Link } from "@/i18n/navigation";
import { Suspense, type ReactNode } from "react";
import { AccountIndicator, AccountSlot } from "@/components/common/account-indicator";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "@/components/common/breadcrumbs";
import { ThemeToggle, themeScript } from "@/components/common/theme-toggle";
import { GameSwitcher } from "@/components/common/game-switcher";
import { StickyVars } from "@/components/common/sticky-vars";
import { GameRail } from "@/components/common/game-rail";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Toaster } from "@/components/common/toaster";
import { ExternalLinks } from "@/components/common/external-links";
import { MotionLayer } from "@/components/common/motion-layer-lazy";
import { Coffee } from "lucide-react";
import { PageBackdrop } from "@/components/common/page-backdrop";
import { HeaderSearch } from "@/components/common/header-search";
import { NextIntlClientProvider, type Messages } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    title: { default: "1DIFF", template: "%s · 1DIFF" },
    description: t("description"),
    // Installed on a phone or Windows (see app/manifest.ts), 1DIFF opens full screen like an app.
    applicationName: "1DIFF",
    // Absolute links for link previews (Discord, X…): the picture comes from opengraph-image.tsx.
    metadataBase: new URL(siteUrl()),
    openGraph: { siteName: "1DIFF", type: "website", description: t("description") },
    twitter: { card: "summary_large_image" },
    appleWebApp: { capable: true, title: "1DIFF", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = {
  // Colours the phone's status bar and the app's title bar: night by default, cream by day.
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#120904" },
    { media: "(prefers-color-scheme: light)", color: "#dde6f1" },
  ],
  viewportFit: "cover",
};

/**
 * Only the texts used by client components go to the browser. Server components read the
 * full catalogues on the server, so pages don't ship every translation in their HTML.
 * Add a namespace here when a client component starts calling useTranslations.
 */
const CLIENT_NAMESPACES = ["LanguageSwitcher", "Error", "HomeSearch", "Nav", "Autocomplete", "Aoe4Chart", "MyAccounts", "InstallApp", "HeaderSearch", "Aoe4Preview", "PokemonBuilder", "PokemonPlayer", "PokemonSim", "Predictions", "Aoe4BuildsFace", "Aoe4Celebration", "Aoe4ArmySim", "Aoe4BuildTimer", "Aoe4TechTree", "WowFavorites", "CoinBalance", "Aoe4PlanQuiz", "Dofus"] as const;
function pickClientMessages(messages: Messages) {
  return Object.fromEntries(CLIENT_NAMESPACES.map((ns) => [ns, messages[ns]]));
}

function sourceLink(href: string) {
  return function SourceLink(chunks: ReactNode) {
    return (
      <a className="underline underline-offset-2" href={href}>
        {chunks}
      </a>
    );
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const t = await getTranslations("Layout");
  const tPrivacy = await getTranslations("Privacy");
  const tNotes = await getTranslations("ReleaseNotes");
  const tSupport = await getTranslations("Support");
  const donate = donateUrl();
  const messages = await getMessages();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn("h-full antialiased", GeistSans.variable, GeistMono.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <NextIntlClientProvider messages={pickClientMessages(messages)}>
        <a
          href="#contenu"
          className="sr-only z-50 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-lg focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:outline-2 focus:outline-info"
        >
          {t("skipToContent")}
        </a>
        <div aria-hidden className="site-halo fixed inset-0 -z-10" />
        <div aria-hidden className="site-dots pixel-dots pointer-events-none fixed inset-x-0 top-0 -z-10 h-[75vh]" />
        <header className="site-header stripes-below sticky top-0 z-[var(--z-menu)] bg-background/75 backdrop-blur-md">
          <nav className="mx-auto flex max-w-5xl xl:max-w-6xl 2xl:max-w-7xl items-center gap-3 px-4 py-2 max-[340px]:gap-2 sm:gap-6">
            {/* The games button, at the top left of every page; on phones it also holds language and theme. */}
            <GameSwitcher extras={<><LanguageSwitcher /><ThemeToggle /></>} />
            <Link href="/" aria-label={t("home")} className="shrink-0 max-sm:-mx-2 max-sm:px-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/1diff-logo-jour.svg" alt="1DIFF" width={110} height={62} className="h-auto w-[110px] max-sm:hidden dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width={110} height={62} className="hidden h-auto w-[110px] dark:sm:block" />
              {/* Phones: the "1" alone. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/1diff-un-nuit.svg" alt="1DIFF" width={30} height={38} className="h-[38px] w-auto sm:hidden" />
            </Link>
            {/* The site is a closed beta: the tag shows on every page, the app and phones included. */}
            <span className="-ml-1 shrink-0 rounded border border-brand/60 bg-brand/15 px-2 py-1 font-pixel text-xs leading-none tracking-wider text-brand-text max-sm:hidden sm:-ml-3">BETA</span>
            {/* Search and profile side by side, pushed to the right. */}
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <HeaderSearch />
              <Suspense fallback={<AccountSlot />}>
                <AccountIndicator />
              </Suspense>
            </div>
            <div className="flex items-center gap-3 max-sm:hidden sm:gap-6">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </nav>
        </header>
        {/* The home page keeps only this light bar: its logo, search and games sit in the page (see [data-home] in globals.css). */}
        <div className="home-bar relative z-[var(--z-menu)] hidden items-center justify-end gap-3 px-4 py-4 sm:px-8">
          <GameSwitcher extras={<><LanguageSwitcher /><ThemeToggle /></>} />
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <HeaderSearch />
            <Suspense fallback={<AccountSlot />}>
              <AccountIndicator />
            </Suspense>
          </div>
          <div className="flex items-center gap-3 max-sm:hidden">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
        <Suspense fallback={null}>
          <GameRail />
        </Suspense>
        <main id="contenu" tabIndex={-1} className="relative isolate focus:outline-none mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl min-h-svh flex-1 px-4 py-10">
          {/* min-h-svh: the footer starts below the screen, so pages that stream in never push it (layout shift, Speed Insights). */}
          <PageBackdrop />
          <Suspense fallback={null}>
            <Breadcrumbs />
          </Suspense>
          {children}
        </main>
        <footer className="stripes-above mt-3 px-4 py-8 text-xs text-muted-foreground">
          <div className="mx-auto flex max-w-5xl xl:max-w-6xl 2xl:max-w-7xl flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-10">
            <div className="max-w-md space-y-3">
              <p>{t("footerAbout")}</p>
              <nav aria-label={t("footerLinks")} className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <Link href="/confidentialite" className="inline-flex min-h-10 items-center underline underline-offset-2 hover:text-foreground">
                  {tPrivacy("link")}
                </Link>
                <Link href="/notes-de-version" className="inline-flex min-h-10 items-center underline underline-offset-2 hover:text-foreground">
                  {tNotes("link")}
                </Link>
              </nav>
            </div>
            <div className="flex flex-col gap-3 sm:items-end sm:text-right">
              {donate ? (
                <a
                  href={donate}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press inline-flex items-center gap-2.5 self-start rounded-xl border border-brand bg-brand px-4 py-2.5 text-sm font-bold text-on-brand shadow-[0_3px_0_rgb(0_0_0/0.25)] transition-transform hover:-translate-y-0.5 sm:self-end"
                >
                  <Coffee className="size-5" aria-hidden />
                  {tSupport("donate")}
                </a>
              ) : null}
              {donate ? <p className="max-w-xs">{tSupport("donateNote")}</p> : null}
              <p className="max-w-xs">
                {tSupport("feedback")}{" "}
                <a href={`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(tSupport("feedbackSubject"))}`} className="font-medium underline underline-offset-2 hover:text-foreground">
                  {FEEDBACK_EMAIL}
                </a>
              </p>
              <p>
                {tSupport("contact")}{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-2 hover:text-foreground">
                  {CONTACT_EMAIL}
                </a>
              </p>
            </div>
          </div>
          <details className="group mx-auto mt-5 max-w-5xl xl:max-w-6xl 2xl:max-w-7xl border-t border-border pt-4">
            <summary className="cursor-pointer list-none select-none hover:text-foreground [&::-webkit-details-marker]:hidden">
              <span className="underline underline-offset-2">{t("sources")}</span>
              <span id="page-sources-summary" />
            </summary>
            <ul id="page-sources" className="mt-2 space-y-1.5 empty:hidden" />
            <ul className="mt-1.5 space-y-1.5">
              <li>{t.rich("sourceAoe4world", { link: sourceLink("https://aoe4world.com") })}</li>
              <li>{t.rich("sourceAoe4guides", { link: sourceLink("https://aoe4guides.com") })}</li>
              <li>{t.rich("sourceDataDragon", { link: sourceLink("https://developer.riotgames.com/docs/lol#data-dragon") })}</li>
              <li>
                {t.rich("sourceLiquipedia", {
                  link: sourceLink("https://liquipedia.net/ageofempires"),
                  license: sourceLink("https://creativecommons.org/licenses/by-sa/3.0/"),
                })}
              </li>
              <li>{t("sourceVisuals")}</li>
              <li>{t("footerMicrosoft")}</li>
              <li>{t("footerRiot")}</li>
              <li>{t("footerBlizzard")}</li>
            </ul>
          </details>
        </footer>
          <Toaster />
          <ExternalLinks />
          <MotionLayer />
          <StickyVars />
        </NextIntlClientProvider>
        {/* Visits and page speed, counted by Cloudflare Web Analytics without cookies (no consent banner needed). The token is public. */}
        {process.env.NODE_ENV === "production" && (
          // The snippet as Cloudflare gives it (plain tag in the page, token in data-cf-beacon), not injected after hydration.
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN || "f3534fa1b7e14277ba97dd4f5ab5fe19" })}
          />
        )}
      </body>
    </html>
  );
}
