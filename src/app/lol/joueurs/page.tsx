export const metadata = { title: "Joueurs League of Legends" };

export default function LolPlayers() {
  return (
    <section className="max-w-2xl space-y-4">
      <h1 className="text-4xl font-semibold tracking-tight">Joueurs</h1>
      <p className="text-muted-foreground">
        Ici, tu pourras chercher un joueur par son Riot ID (par exemple Pseudo#EUW) et voir ses dernières parties : champion,
        rôle, score, objets, runes, et son rang en solo et en flex.
      </p>
      <p className="text-muted-foreground">
        Ces données viennent de l&apos;API officielle de Riot Games. Elle demande une clé de production, que Riot accorde
        sur dossier à un site déjà en ligne. Cette page l&apos;attend. En attendant, l&apos;encyclopédie est disponible.
      </p>
      <p className="text-sm text-muted-foreground">
        1DIFF ne calcule pas de MMR caché : Riot l&apos;interdit. On montre le rang officiel et les statistiques des parties.
      </p>
    </section>
  );
}
