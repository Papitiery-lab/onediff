import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountIndicator, SignInLink } from "@/components/common/account-indicator";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Silkscreen } from "next/font/google";
import { cn } from "@/lib/utils";
import { ThemeToggle, themeScript } from "@/components/common/theme-toggle";
import "./globals.css";

const silkscreen = Silkscreen({ subsets: ["latin"], weight: ["700"], variable: "--font-silkscreen" });

export const metadata: Metadata = {
  title: { default: "1DIFF", template: "%s · 1DIFF" },
  description: "Profils, analyse de parties, patch notes, tier lists et e-sport. Sans pub.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={cn("h-full antialiased", GeistSans.variable, GeistMono.variable, silkscreen.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <header className="stripes-below sticky top-0 z-30 mb-3 bg-background/90 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2 sm:gap-6">
            <Link href="/" aria-label="1DIFF, accueil" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/1diff-logo-jour.svg" alt="1DIFF" width={96} height={54} className="h-auto w-16 sm:w-24 dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width={96} height={54} className="hidden h-auto w-16 sm:w-24 dark:block" />
            </Link>
            <Link href="/aoe4" className="text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground">
              <span className="sm:hidden">AoE IV</span>
              <span className="hidden sm:inline">Age of Empires IV</span>
            </Link>
            <Link href="/lol" className="text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground">
              <span className="sm:hidden">LoL</span>
              <span className="hidden sm:inline">League of Legends</span>
            </Link>
            <Link href="/esport" className="text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground">
              E-sport
            </Link>
            <Suspense fallback={<SignInLink />}>
              <AccountIndicator />
            </Suspense>
            <ThemeToggle />
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">{children}</main>
        <footer className="stripes-above mt-3 px-4 py-6 text-center text-xs text-muted-foreground">
          <p>
            Parties, classements et données de jeu :{" "}
            <a className="underline underline-offset-2" href="https://aoe4world.com">
              aoe4world
            </a>
            . Build orders :{" "}
            <a className="underline underline-offset-2" href="https://aoe4guides.com">
              aoe4guides.com
            </a>
            . Champions, objets et runes de LoL :{" "}
            <a className="underline underline-offset-2" href="https://developer.riotgames.com/docs/lol#data-dragon">
              Data Dragon
            </a>
            . Site non commercial et open source.
          </p>
          <p className="mt-1">
            Age of Empires IV © Microsoft Corporation. 1DIFF a été créé selon les Game Content Usage Rules de
            Microsoft. Il n&apos;est ni approuvé ni affilié à Microsoft.
          </p>
          <p className="mt-1">
            1DIFF n&apos;est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque
            officiellement impliqué dans la production ou la gestion des propriétés de Riot Games. Riot Games et toutes les
            propriétés associées sont des marques commerciales ou des marques déposées de Riot Games, Inc.
          </p>
        </footer>
      </body>
    </html>
  );
}
