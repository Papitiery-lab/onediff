import type { Metadata, Viewport } from "next";
import { Link } from "@/i18n/navigation";
import { Suspense, type ReactNode } from "react";
import { AccountIndicator, AccountSlot } from "@/components/common/account-indicator";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import { ThemeToggle, themeScript } from "@/components/common/theme-toggle";
import { GameMenu } from "@/components/common/game-menu";
import { GameRail } from "@/components/common/game-rail";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Toaster } from "@/components/common/toaster";
import { InstallApp } from "@/components/common/install-app";
import { Autocomplete } from "@/components/common/autocomplete";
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
    appleWebApp: { capable: true, title: "1DIFF", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = {
  // Colours the phone's status bar and the app's title bar: night by default, cream by day.
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#120904" },
    { media: "(prefers-color-scheme: light)", color: "#f7e8c8" },
  ],
  viewportFit: "cover",
};

/**
 * Only the texts used by client components go to the browser. Server components read the
 * full catalogues on the server, so pages don't ship every translation in their HTML.
 * Add a namespace here when a client component starts calling useTranslations.
 */
const CLIENT_NAMESPACES = ["LanguageSwitcher", "GameMenu", "Error", "HomeSearch", "Nav", "Autocomplete", "Aoe4Chart", "MyAccounts", "InstallApp"] as const;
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
        <div aria-hidden className="site-halo fixed inset-0 -z-10" />
        <header className="site-header stripes-below sticky top-0 z-30 bg-background/75 backdrop-blur-md">
          <nav className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2 sm:gap-6">
            <Link href="/" aria-label={t("home")} className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/1diff-logo-jour.svg" alt="1DIFF" width={96} height={54} className="h-auto w-16 sm:w-24 dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width={96} height={54} className="hidden h-auto w-16 sm:w-24 dark:block" />
            </Link>
            {/* The rail lists the games on wide screens; this menu stands in for it below. */}
            <div className="xl:hidden">
              <GameMenu />
            </div>
            <form action="/aoe4/encyclopedie/recherche" role="search" className="ml-auto hidden lg:block">
              <Autocomplete
                source="encyclopedie"
                label={t("searchLabel")}
                placeholder={t("searchPlaceholder")}
                className="w-52 lg:w-60"
                listClassName="right-auto w-[26rem]"
                inputClassName="h-9 rounded-xl border border-border bg-card px-3 text-sm"
              />
            </form>
            <Suspense fallback={<AccountSlot />}>
              <AccountIndicator />
            </Suspense>
            <LanguageSwitcher />
            <ThemeToggle />
          </nav>
        </header>
        {/* The home page keeps only this light bar: its logo, search and games sit in the page (see [data-home] in globals.css). */}
        <div className="home-bar relative z-30 hidden items-center justify-end gap-3 px-4 py-4 sm:px-8">
          <Suspense fallback={<AccountSlot />}>
            <AccountIndicator />
          </Suspense>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
        <Suspense fallback={null}>
          <GameRail />
        </Suspense>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">{children}</main>
        <footer className="stripes-above mt-3 px-4 py-6 text-xs text-muted-foreground">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xl space-y-3">
              <p>{t("footerAbout")}</p>
              <InstallApp />
            </div>
            <details className="group shrink-0 sm:max-w-sm sm:text-right">
              <summary className="cursor-pointer list-none select-none hover:text-foreground [&::-webkit-details-marker]:hidden">
                <span className="underline underline-offset-2">{t("sources")}</span>
                <span id="page-sources-summary" />
              </summary>
              <ul id="page-sources" className="mt-2 space-y-1.5 text-left empty:hidden" />
              <ul className="mt-1.5 space-y-1.5 text-left">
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
              </ul>
            </details>
          </div>
        </footer>
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
