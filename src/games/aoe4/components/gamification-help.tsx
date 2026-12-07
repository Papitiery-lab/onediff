import { getTranslations } from "next-intl/server";
import { MASTERY_LADDER } from "@/games/aoe4/gamification/mastery";
import { MasteryBadge } from "./mastery-badge";

/** "How it works" for masteries and style badges, folded by default. */
export async function GamificationHelp() {
  const t = await getTranslations("Aoe4Gamification");
  return (
    <details className="rounded-xl border bg-card p-4 text-sm">
      <summary className="cursor-pointer font-medium">Comment ça marche</summary>
      <div className="mt-3 space-y-4 text-muted-foreground">
        <div className="space-y-2">
          <p className="font-medium text-foreground">Maîtrises de civilisation</p>
          <p>
            Une maîtrise mesure ta fidélité à une civilisation : le nombre de parties que tu as jouées avec elle, tous modes et
            toutes saisons confondus, sur tous tes comptes. Elle ne dit rien de ton classement : un Diamant Byzantins a joué
            beaucoup de Byzantins, il n&apos;est pas forcément Diamant en classé. C&apos;est pour ça que la médaille a un ruban,
            et pas la forme d&apos;écusson des rangs.
          </p>
          <ul className="flex flex-wrap gap-4">
            {MASTERY_LADDER.tiers.map((t) => (
              <li key={t.key} className="flex items-center gap-2">
                <MasteryBadge tier={t.key} size={24} />
                <span>
                  {t.label.fr} : {t.min} parties
                </span>
              </li>
            ))}
          </ul>
          <p>
            Après Conquérant, un nouveau niveau arrive toutes les {MASTERY_LADDER.topStep} parties (Conquérant II, III…). Une
            maîtrise gagnée reste à toi pour toujours.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">Badges de style</p>
          <p>
            2 TC Boomer, Fast Castle Enjoyer, Rush Enjoyer, Cav Enjoyer et Cow Enjoyer ont des paliers, comme les maîtrises :
            Bronze 10 parties dans ce style, Argent 25, Or 50, Platine 100, Diamant 250, Conquérant 500, puis Conquérant II,
            III… Cav et Cow Enjoyer comptent toutes tes parties avec ces civilisations. Les ouvertures (boom, Château rapide,
            rush) se lisent dans le résumé de tes parties et s&apos;ajoutent à ta collection à chaque visite. Un palier gagné
            reste à toi ; « En ce moment » montre si c&apos;est encore ton style sur tes 20 dernières parties. One Trick, lui,
            suit ton style du moment.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">Badges de rythme</p>
          <p>
            Ils regardent quand et combien tu joues : No Life (50 parties en 7 jours), Casual (1 à 10 parties en 14 jours),
            Daddy Player (surtout en soirée ou tôt le week-end), Couche-tard (après minuit) et Weekend Warrior. Les heures sont
            celles de Paris.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">Badges de la semaine</p>
          <p>
            Progrès se gagne chaque semaine : tiens 2 de tes 3 objectifs, ou gagne des points de classement sur au moins 3
            parties. Il est remis en jeu chaque lundi. Pilier récompense la régularité : la même ligue 3 saisons de suite, avec
            au moins 10 parties classées par saison.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">Ligues</p>
          <p>
            Chaque nouvelle ligue atteinte en classé solo ou en équipe, et chaque nouvelle division, te rapporte des 1Coins une
            seule fois. Si tu redescends, tu ne perds rien, et remonter ne repaie pas ce qui l&apos;a déjà été.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">Habitudes de jeu</p>
          <p>
            Production sans trous, villageois à l&apos;heure à 10:00, villageois protégés, pression sur l&apos;adversaire et départ
            rapide se lisent dans le résumé de tes 10 dernières parties analysées. Chaque habitude a ses paliers, de Bronze à
            Conquérant, et une courbe pour voir si tu progresses. Un palier atteint reste à toi.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{t("helpMetaTitle")}</p>
          <p>{t("helpMeta")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">Et par rapport aux autres joueurs ?</p>
          <p>
            Bientôt, chaque maîtrise dira aussi où tu te situes, par exemple « dans les 5 % de joueurs qui ont le plus joué
            Byzantins ». Les paliers, eux, ne bougeront pas : ils dépendent seulement de tes parties.
          </p>
        </div>
      </div>
    </details>
  );
}
