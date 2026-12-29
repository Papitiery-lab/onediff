# Nettoyage des builds Dofus, lots 029 à 036 (2026-12-29)

Entrées kind=build uniquement (91). Aucune entrée supprimée, aucune autre entrée modifiée. Détail par entrée : `knowledge/builds-pros/nettoyage-c.json`.

## Comptes
| Action | Nombre |
|---|---|
| DofusDB remplacé par dofusdude, après contrôle | 1 |
| Mis « à vérifier » sans correction | 1 |
| Objets ou effets corrigés | 8 |
| Version ajoutée au contexte | 1 |
| Tag avant-3.8 | 53 |
| Tag depuis-3.8 | 38 |
| Doublons marqués (doublon_de) | 20 |
| Vagues marquées (vague: true) | 11 |
| Notes ajoutées en tête des rapports de lot | 8 |

## DofusDB
- [RoAOue5uQ7Q] Zobal air, Reliques d’Elil : seul build qui citait DofusDB. Objets, bonus de panoplie et montures retrouvés sur dofusdude.
- Il reste des mentions de DofusDB dans des entrées hors build : lot-032 (1), lot-034 (5), lot-035 (2). Non touchées, hors du périmètre.

## Objets corrigés
- [trtHvmsLJ9A] Almanax devient Dolmanax ; Écumouth ajouté (nom déduit).
- [g69cWgQzPkc] Faux Chaotique version Katcheur : effet réel du Dofus Ébène (2 % par attaque, 10 % au plus) ; les 8 % sont attribués à Ptitpois.
- [_YXtVLQnCU8] Bouclier de Gargandyas devient Bélier de Gargandyas.
- [A7HY76e8PW0] Contre un Ouginak, et contre un Pandawa ou un Zobal (2 entrées) : Soif du Moskito est l’effet d’une croquette. Le soin à travers les boucliers, dit par le joueur, est marqué « à vérifier ».
- [A7HY76e8PW0] Contre un Osamodas : Sangle Oriole devient Sangle Ouare. Lecture déduite des sous-titres (« sangloire », ligne de chance).
- [23BErLOuhUw] Rauleur : Carapace du Scarafeuille est l’effet d’une croquette. Les 350 de bouclier viennent de la Carapace (150 au niveau 200) et du Dofus du Cauchemar (200, une fois par tour), pas de chaque tentative.
- [IiJr0jHCBcU] Bouclier en Mousse : niveau 25, pas 20.

L’audit disait que dofusdude n’affiche pas l’effet des croquettes du Moskito et du Scarafeuille : la fiche complète de l’objet le donne.

## À vérifier
- [xir6yL5bCIs] Huppermage, mode pas cher : nombre de pièces d’Atcham non dit dans les passages contrôlés, alors que le Remueur demande moins de 2 bonus de panoplie. Étapes laissées telles quelles.

## Version
- Seul [Uu4U0-Qj2kA] n’avait pas de version dans son contexte. Les tags suivent la date de la vidéo (3.8 sortie le 2026-12-08, ce jour compris).
- Les 10 entrées de RSQC6Pai_vs et OpuKqMW8zms (3 et 5 décembre) gardent leur tag « 3.8 » et reçoivent aussi avant-3.8 : ce sont des essais faits avant la sortie.

## Doublons
- Format : `fichier ou lot:vidéo:titre`. Le titre peut contenir « : », ne couper que sur les deux premiers.
- Quand l’audit renvoyait vers une entrée elle-même doublon, le champ pointe directement vers la fiche finale (forgelance-infi-1, sacrieur-infi-1, sacrieur-spitfire-1).
- La fiche forgelance-infi-1 (i-1.json) cite la Prycipithon Iridescente, à corriger en Mate selon l’audit. Non modifiée ici.

## Limites
- Contrôle refait ici pour les objets cités dans l’audit et le build qui citait DofusDB. Les autres builds ont été comparés à dofusdude pendant l’audit (audit-builds-c.md).
- dofusdude ne donne pas les sorts de classe : ils ne sont pas contrôlés.
