import Link from "next/link";
import { ArrowRight, Crosshair, ScrollText, Swords, Trophy } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Reveal } from "@/components/motion/reveal";
import { SearchForm } from "./search-form";

const PILLARS = [
  { icon: Crosshair, title: "Analyse de partie", text: "Ce qui a bien ou mal marché, chiffré, partie par partie.", ready: true },
  { icon: ScrollText, title: "Patch notes lisibles", text: "Chaque patch résumé en français, civilisation par civilisation.", ready: false },
  { icon: Swords, title: "Tier list", text: "Les civilisations qui gagnent à ton niveau, mises à jour à chaque patch.", ready: false },
  { icon: Trophy, title: "E-sport", text: "Calendrier, résultats et où regarder les tournois.", ready: false },
];

export default function Home() {
  return (
    <Reveal className="space-y-12">
      <section className="space-y-5 pt-6" data-reveal>
        <p className="text-sm font-medium text-amber-400">Age of Empires IV</p>
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Comprends tes parties, pas seulement ton Elo.
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Cherche un joueur pour voir son profil, ses dernières parties et, pour chacune, ce qui a bien ou mal marché.
        </p>
        <div className="max-w-xl">
          <SearchForm />
        </div>
        <Link
          href="/aoe4/joueurs/8916202"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-amber-400"
        >
          Voir un exemple : le profil de Papitiery <ArrowRight className="size-3.5" />
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {PILLARS.map(({ icon: Icon, title, text, ready }) => (
          <Card key={title} data-reveal className={ready ? "" : "opacity-70"}>
            <CardHeader>
              <Icon className="mb-2 size-5 text-amber-400" />
              <CardTitle>
                {title}
                {!ready && <span className="ml-2 text-xs font-normal text-muted-foreground">bientôt</span>}
              </CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </Reveal>
  );
}
