import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getChampion, ROLES, type Spell } from "@/games/lol/data/ddragon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const num = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 3 });

const RESOURCE: Record<string, string> = {
  Mana: "mana",
  Energy: "énergie",
  Fury: "fureur",
  Rage: "rage",
  Heat: "chaleur",
  Ferocity: "férocité",
  "Blood Well": "puits de sang",
  Shield: "bouclier",
  Courage: "courage",
  Flow: "flux",
  None: "aucune",
};

/** [label, stat at level 1, gain per level]. */
const STATS: [string, string, string?][] = [
  ["Points de vie", "hp", "hpperlevel"],
  ["Régénération des PV (5 s)", "hpregen", "hpregenperlevel"],
  ["Ressource", "mp", "mpperlevel"],
  ["Dégâts d'attaque", "attackdamage", "attackdamageperlevel"],
  ["Vitesse d'attaque", "attackspeed", "attackspeedperlevel"],
  ["Armure", "armor", "armorperlevel"],
  ["Résistance magique", "spellblock", "spellblockperlevel"],
  ["Portée d'attaque", "attackrange"],
  ["Vitesse de déplacement", "movespeed"],
];

function SpellBlock({ s }: { s: Spell }) {
  const meta = [s.cooldown && `Délai : ${s.cooldown} s`, s.cost && `Coût : ${s.cost}`, s.range && `Portée : ${s.range}`].filter(Boolean);
  return (
    <li className="flex gap-3 border-t border-border py-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={s.icon} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">
          <span className="font-pixel mr-2 text-xs text-muted-foreground">{s.key}</span>
          {s.name}
        </p>
        {s.text.map((l, i) => (
          <p key={i} className="text-sm leading-relaxed">
            {l}
          </p>
        ))}
        {meta.length > 0 && <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p>}
      </div>
    </li>
  );
}

async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getChampion(id);
  if (!c) notFound();
  const resource = RESOURCE[c.resource] ?? c.resource.toLowerCase();

  return (
    <article className="space-y-8">
      <header className="relative -mx-4 overflow-hidden sm:mx-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.splash} alt="" width={1215} height={717} className="h-56 w-full object-cover object-top sm:h-72" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute right-4 bottom-4 left-4 space-y-1">
          <Link href="/lol/champions" className="text-sm text-muted-foreground hover:text-foreground">
            ← Champions
          </Link>
          <h1 className="text-4xl font-semibold tracking-tight">{c.name}</h1>
          <p className="text-muted-foreground first-letter:uppercase">{c.title}</p>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Rôles</p>
          <p className="font-medium">{c.roles.map((r) => ROLES[r]).join(", ") || "—"}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Ressource</p>
          <p className="font-medium first-letter:uppercase">{resource}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Difficulté (Riot)</p>
          <p className="score">{c.info.difficulty}/10</p>
        </div>
      </section>

      <section className="space-y-2">
        <h2>Compétences</h2>
        <ul>
          <SpellBlock s={c.passive} />
          {c.spells.map((s) => (
            <SpellBlock key={s.key} s={s} />
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2>Statistiques</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Statistique</TableHead>
              <TableHead className="text-right">Niveau 1</TableHead>
              <TableHead className="text-right">Par niveau</TableHead>
              <TableHead className="text-right">Niveau 18</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {STATS.filter(([, k]) => c.stats[k] !== undefined && !(k === "mp" && !c.stats.mp)).map(([label, k, per]) => {
              const base = c.stats[k];
              const gain = per ? c.stats[per] ?? 0 : 0;
              // Attack speed grows by a percentage of the base value.
              const at18 = k === "attackspeed" ? base * (1 + (gain * 17) / 100) : base + gain * 17;
              return (
                <TableRow key={k}>
                  <TableCell>{k === "mp" ? `${resource.charAt(0).toUpperCase()}${resource.slice(1)}` : label}</TableCell>
                  <TableCell className="text-right tabular-nums">{num(base)}</TableCell>
                  <TableCell className="text-right tabular-nums">{gain ? `+${num(gain)}${k === "attackspeed" ? " %" : ""}` : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{gain ? num(at18) : num(base)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>

      {(c.allyTips.length > 0 || c.enemyTips.length > 0) && (
        <section className="grid gap-6 sm:grid-cols-2">
          {c.allyTips.length > 0 && (
            <div className="space-y-2">
              <h2>Pour le jouer</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {c.allyTips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          {c.enemyTips.length > 0 && (
            <div className="space-y-2">
              <h2>Pour le contrer</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {c.enemyTips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="max-w-3xl space-y-2">
        <h2>Histoire</h2>
        <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{c.lore}</p>
      </section>
    </article>
  );
}

export default function ChampionPage({ params }: PageProps<"/[locale]/lol/champions/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
      <Fiche params={params} />
    </Suspense>
  );
}
