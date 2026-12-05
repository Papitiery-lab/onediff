import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountIndicator, SignInLink } from "@/components/common/account-indicator";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import { ThemeToggle, themeScript } from "@/components/common/theme-toggle";
import { GameMenu } from "@/components/common/game-menu";
import { GameRail } from "@/components/common/game-rail";
import { Toaster } from "@/components/common/toaster";
import { Autocomplete } from "@/components/common/autocomplete";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "1DIFF", template: "%s · 1DIFF" },
  description: "Profils, analyse de parties, patch notes, tier lists et e-sport. Sans pub.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={cn("h-full antialiased", GeistSans.variable, GeistMono.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <div aria-hidden className="site-halo fixed inset-0 -z-10" />
        <header className="site-header stripes-below sticky top-0 z-30 bg-background/75 backdrop-blur-md">
          <nav className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2 sm:gap-6">
            <Link href="/" aria-label="1DIFF, accueil" className="shrink-0">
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
                label="Chercher une civ, une unité, un bâtiment ou une techno"
                placeholder="Civ, unité, bâtiment, techno…"
                className="w-52 lg:w-60"
                listClassName="right-auto w-[26rem]"
                inputClassName="h-9 rounded-xl border border-border bg-card px-3 text-sm"
              />
            </form>
            <Suspense fallback={<SignInLink />}>
              <AccountIndicator />
            </Suspense>
            <ThemeToggle />
          </nav>
        </header>
        {/* The home page keeps only this light bar: its logo, search and games sit in the page (see [data-home] in globals.css). */}
        <div className="home-bar relative z-30 hidden items-center justify-end gap-3 px-4 py-4 sm:px-8">
          <Suspense fallback={<SignInLink />}>
            <AccountIndicator />
          </Suspense>
          <ThemeToggle />
        </div>
        <Suspense fallback={null}>
          <GameRail />
        </Suspense>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">{children}</main>
        <footer className="stripes-above mt-3 px-4 py-6 text-xs text-muted-foreground">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <p className="max-w-xl">
              1DIFF, site non commercial et open source. Jeux et visuels © leurs éditeurs ; non approuvé par Microsoft ni par
              Riot Games.
            </p>
            <details className="group shrink-0 sm:max-w-sm sm:text-right">
              <summary className="cursor-pointer list-none select-none hover:text-foreground [&::-webkit-details-marker]:hidden">
                <span className="underline underline-offset-2">Sources et mentions</span>
                <span id="page-sources-summary" />
              </summary>
              <ul id="page-sources" className="mt-2 space-y-1.5 text-left empty:hidden" />
              <ul className="mt-1.5 space-y-1.5 text-left">
                <li>
                  Parties, classements et données de jeu :{" "}
                  <a className="underline underline-offset-2" href="https://aoe4world.com">
                    aoe4world
                  </a>
                  .
                </li>
                <li>
                  Build orders :{" "}
                  <a className="underline underline-offset-2" href="https://aoe4guides.com">
                    aoe4guides.com
                  </a>
                  , écrits par la communauté.
                </li>
                <li>
                  Champions, objets et runes de LoL :{" "}
                  <a className="underline underline-offset-2" href="https://developer.riotgames.com/docs/lol#data-dragon">
                    Data Dragon
                  </a>
                  .
                </li>
                <li>
                  E-sport :{" "}
                  <a className="underline underline-offset-2" href="https://liquipedia.net/ageofempires">
                    Liquipedia
                  </a>{" "}
                  et ses contributeurs,{" "}
                  <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
                    CC BY-SA 3.0
                  </a>
                  .
                </li>
                <li>
                  Visuels de l&apos;accueil : Steam (Age of Empires IV, Microsoft) et Data Dragon (Riot Games).
                </li>
                <li>
                  Age of Empires IV © Microsoft Corporation. 1DIFF a été créé selon les Game Content Usage Rules de Microsoft.
                  Il n&apos;est ni approuvé ni affilié à Microsoft.
                </li>
                <li>
                  1DIFF n&apos;est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque
                  officiellement impliqué dans la production ou la gestion des propriétés de Riot Games. Riot Games et toutes
                  les propriétés associées sont des marques commerciales ou des marques déposées de Riot Games, Inc.
                </li>
              </ul>
            </details>
          </div>
        </footer>
        <Toaster />
      </body>
    </html>
  );
}
