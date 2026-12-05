import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import { Silkscreen } from "next/font/google";
import { cn } from "@/lib/utils";
import { themeScript } from "@/components/common/theme-toggle";
import "./globals.css";

/**
 * 404 for addresses that match no page at all. It renders outside the [locale] layout,
 * so it can't know the visitor's language: it speaks both.
 */
const silkscreen = Silkscreen({ subsets: ["latin"], weight: ["700"], variable: "--font-silkscreen" });

export const metadata: Metadata = { title: "404 · 1DIFF" };

export default function GlobalNotFound() {
  return (
    <html lang="fr" suppressHydrationWarning className={cn("h-full antialiased", GeistSans.variable, silkscreen.variable)}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <main className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/1diff-logo-jour.svg" alt="1DIFF" width={96} height={54} className="h-auto w-24 dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width={96} height={54} className="hidden h-auto w-24 dark:block" />
          <p className="font-pixel text-5xl text-brand-text">404</p>
          <section className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight">Cette page n&apos;existe pas.</h1>
            <p className="text-muted-foreground">Le lien est peut-être ancien, ou l&apos;adresse a été mal tapée.</p>
            <Link href="/" className="inline-flex h-10 items-center bg-brand px-4 text-sm font-medium text-on-brand btn-press">
              Retour à l&apos;accueil
            </Link>
          </section>
          <section lang="en" className="space-y-3 border-t border-border pt-6">
            <h2 className="text-xl font-bold tracking-tight">This page doesn&apos;t exist.</h2>
            <p className="text-muted-foreground">The link may be old, or the address may have a typo.</p>
            <Link href="/en" className="inline-flex h-10 items-center border border-foreground px-4 text-sm font-medium hover:bg-muted">
              Back to home
            </Link>
          </section>
        </main>
      </body>
    </html>
  );
}
