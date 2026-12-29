# Audit des builds Dofus, lots 029 à 036

91 builds contrôlés : 54 sans problème, 37 avec au moins un problème (41 signalements, une entrée peut en avoir plusieurs). Aucun lot n’a été modifié. Détail et corrections proposées : `knowledge/builds-pros/audit-c.json`.

## Comptes par type
| Type | Signalements |
|---|---|
| version | 1 |
| objet | 9 |
| doublon | 20 |
| vague | 11 |

## Par lot
| Lot | Builds | Avec problème | OK |
|---|---|---|---|
| lot-029 | 16 | 8 | 8 |
| lot-030 | 4 | 2 | 2 |
| lot-031 | 22 | 6 | 16 |
| lot-032 | 17 | 8 | 9 |
| lot-033 | 16 | 4 | 12 |
| lot-034 | 4 | 4 | 0 |
| lot-035 | 6 | 2 | 4 |
| lot-036 | 6 | 3 | 3 |

## Par classe
| Classe | Builds | Avec problème |
|---|---|---|
| Zobal | 17 | 9 |
| Sacrieur | 18 | 8 |
| Forgelance | 23 | 6 |
| Huppermage | 5 | 3 |
| Osamodas | 3 | 2 |
| Féca | 5 | 2 |
| Roublard | 2 | 2 |
| Bellaphone | 7 | 2 |
| Crâ / Zobal | 1 | 1 |
| Sram / Xélor | 1 | 1 |
| Xélor | 1 | 1 |
| Iop | 1 | 0 |
| Toutes classes | 6 | 0 |
| Crâ | 1 | 0 |

## À corriger en premier
- [trtHvmsLJ9A] Zobal niveau 113 (1v1) : l’équipement eau do pou (lot-029) : Remplacer « Almanax » par « Dolmanax ». La pièce « écu » non reconnue est lue « Écumouth » dans i-1.json (familier : 120 chance, 80 dommages de poussée) : à ajouter en signalant que le nom est déduit.
- [g69cWgQzPkc] Zobal (PvM) : la Faux Chaotique version Katcheur (lot-029) : Écrire : « Mettre l’Ébène : chaque attaque à distance ajoute 2 % de dommages en mêlée, jusqu’à 10 % ; Ptitpois annonce 8 % après un Appui ».
- [_YXtVLQnCU8] Forgelance dommages de poussée (1v1) : 580, et jusqu’à 700 en combat (lot-031) : Remplacer « le bouclier de Gargandyas » par « le Bélier de Gargandyas ».
- [A7HY76e8PW0] Sacrieur terre (1v1) : le mode esquive PM contre un Ouginak (lot-032) : Écrire : « Miniminotot nourri avec une Croquette infusée du Moskito (effet que Spitfire appelle Soif du Moskito) ». Garder le soin comme dit par le joueur.
- [A7HY76e8PW0] Sacrieur feu (1v1) : le mode de zone contre un Osamodas (lot-032) : Remplacer « Sangle Oriole » par « Sangle Ouare » dans les étapes et dans le contexte (lecture déjà retenue dans i-1.json, sacrieur-spitfire-1).
- [A7HY76e8PW0] Sacrieur terre (1v1) : contre un Pandawa ou un Zobal (lot-032) : Même formulation que pour le mode contre un Ouginak : familier Miniminotot avec une Croquette infusée du Moskito.
- [23BErLOuhUw] Sacrieur terre : le Rauleur contre le retrait PA (lot-032) : Écrire : « Rauleur nourri avec une Croquette infusée du Scarafeuille (effet dit Carapace du Scarafeuille) ».
- [IiJr0jHCBcU] Bellaphone air niveau 20 (Kolizéum) (lot-034) : Préciser : « le Bouclier en Mousse se porte à partir du niveau 25 », et ne garder au niveau 20 que l’exo PA de l’anneau.
- [Uu4U0-Qj2kA] Zobal (PvM) : le mode polyvalent Culbutœuf et Sylvestre (lot-036) : Compléter le contexte : « vidéo du 2026-12-11, après la sortie de 3.8 (version non dite) ».
- [xir6yL5bCIs] Huppermage multi do crit : le mode pas cher (lot-036) : Écrire « deux pièces d’Atcham, dont les Sabres » si le Remueur est gardé, ou remplacer le Remueur pour porter les trois pièces. Nombre de pièces à confirmer dans la vidéo.

