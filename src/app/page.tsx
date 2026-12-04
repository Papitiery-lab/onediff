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

/** Example profiles shown on the home page: Martin and his usual teammates. */
const EXAMPLES = [
  { id: 8916202, name: "Papitiery" },
  { id: 8708795, name: "Algea" },
  { id: 8708332, name: "Drumz" },
];

export default function Home() {
  return (
    <Reveal className="space-y-12">
      <section className="relative space-y-5 pt-6" data-reveal>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/1diff-autocollant.svg"
          alt=""
          width={269}
          height={157}
          className="pointer-events-none absolute top-4 right-0 hidden w-56 rotate-6 lg:block"
        />
        <p className="text-sm font-medium text-brand-text">Age of Empires IV</p>
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Comprends tes parties, pas seulement ton Elo.
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Cherche un joueur pour voir son profil, ses dernières parties et, pour chacune, ce qui a bien ou mal marché.
        </p>
        <div className="max-w-xl">
          <SearchForm />
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span>Exemples :</span>
          {EXAMPLES.map((e) => (
            <Link
              key={e.id}
              href={`/aoe4/joueurs/${e.id}`}
              className="inline-flex items-center gap-1 transition-colors hover:text-brand-text"
            >
              {e.name} <ArrowRight className="size-3.5" />
            </Link>
          ))}
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {PILLARS.map(({ icon: Icon, title, text, ready }) => (
          <Card key={title} data-reveal className={ready ? "" : "opacity-70"}>
            <CardHeader>
              <Icon className="mb-2 size-5 text-brand-text" />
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
