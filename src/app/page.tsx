import Link from "next/link";
import { SearchForm } from "./search-form";

export default function Home() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold">Analyse tes parties d&apos;Age of Empires IV</h1>
      <p className="text-zinc-400">
        Cherche un joueur pour voir son profil, ses dernières parties et, pour chacune, ce qui a bien ou mal marché.
      </p>
      <SearchForm />
      <p className="text-sm text-zinc-400">
        Exemple :{" "}
        <Link href="/aoe4/joueurs/8916202" className="text-amber-400 hover:underline">
          profil de Papitiery
        </Link>
      </p>
    </section>
  );
}