## Méthode et limites
- Version : les 91 dates sont identiques à celles de dofus-dates-all.txt. La mention avant ou après 3.8 est comparée au 2026-12-08.
- Les dix entrées de RSQC6Pai_vs et OpuKqMW8zms (lot-033) portent « 3.8 » dans le titre et les tags, mais datent des 3 et 5 décembre. Leur contexte dit bien « avant 3.8 : prévisions / essais faits avant la sortie » : comptées justes, à revérifier en jeu avant de les présenter comme des builds 3.8.
- Objets : noms, panoplies, conditions et effets comparés à dofusdude (version 3.8.4.9). DofusDB n’a pas été consulté.
- dofusdude ne donne pas les sorts : leurs noms et effets ne sont pas contrôlés. Les totaux annoncés (résistances, critique, points de vie) ne sont pas recalculés.
- Sous-titres relus seulement pour les points douteux, pas pour les 91 entrées.
- Doublons : comparaison avec les 41 lots Dofus et les fiches h-, i- et top1- de builds-pros. Les variantes d’une même vidéo sont comptées quand elles ne changent qu’une à trois pièces.
- « Vague » : aucune pièce nommée, ou une seule. Les autres entrées partielles nomment assez de pièces pour servir.
- Builds proches mais de créateurs différents, non comptés comme doublons : Forgelance Strigide, Culbutœuf et Ogivol (CritZ, Tenmalexis, Aky) ; Forgelance Padgref, Atcham, Crocuzko et Strigide (Tenmalexis, Aky).

## Point de licence
Les fiches de vérification des huit lots (029 à 036) indiquent DofusDB comme source des noms et effets, et le contexte de l’entrée [RoAOue5uQ7Q] « Zobal air (1v1) : les Reliques d’Elil » cite DofusDB. D’autres entrées de ces lots, hors builds, le citent aussi (lots 032, 034 et 035). À retirer si cette source est exclue.

