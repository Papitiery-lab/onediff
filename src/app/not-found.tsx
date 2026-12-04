import Link from "next/link";

export const metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <section className="max-w-xl space-y-4 py-10">
      <p className="font-pixel text-5xl text-brand-text">404</p>
      <h1 className="text-3xl font-bold tracking-tight">Cette page n&apos;existe pas.</h1>
      <p className="text-muted-foreground">Le lien est peut-être ancien, ou l&apos;adresse a été mal tapée.</p>
      <Link href="/" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
        Retour à l&apos;accueil
      </Link>
    </section>
  );
}
