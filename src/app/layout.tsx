import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Replay Lab", template: "%s · Replay Lab" },
  description: "Profils, analyse de parties, patch notes, tier lists et e-sport. Sans pub.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <header className="border-b border-zinc-800">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
            <Link href="/" className="font-semibold tracking-tight">
              Replay Lab
            </Link>
            <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-100">
              Age of Empires IV
            </Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-zinc-800 px-4 py-6 text-center text-xs text-zinc-500">
          <p>
            Données de parties :{" "}
            <a className="underline" href="https://aoe4world.com">
              aoe4world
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