## Entrées OK
- lot-029 [D8VyFI9Lp0M] Zobal (1v1) : double panoplie avec la Faux d’Eresh
- lot-029 [7qcBiFNgkiI] Zobal (1v1) : les nouveaux chakrams neutres de la 3.8
- lot-029 [g69cWgQzPkc] Zobal (Songes) : mode Baguette Range en multi-élément
- lot-029 [g69cWgQzPkc] Zobal (PvM) : améliorer l’équipement full air
- lot-029 [g69cWgQzPkc] Zobal (Songes) : la Faux Chaotique version dégâts
- lot-029 [g69cWgQzPkc] Zobal (PvM) : le mono-feu et ses trois armes
- lot-029 [g69cWgQzPkc] Zobal (PvM) : le terre-feu et ses armes
- lot-029 [g69cWgQzPkc] Zobal (PvM) : le air-eau et ses armes
- lot-030 [tpyjfadBLac] Osamodas air : le mode très résistant avec trois objets Submergée
- lot-030 [ckvbWocFgqc] Iop terre 3.8 : environ 1 600 de statistiques avec les Souvenirs de Ninma
- lot-031 [nhTpGmP-UhE] Forgelance feu niveau 160 : trois panoplies de trois pièces
- lot-031 [nk4J_gvbYhA] Forgelance terre/eau/air : le multi polyvalent préféré de CritZ
- lot-031 [nk4J_gvbYhA] Forgelance quatre éléments : le multi critique avec Muspel
- lot-031 [gpjhQBtYkxw] Forgelance feu/eau/air do crit : le mode de farm à tout faire
- lot-031 [gpjhQBtYkxw] Forgelance terre/eau/air do crit : sans le feu
- lot-031 [gpjhQBtYkxw] Forgelance feu do crit : un PM de plus à chaque kill
- lot-031 [RMj3rytQqhI] Forgelance terre, du niveau 20 au niveau 83
- lot-031 [RMj3rytQqhI] Forgelance terre, du niveau 110 au niveau 187
- lot-031 [RMj3rytQqhI] Forgelance feu, du niveau 20 au niveau 86
- lot-031 [RMj3rytQqhI] Forgelance feu, du niveau 110 au niveau 160
- lot-031 [RMj3rytQqhI] Forgelance eau, du niveau 21 au niveau 83
- lot-031 [RMj3rytQqhI] Forgelance eau, du niveau 110 au niveau 198
- lot-031 [RMj3rytQqhI] Forgelance multi niveau 198 : le premier stuff do crit
- lot-031 [RMj3rytQqhI] Forgelance multi niveau 200 : les quatre éléments sans légendaire
- lot-031 [RMj3rytQqhI] Forgelance feu/eau/air niveau 200 : si tu n’aimes pas la terre
- lot-031 [RMj3rytQqhI] Forgelance terre/eau/air niveau 200 : la portée sans exo
- lot-032 [wENrg2moThw] Sacrieur terre (1v1) : ajuster son équipement contre un Ouginak
- lot-032 [A7HY76e8PW0] Sacrieur terre (1v1) : le stuff passe-partout de Spitfire
- lot-032 [A7HY76e8PW0] Sacrieur feu (1v1) : dommages de poussée contre un autre Sacrieur
- lot-032 [A7HY76e8PW0] Sacrieur feu (1v1) : trois changements contre un Sram
- lot-032 [A7HY76e8PW0] Sacrieur terre (1v1) : le mode résistance contre un Iop
- lot-032 [A7HY76e8PW0] Sacrieur feu (1v1) : le mode esquive PA contre un Xélor
- lot-032 [A7HY76e8PW0] Sacrieur terre : le mode esquive PA
- lot-032 [A7HY76e8PW0] Sacrieur air (1v1) : le mode peu joué de Spitfire
- lot-032 [23BErLOuhUw] Sacrieur terre : tout pour le coup de Marteau R’ture
- lot-033 [uWvmNvPltp4] Féca (3v3) : le mode Mekamouth terre, feu et eau
- lot-033 [DBHe58iuF1k] Duo Féca/Forgelance (2v2) : Mekamouth et Forgelance terre
- lot-033 [Z92kVtQC0Xw] Féca (PvM) : le mode eau et air critique
- lot-033 [RSQC6Pai_vs] Mode feu (3.8) : deux dracorunes sur le Bonimenteur
- lot-033 [RSQC6Pai_vs] Mode eau mêlée (3.8) : trois objets de Guerre draconisés
- lot-033 [RSQC6Pai_vs] Mode terre mêlée (3.8) : trois objets de Guerre et l’Ocre
- lot-033 [RSQC6Pai_vs] Forgelance (Songes, 3.8) : Cape Ovri en feu, Sangle Ouare en terre
- lot-033 [RSQC6Pai_vs] Crâ multi-éléments (3.8) : dracorunes de puissance
- lot-033 [OpuKqMW8zms] Mode terre (3.8) : Kimbo, Vénérable Endormi et Brouce à 1 800 de force
- lot-033 [OpuKqMW8zms] Mode feu (3.8) : Vénérable Endormi, Bonimenteur et Guerre
- lot-033 [OpuKqMW8zms] Mode eau (3.8) : Superstitieuse, Maudits et double Kimbo
- lot-033 [OpuKqMW8zms] Mode air (3.8) : Armutins, Baleine, Misère et Valet Veinard
- lot-035 [GwSukuEOPDY] Bellaphone do pou (1v1) : beaucoup de vie et 526 de poussée
- lot-035 [nASJ3jvmb2E] Bellaphone terre/eau critique : la Bêche de Corruption
- lot-035 [Qv25mY2Emrw] Bellaphone eau critique : 218 dommages critiques en Bellaura Turquoise
- lot-035 [bvH5Agk7WGA] Bellaphone air (1v1) : boucliers et 40 % de résistance
- lot-036 [wUhlHFoGrcE] Bellaphone air (1v1) : le mode poison et renvoi
- lot-036 [xir6yL5bCIs] Huppermage multi do crit : le mode Bonimenteur pour les Songes
- lot-036 [xir6yL5bCIs] Huppermage terre et air : le mode Torkélonia à longue portée
