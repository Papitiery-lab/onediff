import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Replay Lab", template: "%s · Replay Lab" },
  description: "Profils, analyse de parties, patch notes, tier lists et e-sport. Sans pub.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={cn("dark h-full antialiased", GeistSans.variable)}>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <header className="sticky top-0 z-10 border-b border-border/60 bg-background/70 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
            <Link href="/" className="font-semibold tracking-tight">
              Replay<span className="text-amber-400">Lab</span>
            </Link>
            <Link href="/aoe4" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Age of Empires IV
            </Link>
            <Link href="/compte" className="ml-auto text-sm text-muted-foreground transition-colors hover:text-foreground">
              Mon compte
            </Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">{children}</main>
        <footer className="border-t border-border/60 px-4 py-6 text-center text-xs text-muted-foreground">
          <p>
            Parties, classements et données de jeu :{" "}
            <a className="underline underline-offset-2" href="https://aoe4world.com">
              aoe4world
            </a>
            . Build orders :{" "}
            <a className="underline underline-offset-2" href="https://aoe4guides.com">
              aoe4guides.com
            </a>
            . Site non commercial et open source.
          </p>
          <p className="mt-1">
            Age of Empires IV © Microsoft Corporation. Replay Lab a été créé selon les Game Content Usage Rules de
            Microsoft. Il n&apos;est ni approuvé ni affilié à Microsoft.
          </p>
        </footer>
      </body>
    </html>
  );
}
