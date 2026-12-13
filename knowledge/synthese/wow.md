# World of Warcraft : synthèse des conseils vidéo

Source : 706 entrées (13 fichiers `knowledge/raw/wow/lot-*.json`, lots 001 à 013, 169 vidéos). Rien n'est ajouté en dehors de ces entrées.

**Vérification** : chaque conseil a été vérifié contre les sous-titres des vidéos (pas contre l'image des vidéos). Bilan des 13 lots : 586 entrées justes, 120 corrigées, 0 douteuse, 0 supprimée (détail dans `knowledge/verif/wow-lot-*.md`). Les corrections sont reportées ci-dessous. Le marqueur **(?)** signale un conseil marqué douteux : aucun à ce jour.

Conventions :
- `[id]` = identifiant de la vidéo YouTube source. Plusieurs ids = point confirmé par plusieurs vidéos.
- **Patch / saison** : indiqué seulement quand l'entrée le donne.
- **(nom incertain)** : nom repris des sous-titres, orthographe ou identité pas sûre. Les noms anglais des sorts sont gardés quand l'entrée les donne en anglais.
- **⚠ Contradiction** : deux sources ne disent pas la même chose. Les deux versions sont données.
- **(version non écrite)** : le champ context ne nomme ni Retail ni Midnight ; l'entrée est rangée en Retail parce qu'elle parle de Mythique+, de saison 2, de Solo Shuffle ou d'arbres héroïques, comme les autres entrées Retail.
- **JcJ** = PvP (joueur contre joueur). **JcE** = PvE. **M+** = donjons Mythique+. **Gouffres** = delves. **Chambre-forte** = Grand coffre (Great Vault).
- Retail, PTR, WoW Forever et version incertaine sont dans des parties séparées : aucune liste ne mélange deux versions.

## Builds par spécialisation, WoW Retail (40 spécialisations)

Uniquement d'après les lots, hors PTR. Critère : **Complet** = choix de talents, priorité de statistiques et rotation (ou plan de jeu) sont tous donnés, même si la vidéo renvoie à un code pour l'arbre entier ; **Partiel** = un ou deux de ces trois éléments seulement ; **Aucun** = ni talents, ni statistiques, ni rotation (au mieux un avis de méta ou une note PTR).

| Classe | Spécialisation | Build | Talents | Stats | Rotation / plan | Contenu | Vidéos |
|---|---|---|---|---|---|---|---|
| Guerrier | Armes | **Complet** | oui | oui | oui | JcE | [L2GzlwM-cSE] |
| Guerrier | Fureur | **Aucun** | non | non | non | notes PTR seulement (partie B) | — |
| Guerrier | Protection | **Aucun** | non | non | non | avis de méta seulement | [w1T3QBKrX48] |
| Paladin | Sacré | **Complet** | oui | oui | oui | JcE (M+, raid) | [iiCioytcDpk] [z_K76xUjoxI] [w4MTlSOTaLM] [XP23aObR4fo] |
| Paladin | Protection | **Partiel** | non (héros seulement) | oui | oui | JcE (M+) | [R0bnOuO9eLA] [rN7aNV5-MNM] |
| Paladin | Vindicte | **Complet** | oui | oui | oui | JcE et JcJ | [ibqrxJdyUNs] [Jpkqk31FKPY] [2ybPVhf7_zo] [f_0e5d6tRx0] [ECM-1WAXQhg] |
| Chasseur | Maîtrise des bêtes | **Partiel** | non (héros seulement) | oui | oui | JcE et JcJ | [_ubi0XUWcpY] [LSKkSnwBtbs] [X9f_KDPUIT0] [J-xgx-vzxPQ] |
| Chasseur | Précision | **Complet** | oui (JcJ) | oui (JcJ) | oui | JcE et JcJ | [EX56m-2zkuI] [LSKkSnwBtbs] [H7ahslSnLr4] [YZ9LHpKH6pc] |
| Chasseur | Survie | **Partiel** | non | non | oui | JcE | [LSKkSnwBtbs] |
| Voleur | Assassinat | **Complet** | oui (JcJ) | oui | oui | JcE et JcJ | [MFFFxXpkdwM] [3McG3W26-DA] [Vl3wRNQThtQ] |
| Voleur | Hors-la-loi | **Complet** | oui | oui | oui | JcE | [rKjGaAE1k3w] [KJZWRylPkak] |
| Voleur | Finesse | **Aucun** | non | non | non | avis de méta seulement (+ PTR) | [w1T3QBKrX48] |
| Prêtre | Discipline | **Complet** | oui | oui | oui | JcE | [2_zNT-PJDX8] |
| Prêtre | Sacré | **Complet** | oui | oui | oui | JcE | [Sn_-UIyLnhY] [4ucyuWQbmOU] [__hWPrv-0_8] |
| Prêtre | Ombre | **Partiel** | héros et 1 talent JcJ | non | oui | JcJ | [kdPyQysDl1I] |
| Chevalier de la mort | Sang | **Partiel** | non (héros seulement) | oui | oui | JcE (M+) | [bVyBmGn97pE] [7j4yZN6hvJQ] |
| Chevalier de la mort | Givre | **Complet** | oui | oui | oui | JcE | [f-cPztz6gVc] [R5jz5YjVEC8] |
| Chevalier de la mort | Impie | **Partiel** | oui (branche) | non | plan court | JcE (M+) | [peDmFfrUZeg] |
| Chaman | Élémentaire | **Complet** | oui | oui | oui | JcE | [uCyFmdCIIvA] [iI2O02l_tE4] |
| Chaman | Amélioration | **Partiel** | non (héros seulement) | oui | oui | JcE et JcJ | [JtlSV0Yz40s] [qyQ4UilUC30] [qPlg8o5soFo] |
| Chaman | Restauration | **Aucun** | non | non | non | avis de méta seulement | [8oo2DV7_K5U] |
| Mage | Arcanes | **Complet** (JcJ expérimental) | oui | oui | oui | JcJ | [kQCF3tPgB-E] |
| Mage | Feu | **Complet** (JcJ expérimental) | oui | oui | oui | JcJ | [keQideUdUXE] |
| Mage | Givre | **Complet** | oui | oui (JcE) | oui | JcE et JcJ | [PwYkac7VUz0] [YMUQNvUGxB8] |
| Démoniste | Affliction | **Complet** | oui | oui | oui | JcE | [7in67yj-Lzw] |
| Démoniste | Démonologie | **Complet** | oui | oui | oui | JcE | [qwOXxz9ugd0] |
| Démoniste | Destruction | **Complet** (JcJ expérimental) | oui | oui | oui | JcJ | [8Nm3amuah0g] |
| Moine | Maître brasseur | **Partiel** | oui | non | oui | JcE (M+) | [YMgn4pcvVh8] |
| Moine | Tisse-brume | **Complet** | oui | oui | oui | JcE et JcJ | [O5vXZBm1jRA] [a0Brk7RJjAE] |
| Moine | Marche-vent | **Complet** | oui | oui | oui | JcE | [ush90X9KCpA] [x-60zEuBfTE] |
| Druide | Équilibre | **Complet** | oui | oui | oui | JcJ | [Nkcjs-wgxPc] [UsH9BKBxAEc] |
| Druide | Farouche | **Partiel** | non | non | oui | JcE | [_3uky02DL30] |
| Druide | Gardien | **Complet** | oui | oui | oui | JcE (M+, raid) | [pRk8h_HIHqk] [v6A6ntuu8t4] |
| Druide | Restauration | **Partiel** | oui | non | oui | JcE | [DRC8_KugtK4] [cOwSHCAL5o8] |
| Chasseur de démons | Dévastation | **Complet** | oui | oui | oui | JcJ | [1ZsZE5QDN9o] |
| Chasseur de démons | Vengeance | **Complet** | oui | oui | oui | JcE (M+) | [2bjBlZHWAVo] [o-HandCgH2o] |
| Chasseur de démons | Dévoreur | **Complet** | oui | oui | oui | JcE | [2kD5t9BA2Y8] [DmHR6qThF2w] |
| Évocateur | Dévastation | **Complet** | oui (JcJ) | oui (JcJ) | oui | JcE et JcJ | [hOfzWNd7IZs] [oeAnlxBcxpw] |
| Évocateur | Préservation | **Complet** | oui | oui | oui | JcE et JcJ | [j7rqV8jO1CI] [0Gsnn45r0p4] [oaFwLgIcduY] |
| Évocateur | Augmentation | **Complet** | oui | oui | oui | JcE et JcJ | [66xm6t10UAc] [5YI2V_9ktvo] [wN3LstaOuqg] |

Bilan Retail : 36 spécialisations sur 40 ont un build (26 complets, 10 partiels). Aucun build : Guerrier Fureur, Guerrier Protection, Voleur Finesse, Chaman Restauration.

## Les quatre versions du jeu

| Version | Ce que disent les entrées | Vidéos |
|---|---|---|
| **WoW Retail** (extension Midnight) | Saisons 1 et 2 de Midnight ; patchs 12.1, 12.1.5, 12.1.7 | partie A |
| **PTR** (serveur de test) | Patch 12.2 / saison 3 de Midnight. Tout peut encore changer | partie B |
| **WoW Forever** | Version de type « classique » remaniée (niveau 60, talents changés, nouvelle zone, points d'héritage). Beaucoup d'avis datent de la bêta. Pour [7ZVXIQuNOHM], la version est seulement déduite du contenu ; pour [gCUaNBFCmWs], le nom n'est pas dit dans la vidéo (reconnu aux points d'héritage et aux buffs de campement) ; pour [BSQRXoCC4No] [pEItWKQMcgw] [jtadUTfgFKM] [GeRcRnu7LzA] [NZ2YxhEi4wM], la version vient du titre de la vidéo | partie C |
| **Version incertaine** | Le sous-titre ne nomme pas la version ; probablement Forever | partie D |

### Repères de patch et de saison cités (Retail)

| Repère | Vidéos |
|---|---|
| Midnight saison 1 (raid L'ura, Marche sur Quel'Danas ; Totemic/Stormbringer ; Évocateur Préservation PvE) | [-gUc0z2-95g] [qPlg8o5soFo] [j7rqV8jO1CI] |
| Avant le patch 12.1 | [ush90X9KCpA] |
| Patch 12.1, début de saison 2 | [Ixd8HBGOSOI] [0fhrcnCfW-A] [1ZsZE5QDN9o] [kQCF3tPgB-E] [UsH9BKBxAEc] [2_zNT-PJDX8] [YZ9LHpKH6pc] [iiCioytcDpk] [_ubi0XUWcpY] [J-xgx-vzxPQ] [iI2O02l_tE4] [rKjGaAE1k3w] [Vl3wRNQThtQ] [R5jz5YjVEC8] |
| Équilibrage avant 12.1.5 | [mYt-nBOsKus] |
| Patch 12.1.5 | [NARw20LSu00] [DmHR6qThF2w] |
| Tier list du 25 septembre, avant le mi-patch | [8oo2DV7_K5U] |
| Équilibrage avant le patch d'octobre | [zCmM6P12vrQ] |
| Patch 12.1.7 | [TzSiVKp_7Vo] [DywQSccR3K8] [plwFKQ1rBWw] |
| Saison 2, « nouveau patch » sans numéro | [v6A6ntuu8t4] |
| Saison 2, guide réalisé sur le PTR mais pour le Retail | [7in67yj-Lzw] |

---

# PARTIE A : WoW RETAIL (Midnight)

Les notes du PTR (patch 12.2 / saison 3) ne sont pas ici : voir partie B.

## A1. Par classe et spécialisation

### Guerrier
**Armes (PvE, saison 2, arbre héroïque Pourfendeur / Slayer)** [L2GzlwM-cSE]
- **Build (partiel)** : jouer Pourfendeur partout (Colosse perd trop en mono-cible). Base mono-cible : Enchaînement, Frappe du colosse, Tempête de lames, Avatar, Blessure mortelle, Avantage tactique, 4 points apex. Deux cibles : Cuirassé + Élan puissant, Frappe large à la place d'Échauffement. Troisième cible de temps en temps : Ferveur du combat. Trois cibles ou plus en continu (M+) : Dégâts collatéraux à la place de Fatalité. Héroïque : Opportuniste si Cuirassé est pris, sinon Séquence féroce.
- **Arbre de classe** : garder Réflexes affûtés, Intrépide, Lancer fracassant. Sans besoin de contrôle : Jeu de jambes rapide à la place d'Onde de choc. Second souffle contre gros dégâts puis accalmie. Éviter la Lance du champion.
- **Stats** : au moins ~25 % de hâte, puis critique et maîtrise ; flacon et potions critique ; vérifier avec Raidbots.
- **Rotation mono-cible (> 35 %)** : ouvrir par Enchaînement, utiliser l'Exécution gratuite de la Frappe du colosse avant la Tempête de lames ; garder Pourfendre via Enchaînement ; Avatar, Frappe du colosse et Tempête dès que prêts ; Exécution dès 2 charges de Mort subite ; puis Frappe héroïque, Frappe mortelle, Exécution (Mort subite) ; Heurtoir en dernier.
- **Exécution (< 35 %)** : préparer 2 charges de Précision du bourreau avant une Tempête ; Exécution remplace Heurtoir ; Frappe mortelle seulement avec 2 charges ; sous 50 de rage, utiliser la technique qui rend de la rage.
- **Multicible** : 2 cibles = même rotation, Frappe circulaire active au maximum. AoE : Enchaînement monte en priorité, dépenser les procs de Frappe héroïque avec Enchaînement ; Exécution et générateur de rage avant Frappe mortelle.
- **Réflexe** : ne pas retenir la Tempête de lames pour la synchroniser (3 charges de Mort subite et Frappe du colosse à plus de 10 s : lancer la Tempête seule ; et inversement si la Tempête est à plus de 5 s).
- **Méta** : Armes fort en clés et en raid (12.1.5) [NARw20LSu00] ; cœur de la compo physique M+ [8oo2DV7_K5U].

**Fureur** : aucun conseil Retail hors PTR (voir partie B).

**Protection** : seulement conseillé en tank avec une compo à plusieurs voleurs Finesse [w1T3QBKrX48].

### Paladin
**Vindicte, PvE (saison 2)** [ibqrxJdyUNs] [Jpkqk31FKPY]
- **Build (partiel)** : Héraut du soleil (Herald of the Sun), le plus polyvalent, qui s'accorde avec le 4 pièces : Dawnlight donne un proc Divine Purpose à chaque Wake of Ashes ; recharges d'environ 1 min avec Crusade ; pas de Radiant Glory ; Jurisdiction plutôt que Sanctified Plates [ibqrxJdyUNs]. Templar pour un burst plus court et de meilleurs défensifs ; interruptions et étourdissements en M+ ; jeu simplifié : Radiant Glory à la place d'Execution Sentence (un peu moins de mono-cible) [Jpkqk31FKPY]. **⚠ Contradiction** : Bidal déconseille Radiant Glory [ibqrxJdyUNs], NinoMMO le propose comme option simple [Jpkqk31FKPY].
- **Stats** : critique et maîtrise, hâte en 3e, pas de polyvalence [ibqrxJdyUNs]. **⚠ Contradiction** : niveau d'objet et Force d'abord, puis maîtrise, hâte, critique à peu près égales, polyvalence en dernier [Jpkqk31FKPY].
- **Équipement** : 4 pièces d'abord ; fabriquer anneau et brassards, puis arme si besoin ; jets bonus sur le boss Coiled Altar (nom anglais tel qu'entendu), en héroïque, pour arme et bijou ; enchanter, sertir, potions de soins [Jpkqk31FKPY].
- **Ouverture mono-cible (Héraut)** : Judgment à distance, Blade of Justice (2 points), Wake of Ashes, Avenging Wrath, trois dépenses pour monter Crusade, puis Execution Sentence et Divine Toll ; Divine Storm pour consommer Divine Arbiter [ibqrxJdyUNs] (le sous-titre déforme le nom d'Execution Sentence).
- **Priorité mono-cible (Héraut, 4 pièces)** : Avenging Wrath et Execution Sentence ; Divine Storm avec Divine Arbiter à 5 points ; Final Verdict à 5 ; Wake of Ashes, Divine Toll ; Blade of Justice à 2 charges d'Art of War ; Hammer of Wrath à 2 charges ; puis Hammer of Wrath, Blade of Justice, Judgment. Pendant les ailes, Hammer of Wrath passe devant Blade of Justice (Walk into Light) [Jpkqk31FKPY].
- **Deux cibles ou plus (Héraut, M+)** [Jpkqk31FKPY] : ouvrir Blade of Justice, Avenging Wrath, Execution Sentence, Wake of Ashes, Final Verdict, Divine Storm, Divine Toll ; puis Final Verdict avec Divine Arbiter à 5 points, Final Verdict avec Empyrean Legacy, Divine Storm à 5 points, Wake of Ashes, Divine Toll, Hammer of Wrath à 2 charges, Blade of Justice sur 2 charges d'Art of War **seulement hors Avenging Wrath**, Final Verdict avec Divine Arbiter, sinon Divine Storm, Hammer of Wrath, Blade of Justice, Judgment. Divine Storm devient la dépense principale, Final Verdict consomme les procs. Réflexe : avec Divine Arbiter, utiliser l'autre dépense (Divine Storm en mono, Final Verdict en multi), le bon bouton brille [ibqrxJdyUNs].
- **Templar** : Hammer of Light après chaque Wake of Ashes (même bouton), en tête de priorité, procs Light's Deliverance compris ; garder un Hammer of Light gratuit quelques secondes si les ailes reviennent ; Blade of Justice avant Hammer of Wrath ; en multi, inverser Divine Storm et Final Verdict [Jpkqk31FKPY].
- **Réflexes** : Wake of Ashes prêt mais inutile 10-15 s : le lancer à vide pour arriver au pack suivant avec le proc et les charges de Dawnlight [ibqrxJdyUNs] ; envoyer les recharges tôt sauf gros pack imminent, Divine Protection avant les dégâts, Lay on Hands et Divine Shield partagent Forbearance [Jpkqk31FKPY].
- **Méta** : Héraut plutôt que Templier, même après les buffs de Templier (avant le patch d'octobre) [zCmM6P12vrQ].

**Vindicte, JcJ (arène)** [ECM-1WAXQhg] [f_0e5d6tRx0]
- **Burst** : Wake of Ashes prêt (idéalement Divine Toll aussi) ; Judgment, Blade of Justice, Final Verdict, Wake of Ashes, deux Final Verdict, Divine Toll, Final Verdict, générateur, Final Verdict ; avec Hammer of Justice sur le soigneur [f_0e5d6tRx0].
- À 3 points ou moins, générateurs prêts d'abord ; à 5, dépenser [f_0e5d6tRx0]. Cible qui s'échappe pendant les ailes : frapper ce qui est à portée [f_0e5d6tRx0].
- Rester au contact (plus de procs Art of War) ; mobilité seulement pour fuir un burst ou finir un kill [ECM-1WAXQhg].
- Talent JcJ Blessing of Sanctuary à chaque partie, macro par coéquipier, pour retirer étourdissement, peur ou silence du soigneur ; contre un DK, le garder pour Strangulate [ECM-1WAXQhg]. Protection / Spellwarding et Freedom : voir contres JcJ.
- **Build Templar critique (partiel)** [2ybPVhf7_zo] : beaucoup de critique (~23 % en combat JcJ) et de maîtrise, au prix de la polyvalence ; Templar avec Art of War, Balanced Judgment, Templar Strikes ; Divine Exaction (utile seulement avec critique et maîtrise élevés) ; deux bijoux offensifs pour un Humain, sinon l'insigne de férocité comme bijou offensif. Burst : Blade of Justice, Judgment, bijou, Wake of Ashes, Hammer of Light, Divine Toll ; proc Light Within si pas de Holy Power gaspillé, sinon Final Verdict ; entretenir Shake the Heavens. **⚠ Nuance** : ce build sacrifie la polyvalence, alors qu'une autre vidéo (Mage Feu) conseille d'en garder au moins ~15 % en JcJ [keQideUdUXE].
- **Macros de burst** [HZgCGVy1Y90] : bijou + Avenging Wrath + Execution Sentence ; Divine Toll puis Wake of Ashes ; puis Judgment et Final Verdict sans plafonner le Holy Power. Le gestionnaire de recharges intégré (mode édition, réglages avancés) place les sorts clés au centre et peut les annoncer par un son ou la synthèse vocale (utile à toute classe).

**Sacré, M+ (saison 2)** [iiCioytcDpk] [z_K76xUjoxI]
- **Lightsmith (12.1, partiel)** [iiCioytcDpk] : 2 points dans Call of the Righteous (ailes plus courtes et plus fréquentes), réduction de recharge de Lay on Hands (Laying Down Arms), rien dans les talents de Holy Shock, réduction de recharge de la dissipation plutôt que Tempered in Battle. Priorité : dépenser à 5 points ; Holy Armaments à 2 points ou moins ; procs Infusion of Light en Flash of Light (ou Judgment pour les dégâts) ; dépenser à 3 si un allié en a besoin ; Holy Light pour créer 2 procs (4 pièces) ; Holy Shock en dernier ou en mouvement. Holy Bulwark sur le tank ou un DPS exposé ; sans Tempered in Battle, Sacred Weapon sur soi (Solidarity en donne une à un DPS). Fenêtre de dégâts : Holy Bulwark, dépense, arme sacrée, dépense, Avenging Wrath (deux Sacred Weapon), Shield of the Righteous en boucle, potion. Stats : maîtrise, puis hâte = critique, polyvalence en dernier (plus de dégâts : maîtrise vers hâte/critique).
- **Héraut du soleil** [z_K76xUjoxI] : pour débuter (plus de soin, 5 % de hâte) ; Lightsmith en hautes clés ; Beacon of Virtue dans la plupart des groupes, Beacon of Faith avec un groupe très solide ; Call of the Righteous ou Divine Overload selon les boss. Boucle : Holy Shock et Judgment dès que possible ; Word of Glory / Eternal Flame si besoin, sinon Shield of the Righteous ; Flash of Light seulement avec Infusion ; Holy Light pour les procs ; pas de Light of Dawn en donjon. Équipement : niveau d'objet et Intelligence, ~25 % de hâte puis polyvalence en hautes clés ; bijou Soulcoiler Ritual Vessel (1er boss du raid) + un bijou à stats ; arme fabriquée tôt avec l'embellissement Darkmoon ; Nain : Forme de pierre contre les affaiblissements.
- **⚠ Contradiction** : héros Lightsmith [iiCioytcDpk] ou Héraut pour commencer [z_K76xUjoxI] ; stats maîtrise d'abord [iiCioytcDpk] contre hâte ~25 % puis polyvalence [z_K76xUjoxI].
- **Réflexes** [z_K76xUjoxI] : avant des dégâts de groupe sans Infusion, Holy Light sur un allié puis Beacon of Virtue pendant le trajet, puis les deux Flash of Light ; Beacon of Virtue ne se propage qu'à 30 m : sur soi, au milieu du groupe ; urgence sans Infusion : Avenging Wrath puis Holy Light instantané (Hand of Divinity).
- **Build saison 2 (M+ et raid, partiel)** [w4MTlSOTaLM] : Beacon of Virtue (Beacon of Faith possible avec beaucoup de classes solides) ; Herald of the Sun (Word of Glory devient Eternal Flame) ; stats maîtrise, puis hâte ou critique (très proches), puis polyvalence (surtout pour la survie en clés très hautes) ; en raid, Overflowing Light et Glistening Radiance. **⚠ Contradiction (suite)** : cette vidéo rejoint [iiCioytcDpk] sur la maîtrise d'abord et [z_K76xUjoxI] sur le Héraut.
- **Boucle de base (donjon)** [w4MTlSOTaLM] : Beacon of Virtue avant les dégâts (sur soi si la portée de 30 m n'est pas sûre) ; Holy Shock pour les dégâts faibles à moyens ; Holy Light pour les gros (avec le 4 pièces, il donne Infusion of Light) ; Infusion en Flash of Light, ou Judgment si personne n'a besoin de soin ; dépenser le Holy Power (Eternal Flame ou Shield of the Righteous) sans plafonner à 5. Urgence sans recharge : Holy Light puis Beacon of Virtue mis en file sur la même cible avant la fin de l'incantation (concorde avec [z_K76xUjoxI]).
- **Ordre des recharges en donjon** [XP23aObR4fo] : Avenging Wrath dès qu'un soin renforcé sert ; bijou de bouclier de groupe (premier boss du raid) ; Aura Mastery avec Ringing of the Heavens, plutôt en réaction ; Divine Shield avec Blessing of Sacrifice sur un allié fragile ; ensuite Divine Protection, potions, Divine Toll avec Beacon of Virtue, Blessing of Protection avec Echoing Blessings, Lay on Hands. Sans les ailes : potion de stats avec Divine Protection ; potion de vie ou pierre de soins hors temps de recharge global pour continuer à soigner.
- **Utilitaires** [w4MTlSOTaLM] : Blessing of Freedom sur un allié enraciné ou ralenti (posée avant, elle bloque aussi certains affaiblissements, par ex. ceux des petits dragons sur le tank au premier boss de Ruby Life Pools, nom anglais tel qu'entendu) ; Blessing of Protection retire les saignements cumulés. Divine Protection ne réduit pas les dégâts reçus par Blessing of Sacrifice (Divine Shield, ou Protection si physique, le font) ; le lien saute sous 20 % de vie ; Lay on Hands (Forbearance) pour les alliés, Divine Shield pour soi.
- **Raid, Twin Fangs** [w4MTlSOTaLM] : afficher les noms sur les barres ; quand les marqués s'écartent vers les bords, Beacon of Virtue sur l'un d'eux près d'autres marqués ; soigner à chaque global (dégâts maximaux à la fin de l'affaiblissement) ; ne pas craindre le sur-soin : avec Overflowing Light, une partie du surplus de Holy Shock devient un bouclier ; Holy Light garantit Infusion of Light (4 pièces) pour enchaîner Flash of Light.
- **Méta** : en 12.1.5, domine en clés et reste très joué en raid, sans y être le plus performant [NARw20LSu00] ; garde l'avantage sur le Druide Restauration grâce à sa réduction de dégâts de groupe [8oo2DV7_K5U].

**Protection (M+, saison 2)** [R0bnOuO9eLA] [rN7aNV5-MNM]
- **Rotation (Lightsmith, partiel)** [R0bnOuO9eLA] : arriver avec 3 à 5 de puissance sacrée grâce à Blessed Hammer lancé sans cible entre les packs ; engager avec Judgment et Avenger's Shield ; avec Lightsmith, poser les deux armements sacrés puis Avenging Wrath avec Divine Toll ; sous Avenging Wrath, privilégier Judgment et Avenger's Shield ; dépenser en Shield of the Righteous ; Blessed Hammer et Consecration seulement pour combler. Judgment et Avenger's Shield font l'essentiel des dégâts.
- **Rotation débutant** [rN7aNV5-MNM] : ouvrir avec Consecration et se tenir dedans ; Avenger's Shield pour la menace ; générer avec Judgment, Blessed Hammer ou Hammer of the Righteous et Divine Toll ; en Templar, Hammer of Light (5 de puissance sacrée) quand Divine Toll le débloque ; sinon Shield of the Righteous entre 3 et 5 pour garder le buff d'armure, sans déborder à 5 ; Avenging Wrath dès qu'il est prêt.
- **⚠ Nuance** : Consecration a perdu beaucoup de puissance, ne pas la relancer toutes les 4 s [R0bnOuO9eLA] ; le guide débutant ouvre avec et reste dedans [rN7aNV5-MNM].
- **Défensifs par pack** [R0bnOuO9eLA] : pas de Sentinel pendant le rassemblement ; rassembler avec la distance et la vitesse (Judgment, Avenger's Shield, provocation, Blessing of Freedom, Divine Steed) sans se faire frapper dans le dos ; s'il faut encaisser au début, Guardian of Ancient Kings ou Ardent Defender ; Divine Shield pour plus tard dans le pack ; en fin de pack, un défensif seulement contre un coup dangereux ; sans gros défensif disponible, découper le pack suivant. Ardent Defender souvent pour lisser, Guardian of Ancient Kings pour les gros coups [rN7aNV5-MNM].
- **Réflexes** : vie basse, continuer à dépenser en Shield of the Righteous ; Word of Glory sur soi seulement avec un proc gratuit (Shining Light) et en urgence [R0bnOuO9eLA] [rN7aNV5-MNM]. Lay on Hands surtout pour les alliés ; sur soi, le prévoir (finir un pack, économiser un défensif) [R0bnOuO9eLA].
- **Stats** : Critique et Hâte ; bijoux de donjon à statistique principale avec Critique ou Hâte [R0bnOuO9eLA].

### Chasseur
- **Tous chasseurs** : Hunter's Mark sur chaque boss et sur la cible prioritaire d'un pack, de préférence en courant avant le combat (coûte un global) [LSKkSnwBtbs] [_ubi0XUWcpY]. Affaiblissement qui explose à son expiration : Aspect of the Turtle à ce moment (compte comme une attaque, l'immunité l'évite) ; Feign Death peut aussi faire perdre le ciblage suivant [v1Tie4-SjLY] (boss non nommé).
- **Survie (Midnight)** [LSKkSnwBtbs] : familier invoqué, ouvrir par Kill Command (2 charges de Tip of the Spear, max 3) ; Takedown, puis Boomstick, Wildfire Bomb, Raptor Strike ; Kill Command seulement à 0 ou 1 charge ; jamais de gros coup sans Tip of the Spear ; ne pas laisser la bombe à 2 charges ; les bombes réduisent la recharge de Boomstick d'1 s par cible.
- **Précision, PvE (saison 2)** [EX56m-2zkuI] : Explosive Shot dès que prêt (deux fois de suite avec Unstable Trigger) ; Trueshot, si possible avec Explosive Shot ; Rapid Fire dès que prêt ; Aimed Shot puis dépenser Precise Shots en Arcane Shot, ou mieux Kill Shot / Black Arrow ; Moonlight Chakram ou Wailing Arrow avant la fin de Trueshot ; Steady Shot pour combler. Multicible : Volley au début active Trick Shots (Aimed Shot et Rapid Fire touchent plusieurs cibles), Multi-Shot pour dépenser Precise Shots ou entretenir Trick Shots, Black Arrow en priorité.
- **Précision, ouverture M+** [LSKkSnwBtbs] : potion et bijou, Explosive Shot deux fois (2e appui par talent), Volley, Trueshot, Rapid Fire puis un seul Aimed Shot pendant Volley ; alterner Multi-Shot (Trick Shots) et Aimed Shot ou Rapid Fire (Rapid Fire d'abord si les deux sont prêts) ; Steady Shot seulement s'il n'y a rien d'autre ; en mono-cible, Arcane Shot à la place de Multi-Shot. (Concorde avec [EX56m-2zkuI].)
- **Précision, JcJ** [H7ahslSnLr4] [YZ9LHpKH6pc] : build burst Dark Ranger avec Black Arrow, Bulletstorm, Deathblow, Unmatched Precision, Unerring Vision (ou Calling the Shots pour plus de Trueshot) ; talents JcJ Chimaeral Sting, Survival Tactics, Sniper's Advantage (ou Scatter Shot) [H7ahslSnLr4]. Stats : 25 % de polyvalence puis tout en maîtrise ; pièces polyvalence + maîtrise sur tête, épaules, cape, torse, poignets, ceinture, jambes, bottes et anneaux ; ensemble complété même avec des gants hâte ; deux bijoux offensifs [H7ahslSnLr4]. Macros : survol pour Binding Shot, Freezing Trap, Flare ; Volley sur la cible actuelle ; Exhilaration + pierre de soins ; Roar of Sacrifice + Survival of the Fittest ; Trueshot + bijou [H7ahslSnLr4]. Burst (12.1) : Explosive Shot, Trueshot, Rapid Fire, Aimed Shot + Arcane Shot, Volley (Explosive Shot via Salvo), Aimed + Arcane, Moonlight Chakram, Aimed + Arcane ; sans Volley, sauter l'étape [YZ9LHpKH6pc]. Toujours une charge d'Aimed Shot en recharge, l'incanter dès que la pression baisse [YZ9LHpKH6pc]. Allié qui étourdit le soigneur : Freezing Trap sur lui et burst ; Intimidation crée la fenêtre soi-même [YZ9LHpKH6pc].

**Maîtrise des bêtes**
- **Build (12.1, partiel)** [_ubi0XUWcpY] : agilité, puis maîtrise (renforce chasseur et familier), puis critique et hâte selon le contenu ; en montée de niveau, le plus haut niveau d'objet ; en M+, héros Pack Leader.
- **Rotation PvE** [LSKkSnwBtbs] [_ubi0XUWcpY] : deux familiers actifs ; Hunter's Mark avant le pull, Misdirection sur le tank [_ubi0XUWcpY] ; ouvrir par Barbed Shot, Wild Thrash en zone, Bestial Wrath (bijou, potion, raciaux dedans) ; jamais 2 charges de Barbed Shot ni de Kill Command ; Kill Command dès que le buff Apex est actif ; avec le set, un Cobra Shot renforcé avant le Barbed Shot suivant ; Wild Thrash dès 2 cibles (bonus dès 3) ; Cobra Shot pour combler ; la spé fait tous ses dégâts en mouvement.
- **Ouverture de pack M+ (saison 2)** [X9f_KDPUIT0] : Hunter's Mark, un Barbed Shot, Wild Thrash pendant que le tank regroupe (Beast Cleave 10 s, recharge 8 s) ; à moins d'un global de Wild Thrash : potion et bijou ; Bestial Wrath puis Wild Thrash aussitôt (le familier Apex invoqué n'a pas Beast Cleave et doit le recevoir avant son propre Bestial Wrath, 1,5 s après) ; ensuite retenir un peu Wild Thrash jusqu'à moins de 10 s de Bestial Wrath, sans perdre Beast Cleave.
- **Réflexe** [v1Tie4-SjLY] : deux Barbed Shot sur la même cible ne perdent rien (le reste s'ajoute au suivant) ; les étaler sur deux cibles fait courir le familier.
- **JcJ (arène, Pack Leader, 12.1)** [J-xgx-vzxPQ] : burst = Hunter's Mark en ligne de vue (pour la Stampede), familier déjà sur la cible (Bloodshed), Barbed Shot, Bestial Wrath puis Kill Command, Barbed Shot, Kill Command, puis alterner, Cobra Shot en remplissage ; Bestial Wrath presque à la recharge, avec Freezing Trap sur le soigneur si possible sans le retenir. Familiers : principal avec blessure mortelle, Shadow Step et Prowl ; à l'écurie un Tenacity avec blessure mortelle (matchs défensifs) et un Ferocity avec Primal Rage ; Roar of Sacrifice (25 % de réduction en JcJ) en macro sur un allié. Plan d'usure : piéger le soigneur à l'ouverture puis à chaque recharge, préparé par Intimidation, Binding Shot, Chimaeral Sting ou Scatter Shot, après la fin des rendements décroissants (20 s) ; viser la victoire tard sous Dampening quand Bestial Wrath tombe avec un piège.

### Voleur
**Assassinat, JcJ champs de bataille / Blitz (build tout poison)** [MFFFxXpkdwM]
- **Build** : ~20 % critique, 64 % maîtrise, 17 % polyvalence (quelques pièces fabriquées). Héroïque Fatebound (Deathstalker viable). Virulent Poisons, Master Poisoner, Improved Poisons, Fatal Concoction, Dashing Scoundrel, Implacable (synergie Kingsbane et Zoldyck Recipe sous 35 %). Avec Dragon-Tempered Blades : Deadly Poison + Amplifying Poison au lieu de Wound Poison.
- **Plan** : ouvrir en camouflage Garrot puis Rupture ; quelques Envenom ; Deathmark pour forcer les défensifs ; pression jusqu'à 35 % ; Kingsbane pour achever.

**Assassinat, JcJ arène Solo Shuffle (version non écrite, partiel)** [3McG3W26-DA]
- **Talents** : toujours Smoke Bomb, généralement Hematoxin ; contre un mage, Toxic Stiletto pour Shiv à distance ; Evasion contre les dégâts physiques et les étourdissements (familiers du Démoniste Démonologie, druide, moine) ; Caustic Spatter contre deux mêlées ou une mêlée et un distant, un Garrote plus long contre deux lanceurs ; Dismantle contre un guerrier ou un chasseur Précision. Poisons : Atrophic, Deadly, Wound et Crippling.
- **Ouverture** : contre une mêlée, l'étourdir d'abord, puis deux Garrote et Rupture ; contre un lanceur, Garrote, Mutilate, Rupture, second Garrote, puis Cheap Shot pour prolonger le contrôle.
- **Burst** : Garrote et Rupture déjà posés, soigneur contrôlé si possible ; au moins 5 points puis Kidney Shot ; Deathmark, bijou JcJ, Kingsbane, Envenom ; Mutilate et nouvel Envenom. Variante : Vanish ou Shadowmeld puis Cheap Shot (un point de plus), Envenom, Deathmark, bijou, Kingsbane, Envenom.
- **Réflexes** : après Sap sur le soigneur, contre un mage, un Prêtre Ombre ou un Démoniste, attendre 1 à 2 s avant Shadowstep (peur ou nova lancée tout de suite) ; si le soigneur et un adversaire n'ont plus leur bijou JcJ, changer de cible et lancer le burst avec Smoke Bomb sur celui-là. Contre Marche-vent ou Guerrier Armes : voir A2.

**Assassinat, PvE (12.1, Fatebound)** [Vl3wRNQThtQ]
- **Ouverture** : depuis le camouflage, Garrote (Improved Garrote) ; Mutilate jusqu'à au moins 5 points puis Rupture ; reconstruire à 5+ puis Envenom ; Deathmark puis Kingsbane ; Envenom avec les points de l'apex ; Vanish et nouveau Garrote pour prolonger Improved Garrote dans Deathmark ; dépenser sans économiser l'énergie pendant Deathmark.
- **Mono-cible** : Garrote et Rupture en permanence (Rupture avant Envenom si elle manque) ; relancer Envenom à la dernière seconde du buff ; rafraîchir les saignements en fenêtre pandémique (30 % de leur durée) ; Kingsbane à chaque recharge pour rester calé sur Deathmark ; hors Deathmark, économiser l'énergie.
- **Zone M+** : Crimson Tempest comme générateur principal pour étendre Garrote et Rupture, puis Fan of Knives quand tout saigne ; garder de l'énergie pour rafraîchir et pour le pack suivant.
- **Poisons** : Amplifying et Deadly ; Wound contre les ennemis qui se soignent beaucoup ; Atrophic en non mortel ; éviter Crippling en M+.
- **Stats** : critique, hâte, maîtrise, puis polyvalence (sans critique, la génération de points souffre). Les auto-attaques font jusqu'à 15 % des dégâts mono-cible : rester au contact du boss.

**Hors-la-loi (Midnight, saison 2)** [rKjGaAE1k3w] [KJZWRylPkak]
- **Talents (12.1, Trickster, partiel)** [rKjGaAE1k3w] : Trickster ; raid : garder Deeper Stratagem et prendre Fast Action, laisser Blade Rush si la hâte suffit ; donjon : reprendre Blade Rush (recommandé en AoE) et les talents de zone ; garder Preparation, Keep It Rolling et Killing Spree ; arbre de classe : Shiv pris, Gouge ou Blind de zone au choix.
- **Stats** [rKjGaAE1k3w] : agilité, puis hâte (23-25 % au minimum, 30 % idéal), critique jusqu'à ~40 %, puis polyvalence ; maîtrise la moins utile.
- **Ouverture** [rKjGaAE1k3w] : depuis le camouflage, Adrenaline Rush ; Roll the Bones puis Slice and Dice (ne consomme pas les points surchargés) ; Blade Flurry et Blade Rush si plusieurs ennemis ; construire puis Between the Eyes ; reconstruire à 6+ puis Killing Spree ; Preparation, continuer à dépenser jusqu'à la fin d'Adrenaline Rush, puis le relancer avec un nouveau Between the Eyes et un second Killing Spree.
- **Priorités** [rKjGaAE1k3w] : Roll the Bones à chaque recharge, relancé si le buff est de niveau 1 ; Keep It Rolling quand le buff est de niveau 3 ou plus ; Adrenaline Rush à chaque recharge ; Blade Flurry dès 2 cibles ; finisher à 6 points ou plus : Between the Eyes, puis Coup de Grace, puis Dispatch ; Pistol Shot sur Opportunity, sinon Sinister Strike ; Preparation quand les gros cooldowns sont tous en recharge.
- **Débutant** [KJZWRylPkak] : Roll the Bones si aucun buff ou seulement le palier 1 (One of a Kind) ; Keep It Rolling (+30 s) de préférence sur Triple Threat ou Jackpot ; finisher dès 6 points : Between the Eyes, Killing Spree, sinon Dispatch ; Blade Rush dès que prêt ; Adrenaline Rush dès que prêt, idéalement avec peu de points (avec Improved Adrenaline Rush, il remplit les points) ; Preparation quand Between the Eyes, Adrenaline Rush et Blade Rush sont tous en recharge. Avec Fan the Hammer : à 6 charges d'Opportunity, Pistol Shot quel que soit le nombre de points ; à 3 charges, seulement avec 3 points ou moins.
- **Réflexes** [rKjGaAE1k3w] : Killing Spree se lance pendant Adrenaline Rush avec des points surchargés, pas dans la même macro ; Adrenaline Rush à ~30 s : arrêter Between the Eyes et dépenser en Dispatch pour le replacer dans la fenêtre.
- **Méta** : option DPS de la compo physique [8oo2DV7_K5U].

**Finesse** : domine les hautes clés par sa rafale mono-cible, jusqu'à trois Finesse sur une +22 ; avec ce groupe, prendre Guerrier Protection et Chaman Restauration [w1T3QBKrX48]. Pas de build.

### Prêtre
**Discipline (saison 2)** [2_zNT-PJDX8]
- **M+ (partiel)** : Oracle pour superposer les Void Shield ; Shadow Mend (remplace Flash Heal, plus fort et plus cher), Searing Light (Penance se lance sur les ennemis), Archangel et Ultimate Penitence en grosses recharges, Protector of the Frail (chaque bouclier réduit Pain Suppression).
- **Raid (12.1, début de saison)** : Void Weaver d'abord (meilleur sur le papier, jouer autour de Greater Smite et des Void Blast), Oracle si le combat bouge beaucoup ; entre les recharges, 5 à 10 Atonement actifs (jusqu'à 15 en Oracle).
- **Stats** : hâte, maîtrise, critique, polyvalence ; en raid Void Weaver, nourriture de hâte plutôt qu'intelligence.
- **Rotation** : Shadow Word: Pain entretenu (prolongé par les Penance offensives) ; Mind Blast et Penance dès que prêts ; dépenser les Void Shield avant les dégâts sans rester à 2 charges ; Shadow Word: Death sous 20 %, Smite pour combler ; procs Surge of Light sans attendre ; Shadow Mend incanté en dernier recours (mana) ; Pain Suppression sur qui va encaisser.
- **Réflexe** : une Penance sur quatre et chaque Mind Blast donnent un Void Shield : à 2 charges, en dépenser une avant.
- **Montée Ultimate Penitence (raid)** : Flash Heal (Atonement sur une cible et sur soi), deux Void Shield, deux Power Word: Radiance (garder de préférence Evangelism pour une autre fenêtre), Mind Blast (Entropic Rift), Ultimate Penitence sur un ennemi, sort instantané en file à la fin de l'incantation.
- **Méta** : meilleure boîte à outils en très haute clé, mais il faut quelqu'un d'autre pour dissiper les poisons [8oo2DV7_K5U]. Après +40 % de soins d'Atonement en M+, Voidweaver redevient une option face à Oracle (à confirmer, avant 12.1.5) [mYt-nBOsKus]. (Concorde avec [2_zNT-PJDX8] : Oracle en M+, Void Weaver en raid.)

**Sacré (saison 2)** [Sn_-UIyLnhY]
- **M+ (partiel)** : Oracle (plus économe en mana), Ultimate Serenity (soigne 4 alliés, remplace Sanctify), Lasting Words (Renew sur le groupe via Serenity), Renewed Faith, Prompt Prognosis avec Prayer of Mending, Petrifying Scream.
- **Raid (partiel)** : Archon, devant Oracle selon les tests ; mêmes talents de Serenity ; talent qui réduit le coût de Prayer of Healing avec Surge of Light ; Halo une fois entre deux Apotheosis ; procs Surge of Light sur Prayer of Healing ; Smite dans les temps calmes. Contrainte : le mana.
- **Stats** : M+ critique, puis polyvalence et hâte, maîtrise en dernier ; raid critique, puis polyvalence = maîtrise, hâte en dernier.
- **Priorités** : jamais 2 charges de Serenity ; Prayer of Mending dès que prêt ; ne pas déborder Benediction ; garder une charge de Serenity ou Prayer of Mending avant un pic ; Chastise puis Holy Fire au calme.
- **Apotheosis** (-70 % de mana sur les Holy Word) : avoir une charge prête, activer, dépenser Serenity tout de suite, alterner Serenity, Benediction, Prayer of Mending.
- **Réflexe** : 2-3 alliés frappés en même temps : Guardian Spirit sur l'un, soigner les autres.
- **Raid, Oracle (partiel)** [4ucyuWQbmOU] : intelligence, puis critique, maîtrise, polyvalence de près, hâte (~600 pour le confort) ; jouer sans Prayer of Healing et enchaîner les Flash Heal pour recharger les Holy Words ; plus de dégâts : retirer la durée en plus du cheat death et le talent de soin ciblé pour les deux talents de dégâts. **⚠ Contradiction** : héros de raid Archon devant Oracle [Sn_-UIyLnhY] contre Oracle [4ucyuWQbmOU] ; Prayer of Healing utilisée avec Surge of Light en raid [Sn_-UIyLnhY] contre jeu sans Prayer of Healing [4ucyuWQbmOU]. Stats : critique d'abord et hâte en dernier dans les deux.
- **Raid, gestion** [4ucyuWQbmOU] : ~8 s avant un gros pic, ne plus lancer de Holy Words pour en avoir près de 2 charges ; hors de ces moments, ne pas rester plus de 3 s à 2 charges de Holy Words, et ne jamais laisser Prayer of Mending à 2 charges ; sur un combat mobile, garder une charge de Prayer of Mending pour soigner en bougeant ; mana au rythme de la vie du boss (boss à 50 %, ~60 % de mana), Smite ou Holy Nova au calme, réserve pour la phase la plus dure, Innervate si on finit à sec et un autre soigneur avec de la marge ; Apotheosis (32 s) lancée 20 s avant le pull si le prochain usage est prévu vers 1 min 40, pour empiler les Renew. Repères de logs par minute : au moins 7 Prayer of Mending, 7 à 9 Serenity (6 si combat très mobile), 10 à 15 Benediction et 10 à 15 Flash Heal, avec plus de Benediction que de Flash Heal.
- **Débutant, donjon** [__hWPrv-0_8] : Prayer of Mending dès que prêt ; joueur en grand danger : Serenity ; un blessé : Flash Heal, plusieurs : Prayer of Healing (les deux réduisent la recharge de Serenity) ; sans soin à faire, Smite pour chercher Surge of Light ; Apotheosis quand il ne reste plus de Holy Word. Tous prêtres : macro Angelic Feather sous ses pieds.
- Saignement Grievous Thrash (Lightwarden Ruia, Blinding Vale) : voir donjons.
- **Méta** : très bon en clés basses à moyennes [8oo2DV7_K5U].

**Ombre, JcJ (arène 3c3, saison 2)** [kdPyQysDl1I] : Voidweaver, jugé meilleur qu'Archon en fin de match. Ouverture : attirer les ennemis loin de leur soigneur, Vampiric Touch via Tentacle Slam, Shadow Word: Pain à la main (plus automatique), Void Eruption hors de portée des interruptions, Shadow Word: Madness, Void Torrent quand les interruptions sont parties. Psyfiend sur une cible basse (réduit le gros soin) ; Psychic Scream sur les familiers pendant Bestial Wrath ou sur le soigneur selon la cible. Interrompu en ombre : Flash Heal (réduction de dégâts) ; interrompu en sacré : revenir à l'ombre ; ne pas abuser des feintes. Contres : voir A2.
- Tous prêtres (M+) : donner l'Infusion de puissance au Chaman Amélioration pendant son Ascendance [k5t1WxEHuMo].

### Chevalier de la mort
**Sang (Midnight, saison 2)** [bVyBmGn97pE] [7j4yZN6hvJQ]
- **Rotation M+ (San'layn)** [bVyBmGn97pE] : sans Bone Shield, Death's Caress en approchant puis Marrowrend (5 charges) ; Blood Boil au pull, puis sur proc Boiling Point ou avant de plafonner à 2 charges ; Death and Decay une fois les ennemis regroupés, rester dedans ; Heart Strike comme dépense de runes (jusqu'à 5 cibles dans Death and Decay) ; Death Strike pour se soigner et ne pas plafonner la puissance runique.
- **Rotation débutant (Deathbringer)** [7j4yZN6hvJQ] : Reaper's Mark dès qu'il est prêt, suivi de Dancing Rune Weapon s'il est prêt (environ une fois sur deux) ; Marrowrend pour entretenir Bone Shield ; rester dans Death and Decay, gratuit sur Crimson Scourge ; Heart Strike en remplissage, stop à 2 runes ou moins ; Death Strike pour se soigner et ne pas plafonner (seuil ~75) ; Blood Boil si Blood Plague manque ou si ses 2 charges sont (presque) pleines. Hors de portée de Marrowrend : Death's Caress génère Bone Shield à distance.
- **⚠ Contradiction (Bone Shield)** : rafraîchir vers 6-7 charges, car sous 5 on perd Ossuary [bVyBmGn97pE] ; réagir sous 5 charges ou avant expiration [7j4yZN6hvJQ].
- **Set 2 pièces** [bVyBmGn97pE] : à 10 charges du buff de set, Marrowrend seulement si Bone Shield en a besoin, sauf phase de burst ou de dégâts augmentés.
- **Recharges** [bVyBmGn97pE] : Dancing Rune Weapon = gros cooldown offensif et défensif (30 % de parade ; chaque Heart Strike devient Vampiric Strike en San'layn). Vampiric Blood pour les gros dégâts soutenus, Icebound Fortitude avant un gros coup, Anti-Magic Shell souvent contre la magie, Anti-Magic Zone avant de gros dégâts magiques sur le groupe.
- **Ressources** [bVyBmGn97pE] : seules 3 runes se régénèrent à la fois : ne pas rester à 6 runes, garder une réserve, ne pas déborder la puissance runique.
- **Stats M+** [bVyBmGn97pE] : polyvalence et hâte par défaut ; hâte et critique pour plus de dégâts quand la survie n'est plus un problème ; ne pas sacrifier un gros écart de niveau d'objet.
- **Lanceurs et distants (M+)** [bVyBmGn97pE] : Death Grip pour amener un ennemi dans le pack, Gorefiend's Grasp pour regrouper les lanceurs, Mind Freeze sur les incantations dangereuses, Asphyxiate sur une cible, Blinding Sleet (devant soi) sur plusieurs.
- **Méta** : fort en clés et en raid en 12.1.5 [NARw20LSu00] ; nerfé avant le patch d'octobre [zCmM6P12vrQ].

**Givre (saison 2)** [f-cPztz6gVc] [R5jz5YjVEC8]
- **Talents (partiel)** : deux armes à une main [f-cPztz6gVc] [R5jz5YjVEC8] ; branche Remorseless Winter avec Frostscythe et Icy Death Torrent dans tous les builds (obligatoire avec le set), Frostreaper pour le mono-cible ou Northwinds pour renforcer Howling Blast [R5jz5YjVEC8] ; talents utilitaires adaptés, par ex. Blinding Sleet hors raid [f-cPztz6gVc].
- **⚠ Contradiction (héros)** : Deathbringer pour presque tout le contenu, Rider of the Apocalypse sur les combats très mobiles [f-cPztz6gVc] ; Rider en mono-cible, Deathbringer correct en clés (plus de burst toutes les 45 s) [R5jz5YjVEC8].
- **Ouverture Deathbringer** : Empower Rune Weapon, Pillar of Frost, Reaper's Mark, Breath of Sindragosa, Obliterate, Frostwyrm's Fury [f-cPztz6gVc]. Autre version (12.1) : Empower Rune Weapon puis Reaper's Mark (le premier sort boosté doit être un gros coup) ; macro Breath, Pillar of Frost et Obliterate (Frostscythe en multi) ; Frostwyrm au global suivant (5 charges de Bonegrinder), rappelé dans la même fenêtre ; dépenser les Killing Machine, garder Empower Rune Weapon pour après les Exterminate [R5jz5YjVEC8].
- **Ouverture Rider (12.1)** [R5jz5YjVEC8] : Empower Rune Weapon puis dépenser le Killing Machine (60 de puissance runique) ; macro Breath of Sindragosa, Pillar of Frost, Frostwyrm's Fury ; Empower Rune Weapon à nouveau ; dépenser les Killing Machine jusqu'à 5 charges de Bonegrinder, puis rappeler le wyrm.
- **Priorité mono-cible (Deathbringer)** [f-cPztz6gVc] : Empower Rune Weapon à pleines charges ; Reaper's Mark et Pillar dès que prêts ; Breath of Sindragosa, puis Frostwyrm's Fury sous Pillar ; Obliterate avec 2 procs Killing Machine, ou 1 proc et Exterminate ; Howling Blast sur Rime ; Frost Strike pour ne pas déborder ; Obliterate avec 1 Killing Machine, puis Empower Rune Weapon et Frost Strike ; en dernier, Obliterate sans proc hors Pillar, Howling Blast sans proc pendant Pillar. Rider : même liste sans Reaper's Mark ni Exterminate.
- **Priorité (Rider et Deathbringer, 12.1)** [R5jz5YjVEC8] : dépenser tout de suite à 2 Killing Machine ; Empower Rune Weapon s'il est à 2 charges ; dépenser 1 Killing Machine ; Howling Blast seulement sur Rime ; Frost Strike (1-2 cibles) ou Glacial Advance (3+), sauf si Rime est actif ; sinon Empower Rune Weapon puis dépenser les runes ; Obliterate en mono, Frostscythe dès 2 cibles.
- **Zone** : Frostscythe remplace Obliterate dès 2 cibles (ouverture comprise), Glacial Advance remplace Frost Strike dès 3 [f-cPztz6gVc] [R5jz5YjVEC8].
- **Réflexes** : Frostwyrm's Fury seulement sous Pillar, en vérifiant sa trajectoire (il vole en ligne droite et peut attirer des monstres) [f-cPztz6gVc] ; Exterminate fait briller Obliterate même sans Killing Machine : attendre un Killing Machine (chaque Exterminate en redonne un) [R5jz5YjVEC8] ; lancer les recharges dès qu'elles sont prêtes sauf gros pack imminent, Reaper's Mark et Pillar (45 s) alignés avec Breath et Frostwyrm (90 s) [f-cPztz6gVc].
- **Stats** [R5jz5YjVEC8] : Rider : critique jusqu'aux rendements décroissants, puis maîtrise et hâte à égalité, polyvalence en dernier. Deathbringer : critique, maîtrise, hâte, polyvalence.
- **Objets en début de saison** [f-cPztz6gVc] : fabriquer d'abord une arme à une main (elle passera ensuite en main gauche) ; viser le 4 pièces ; jets bonus sur Ula'tek en héroïque pour le bijou, le collier et les jambières ; passer la spécialisation de butin sur Sang avant le jet, revenir sur Givre après 2 objets.

**Impie (M+, après correctif de Blightfall, partiel)** [peDmFfrUZeg] : branche gauche avec Blightfall ; Dread Plague sur la cible prioritaire (ne tient que sur une cible), Virulent Plague sur le groupe ; laisser monter les dégâts sur la durée, puis transformation (toutes les 45 s) et consommer les maladies avec Blightfall. Peu de burst : sur des cibles qui meurent vite, Arcanes ou Équilibre font mieux ; force = multicible long, mono-cible, solidité.
- Impie redevient fort après correction de bugs ; Démonologie fait plus de dégâts mais meurt plus et n'a pas de buff de raid [8oo2DV7_K5U].

### Chaman
**Amélioration, PvE (saison 2, Stormbringer)** [JtlSV0Yz40s]
- **Stats** : d'abord 800 à 900 de hâte, puis critique et maîtrise à égalité (~1000), éviter la polyvalence ; simuler.
- **Ouverture / mono-cible** : flacon critique et potion ; Crash Lightning ~2 s avant le pull, puis Voltaic Blaze ; une Frappe-tempête, puis Ascendance ; Crash Lightning dès que prêt, Voltaic Blaze quand il est en recharge ; dépenser exactement 10 cumuls de Maelström en Éclair, puis Frappe-tempête ; Fouet de lave seulement si rien d'autre.
- **Zone M+** : pendant que le tank regroupe, seulement Crash Lightning ; pack groupé : Voltaic Blaze puis Ascendance ; 10 cumuls en Chaîne d'éclairs.
- Toujours dépenser 10 cumuls d'un coup (le bonus +25 % ne compte pas deux dépenses de 5). Ne pas gérer Décharge d'arc : elle se consomme seule.
- **Équipement** [qyQ4UilUC30] : idéalement une pièce Arcanoweave fabriquée et une arme The Hunt ; deux Arcanoweave (poignets, puis bottes ou ceinture) seulement si on joue aussi Élémentaire ou Restauration ; bijoux des deux derniers boss de Venomous Abyss ; jets bonus sur ces boss en héroïque ou plus ; pièces hâte/maîtrise, quelques gros critiques (cou, torse). **Sans raid** : farmer Voidscar Arena en +10 ou plus, puis The Blinding Vale ; un bijou à activer (Voidscar, hâte + critique, aligné sur Ascendance) + un bijou passif (Blinding Vale). Enchantement d'arme : Acuity of the Ren'dorei ; prendre aussi l'enchantement Eyes of the Eagle (dégâts critiques) ; gemmes selon la simulation.
- **Totemic ou Stormbringer** (saison 1) : Totemic pour les bursts courts en clé basse, Stormbringer quand les combats durent et pour viser une cible [qPlg8o5soFo].
- **Arène (mêlée en solo)** : lancer Ascendance assez tôt pour ne pas finir la manche sans elle [aeDiVswQKDI].
- **JcJ avec le set (début de saison, non testé par l'auteur)** : pression à distance avec Voltaic Blaze, Fire Nova (2 pièces) répartit les dégâts ; jouer comme un distant quand la mêlée vous cible ; le 4 pièces fait réduire la recharge de Crash Lightning par Fire Nova [zbzkZr_QJng]. 1800 de cote dans un mode JcJ donne une charge de catalyseur en plus [zbzkZr_QJng].

**Élémentaire (saison 2, Farseer)** [uCyFmdCIIvA] [iI2O02l_tE4]
- **Talents (partiel)** [uCyFmdCIIvA] : Farseer pour tout le contenu ; retirer Aftershock ; Flametongue Weapon ; en multicible, Voltaic Blaze avec Purging Flames ; talents de classe selon le donjon ou le boss (interruption, dissipation de poison, mobilité, totems). Susceptible de changer avec les ajustements.
- **Stats** [uCyFmdCIIvA] : ~1200 de maîtrise, puis critique et hâte à égalité, polyvalence en dernier ; vérifier par une simulation mono-cible de 5 min.
- **Raid mono-cible** [uCyFmdCIIvA] : Stormkeeper ~1 s avant le pull ; au pull, Bloodlust, Ancestral Swiftness, Ascendance (bijou et potion dans la macro) ; Lava Burst, puis Lightning Bolt renforcé par Stormkeeper ; alterner deux fois Lava Burst incanté et Lightning Bolt ; ensuite Stormkeeper, Ancestral Swiftness et Ascendance dès que prêts ; Flame Shock entretenu, à reposer après Ascendance et juste avant la disparition de l'élémentaire de feu ; Lava Burst pour Master of the Elements, puis Elemental Blast sans déborder en maelstrom ; Lightning Bolt en remplissage.
- **Deux cibles** : Stormkeeper (attendre au plus 10 s pour l'aligner avec Ascendance), Ancestral Swiftness, Voltaic Blaze (Purging Flames), Ascendance dès que prêts ; Lava Burst, même incanté ; Elemental Blast comme dépense ; Chain Lightning en remplissage [uCyFmdCIIvA].
- **Trois cibles** : mêmes recharges ; sans ancêtre actif Elemental Blast, avec au moins un ancêtre Earthquake ; Lava Burst instantanés seulement pour consommer Purging Flames ; Chain Lightning en remplissage [uCyFmdCIIvA].
- **Quatre cibles ou plus** : un ou deux Chain Lightning pendant le rassemblement ; Voltaic Blaze, puis Stormkeeper, Ancestral Swiftness et Ascendance ; un seul Elemental Blast au début (les ancêtres entretiennent ses bonus avec Final Calling) ; dépenser en Earthquake ; Purging Flames seulement avec les procs de Lava Surge ; Voltaic Blaze dès que possible, même sous Ascendance ; Chain Lightning en remplissage [uCyFmdCIIvA].
- **Réflexe** [uCyFmdCIIvA] : Ancestral Swiftness revient : la garder seulement si Stormkeeper revient dans 10 s ou moins.
- **Set 4 pièces (12.1)** [iI2O02l_tE4] : quand Stormkeeper ou Ascendance seul se termine, 2 charges Flowing Elements ; ensemble, 4 charges à la fin d'Ascendance ; chaque Lightning Bolt, Chain Lightning ou Lava Burst qui consomme une charge est renforcé et rend le prochain dépensier gratuit. Après un tel sort, lancer Elemental Blast, Earth Shock ou Earthquake avant le générateur suivant (le buff de gratuité ne se cumule pas). Ascendance qui expire pendant une incantation : ne pas enchaîner tout de suite un Lava Burst instantané (deux charges consommées, un dépensier perdu). Suivi : /cdm, placer Flowing Elements et le buff de dépensier gratuit dans les buffs affichés, avec alerte sonore.
- **AoE M+ avec le set** [iI2O02l_tE4] : Voltaic Blaze avant les recharges (garder un Lava Burst de zone pendant Ascendance) ; Stormkeeper et Ascendance ensemble ; un Elemental Blast pour son buff puis les Chain Lightning de Stormkeeper ; Purging Flames sur un Lava Burst de zone instantané, Master of the Elements sur Earthquake ; Voltaic Blaze à chaque recharge ; après Ascendance, alterner Chain Lightning ou Lava Burst avec Earthquake pour vider les 4 charges.
- **Boss avec phase de dégâts augmentés** [iI2O02l_tE4] : Flame Shock avant ; Stormkeeper et ses deux charges (2 Flowing Elements) ; Ascendance, Nature's Swiftness sur un Lava Burst, alterner Elemental Blast et Lava Burst ; à la fin d'Ascendance, vider les 2 nouvelles charges sans gaspiller. Petit gain mono-cible seulement.

**Restauration** : healer de la compo physique [8oo2DV7_K5U] [w1T3QBKrX48] ; bijou de renom vétéran 279 fort pour lui [Ixd8HBGOSOI]. Pas de build.

### Mage
**Arcanes, JcJ (12.1, build expérimental Arcanosphere, partiel)** [kQCF3tPgB-E] : maîtrise partout (fabriqué, gemmes, enchantements d'anneaux ; l'Ingénierie aide) ; talent qui renforce l'Orbe des Arcanes ; Spellslinger ; Enlightened ; ne pas chercher les 4 charges d'Arcanes. Plan : se cacher derrière un mur ou un Mur de glace, Éveil des arcanes, Évocation brève puis annulée, charger et lâcher l'Arcanosphere (terrain plat, elle traverse les obstacles). Pas un build d'arène sérieuse.
- Arcanes forte en clés et en raid en 12.1.5 [NARw20LSu00].

**Feu, JcJ (build critique expérimental)** [keQideUdUXE] : critique avec au moins 15 % de polyvalence ; Givrefeu plutôt que Sunfury ; talents critique pendant Combustion et Météore ; talent qui raccourcit l'Éclair de givrefeu ; talent JcJ Glass Cannon. Météore ~360 000 contre ~310 000 en version hâte dans ce test. Plan : approcher en Invisibilité supérieure, bloquer avec Souffle du dragon + Anneau de givre (ou Nova, Métamorphose), poser le Météore (~3 s de chute) ; contre un porteur de drapeau, le poser sur sa route. Sous 30 % : Éclair de givrefeu peut valoir mieux qu'Explosion pyrotechnique ou Trait de feu.
- Feu à éviter en haute clé (pas de dégâts hors Combustion) [zCmM6P12vrQ].

**Givre, PvE (Midnight, Spellslinger)** [PwYkac7VUz0]
- **Talents (partiel)** : Spellslinger plutôt que Frostfire (plus fort et plus fluide) ; raid : build mono-cible, points vers Splitting Ice et Fractured Frost s'il faut du cleave ; M+ : Freezing Rain, Splitting Ice, Fractured Frost et Splintering Ray.
- **Ouverture / mono-cible** : avant le combat Arcane Intellect, élémentaire d'eau si pris, Ice Barrier ; Glacial Spike puis Flurry (Shatter) ; Frozen Orb puis Ray of Frost ; ensuite Brain Freeze en Flurry, Fingers of Frost en Ice Lance ; garder Frozen Orb, Ray of Frost et Glacial Spike en rotation. 2 charges de Fingers of Frost : Ice Lance pour ne pas perdre de proc.
- **AoE** : Frozen Orb sur le plus de cibles, Blizzard (surtout avec Freezing Rain), Flurry et Ice Lance sur les procs, ne pas retarder les gros cooldowns.
- **Stats** : intelligence, maîtrise, critique, hâte, puis polyvalence ; simuler.
- **Macros** : focus pour Counterspell, Polymorph ou Remove Curse ; annuler Alter Time ou Slow Fall ; Blizzard au curseur.

**Givre, JcJ (Spellslinger, version non écrite, partiel)** [YMUQNvUGxB8]
- **Talents** : Spellslinger pour réduire la recharge de Frozen Orb (plutôt que Frostfire) ; Ice Block à recharge courte ; Blink ou Shimmer selon le besoin ; côté droit, renforcer Glacial Spike ; talents JcJ entre Ice Wall, Snowdrift et un troisième selon la composition.
- **Rotation** : familier sorti, en mode assistance ; ouvrir Flurry puis Frozen Orb (l'orbe rend une charge de Flurry) ; Frozen Orb et Blizzard dès que prêts ; Frostbolt pour les procs et les charges de Freezing ; Ice Lance pour briser ; au moins 10 charges de Freezing avant Glacial Spike (il en brise 5) ; avec un proc de Flurry : Flurry, Glacial Spike, Ice Lance.
- **Réflexes** : Ray of Frost quand le soigneur ennemi est contrôlé, que les interruptions adverses sont utilisées ou que Precognition est actif ; placer Frozen Orb pour ne pas briser le Polymorph sur le soigneur.

### Démoniste
**Affliction (saison 2, guide réalisé sur le PTR pour le Retail)** [7in67yj-Lzw]
- **Stats** : hâte jusqu'à ~30 %, puis critique, puis maîtrise (la maîtrise profite plus à l'AoE, le critique au mono-cible).
- **Talents Moissonneur d'âmes (Soul Harvester), M+ (partiel)** : Shadow Bolt plutôt que Drain Soul ; Feast of Souls ; Curse of Tongues par défaut, Curse of Weakness seulement si le tank le demande ; Siphon Life avec le nouveau talent qui renforce Corruption ; Shadowfury par défaut.
- **Talents Moissonneur d'âmes, mono-cible / raid (partiel)** : Shared Fate à la place de Feast of Souls (sauf adds qui meurent) ; Cascading Calamity et Malefic Grasp ; Drain Soul si longue exécution et peu de mouvement, Shadow Bolt si beaucoup de mouvement ; nouveau talent qui augmente Shadow Bolt et Dark Harvest sur la cible sous Haunt.
- **Rotation mono-cible (Moissonneur d'âmes)** : cible en focus, Haunt, Agony, Corruption ; deux Unstable Affliction puis Dark Harvest ; potion, bijou, Summon Darkglare, puis enchaîner les Unstable Affliction ; entretenir Agony, Corruption et Haunt, procs Nightfall en Shadow Bolt ou Drain Soul ; garder ~1 fragment pour avoir toujours une Unstable Affliction active ; Darkglare à ~20 s : garder Dark Harvest ; à 30-40 s : lancer Dark Harvest et retarder un peu Darkglare.
- **Rotation AoE (Moissonneur d'âmes, M+)** : pendant le regroupement, focus sur la cible prioritaire et Agony ; Haunt, Seed of Corruption sur la cible, Dark Harvest ; bijou, potion, Darkglare, puis Seed of Corruption en boucle (dès 2 cibles touchées) ; 6 à 8 Agony, rafraîchies de préférence en bougeant ; procs Nightfall glissés entre ; pas de Darkglare si le pack est à 20-30 % (Dark Harvest reste rentable).
- **Set 4 pièces** : une Unstable Affliction sur chacune de deux cibles proches avant Dark Harvest rentabilise mieux Demonic Soul.
- **Rotation mono-cible (Hellcaller)** : focus, Haunt, Agony, Wither ; Dark Harvest, potion, Malevolence, Darkglare, puis Unstable Affliction ; entretenir Wither et Agony, procs Nightfall, Haunt ; hors Malevolence, économiser les fragments en gardant une Unstable Affliction active ; pendant Malevolence ou sur proc, dépenser le maximum ; Malevolence (1 min) toujours calée sur Darkglare (2 min) ; éviter Dark Harvest pendant Malevolence.
- **Rotation AoE (Hellcaller, M+)** : focus et Agony au regroupement ; Haunt, une Seed, Dark Harvest, potion, Malevolence, Agony, Darkglare ; Seed of Corruption dès 2 cibles ; 6 à 8 Agony ; procs Nightfall ou Shadow Bolt sans fragments ; Malevolence dès son retour, sauf gros pack imminent.
- **Réflexes** : un debuff qui compte comme enracinement ou ralentissement se retire avec la téléportation du Démoniste ; avec le talent Abyss Walker, elle donne aussi un peu de réduction de dégâts. Cible prioritaire en focus et macro Agony au survol.

**Démonologie (Midnight)** [qwOXxz9ugd0]
- **Talents (partiel)** : Diabolist (jeu fluide, plus de mobilité et de défense) ; Soul Harvester viable mais plus dépendant des procs ; en M+, propager Doom avec Demonbolt.
- **Ouverture / mono-cible** : avant le pull, nourriture, huile, Felguard sorti, pierres de soins et portails ; Power Siphon à l'avance puis Shadow Bolt précasté ; Grimoire, Call Dreadstalkers, puis Summon Demonic Tyrant ; Hand of Gul'dan et Demonbolt ; ensuite ne jamais dépasser 5 fragments : Call Dreadstalkers d'abord, puis Hand of Gul'dan.
- **Zone** : même structure ; Implosion avec assez de diablotins ; plus de place pour Summon Doomguard ; Doom propagé avec Demonbolt.
- **Réflexe** : avant le Tyran, vérifier Dreadstalkers actifs, diablotins empilés et démons supplémentaires sortis.
- **Stats** : intelligence, puis hâte et critique, puis maîtrise, polyvalence en dernier ; écarts faibles, un gros gain de niveau d'objet l'emporte souvent ; améliorer l'arme en premier.

**Destruction, JcJ champs de bataille (build expérimental, 2 pièces saison 1, Hellcaller, partiel)** [8Nm3amuah0g] : 2 pièces par poitrine et épaules (maîtrise), reste fabriqué en maîtrise (l'Ingénierie permet une seule stat sur tête, poignets, bottes) ; talents du Trait du chaos (Ruine, Trait amélioré), Chaos Incarnate. Plus fort que le critique sur un test de 20 lancers ; pas la méta. Plan : fragments d'âme, placement Portail + Cercle démoniaque, Flétrissure, Conflagration, Infernal + Malveillance, deux Traits du chaos de suite.

### Moine
**Maître brasseur (M+, Pandashan, partiel)** [YMgn4pcvVh8]
- **Build** : Pandashan plutôt que Maître de l'harmonie (plus simple, bonne survie) ; retirer le talent de Paume du tigre pour un défensif sur le report ; après Frappe du voile noir, Fracasse-tonneau pour réduire les recharges des breuvages.
- **Plan** : Niuzao sur les gros packs, enchaîner Fracasse-tonneau et Souffle de feu ; purifier le report quand il est rouge ; reset des breuvages dès que les charges sont vides ; potion souvent ; Paume du tigre en dernier.
- Réflexes : Touche de mort quand la cible a moins de vie que vous ; la roulade suit votre déplacement (bouger de côté puis rouler hors du frontal) ; pack trop fort : Anneau de paix puis roulade arrière.
- Tank de la compo physique [8oo2DV7_K5U].

**Marche-vent (Midnight)** [ush90X9KCpA] [x-60zEuBfTE]
- **Talents (avant 12.1, Shado-Pan, partiel)** [ush90X9KCpA] : Shado-Pan ; donjons, monde ouvert et montée de niveau : talents de zone, dont Shadowboxing Treads ; raid : talent qui rend Jadefire Stomp mono-cible à gros dégâts, déclenché par Fists of Fury.
- **Stats** [ush90X9KCpA] : niveau d'amélioration de l'objet d'abord ; à niveau égal, hâte, la polyvalence coûtant cher en score.
- **Zone avec le 4 pièces (M+ élevées, Conduit of the Celestials)** [x-60zEuBfTE] : 5 cumuls de Combo Strikes en alternant Tiger Palm, Blackout Kick, Rising Sun Kick et Spinning Crane Kick ; ~5 de chi avant les recharges (Invoke Xuen, Celestial Conduit) ; Fists of Fury puis Spinning Crane Kick, en boucle ; Rising Sun Kick intercalé pour réduire Fists of Fury ; Whirling Dragon Punch quand il est prêt ; sans chi après Fists of Fury, Tiger Palm puis Spinning Crane Kick.
- **Mono-cible avec le 4 pièces** [x-60zEuBfTE] : garder Combo Strikes ; Fists of Fury puis Rising Sun Kick pour consommer le bonus ; Fists en recharge : spammer Rising Sun Kick pour la réduire ; Whirling Dragon Punch quand possible, Spinning Crane Kick sur proc. Après Fists of Fury : Rising Sun Kick sur une cible, Spinning Crane Kick dès deux (selon les talents).
- **Shado-Pan avec le 4 pièces** [x-60zEuBfTE] : même logique, plus simple ; on peut attendre Fists of Fury avant Spinning Crane Kick pour profiter du bonus.
- **Réflexes** [ush90X9KCpA] : avec l'assistant à bouton unique, ne plus appuyer pendant Fists of Fury (ou macro qui empêche l'interruption) ; ne pas garder les charges de Zenith, et intercaler un autre sort entre deux Zenith Stomp (maîtrise, chi).
- **Méta** : DPS de la compo physique [8oo2DV7_K5U] ; monte après ses buffs [zCmM6P12vrQ].

**Tisse-brume, M+ (saison 2, Conduit of the Celestials)** [O5vXZBm1jRA]
- **Talents (partiel)** : Conduit of the Celestials ; arbre moine : Tiger's Lust, Detox, Ring of Peace si le groupe manque d'interruptions ; talent qui fait retirer les enragements à Paralysis ; Way of the Crane et Jadefire Teachings pour soigner en frappant ; Thunder Focus Tea, Revival et Invoke Chi-Ji pour les recharges.
- **Fist weaving** : Rising Sun Kick à chaque recharge (priorité, à garder même sur les gros packs) ; Spinning Crane Kick sur Dance of Chi-Ji, même en mono-cible ; Tiger Palm deux fois (Teachings of the Monastery) puis Blackout Kick ; Renewing Mist sur le groupe ; dégâts qui arrivent : Thunder Focus Tea sur Rising Sun Kick ; Sheilun's Gift pour une cible précise.
- **Réflexe** : gros dégât de zone prévisible : Thunder Focus Tea puis Enveloping Mist pour canaliser Soothing Mist sur les alliés (Spiritfont ; les soins s'arrêtent sur ceux à 100 %).
- **Recharges sur boss** (ex. 3e boss du Temple of the Jade Serpent) : une recharge par gros dégât ; Invoke Chi-Ji juste avant les dégâts de zone (boucliers) ; avant Celestial Conduit, Thunder Focus Tea et Rising Sun Kick (Heart of the Jade Serpent) ; Life Cocoon sur un tank ou un DPS en danger ; Revival en dernier recours ; ne pas superposer avec les recharges de l'équipe.
- **Stats** : intelligence puis hâte sur un maximum de pièces, ensuite maîtrise ou critique (le critique aide le mana) ; 4 pièces indispensable.
- **Macros** : Tiger Palm, Blackout Kick et Rising Sun Kick en macro pour frapper en gardant un allié ciblé ; macro « help, nodead » pour Life Cocoon.
- **Tous moines (M+)** : un allié doit fuir vite une mécanique (ex. Bladestorm) ou est ralenti : lui donner Tiger's Lust.

**Tisse-brume, JcJ arène (saison 2, version non écrite, partiel)** [a0Brk7RJjAE]
- **Talents** : Master of Harmony (deux charges de Thunder Focus Tea) ; Rushing Wind Kick, Crane Style, Chi-Ji, Peaceweaver ; Amplified Rush contre les compos à dégâts soutenus, ou le talent de soins passifs (Mistline) ; Zen Focus Tea contre deux lanceurs ou un Démoniste Affliction, sinon Eminence ; Song of Chi-Ji contre des mêlées sans interruption à distance, sinon Ring of Peace ; Tiger's Lust et le 4 pièces.
- **Rotation** : statue, Renewing Mist sur l'équipe, un allié sous Soothing Mist ; Renewing Mist dès que prêt (réduit Rushing Wind Kick) ; Rushing Wind Kick en priorité, puis Thunder Focus Tea pour le relancer ; pas de Vivify ni de Sheilun's Gift (trop faibles cette saison) ; sous Chi-Ji, Blackout Kick pour relancer Rushing Wind Kick et Enveloping Mist instantanés.
- **Réflexes** : Rushing Wind Kick sur le plus de monde pour soigner (familiers et invocations compris), sur une seule cible pour tuer ; cibler l'ennemi que l'équipe attaque (ou Crackling Jade Lightning sur la cible de l'allié) pour que la Sphère du désespoir n'aille pas sur un familier ; mêlée qui approche ou dégâts sur la durée sur soi : Transcendence sans attendre l'étourdissement, et une charge de Chi Torpedo pour ressortir après avoir contrôlé le soigneur ; Tiger's Lust contre racines et ralentissements physiques (passe même interrompu), dissipation gardée pour les contrôles.
- **Mana et stats** : Enveloping Mist seulement en instantané sous Chi-Ji ; ~9 à 10 % de hâte, puis polyvalence et maîtrise, le critique n'apporte rien en JcJ.

### Druide
**Équilibre, JcJ**
- **Build zone (Keeper of the Grove, Blitz)** [Nkcjs-wgxPc] : hâte + maîtrise (ex. 15 % / 27 % / 16 % polyvalence), 4 pièces, Expansiveness, Astral Communion (140 de puissance astrale), talent Starfall, Cosmic Rapidity, Celestial Fire. Plan : Moonfire + Sunfire sur un maximum de cibles, Starfall et Starsurge, deux charges d'Éclipse + Incarnation, camouflage pour changer de zone, forme d'ours quand on est focalisé.
- **Build Starsurge (Elune's Chosen, 12.1, partiel)** [UsH9BKBxAEc] : maîtrise puis hâte (fabriqué), 2 pièces saison 2, Moon Guardian, Atmospheric Exposure, Arcane Affinity, Harmony of the Heavens, Starlord, talent JcJ d'aura de sélénien, Rattle the Stars, Elune's Guidance, Balance of All Things, Astral Communion. Plus simple que Gardien du bosquet. Burst : dots + puissance astrale pleine, Incarnation, Fury of Elune, jusqu'à 7 Starsurge, Starfire instantané apex, 8e Starsurge, en bougeant.

**Farouche (Retail, patch non précisé)** [_3uky02DL30]
- **Ouverture mono-cible** : Mark of the Wild, Cat Form, Prowl ; Rake depuis le camouflage ; Moonfire s'il est pris ; Shred jusqu'à 5 points ; Berserk et Tiger's Fury ; Rip à 5 points pendant Tiger's Fury ; Convoke the Spirits ; Ferocious Bite si approprié, puis Feral Frenzy ; ensuite Ferocious Bite à 5 points avec assez d'énergie, Shred pendant Berserk.
- **Priorités mono-cible** : Ferocious Bite dès qu'Apex Predator's Craving se déclenche ; Rip à 5 points, si possible sous Tiger's Fury sans le laisser tomber ; Rip actif : Ferocious Bite à 5 points et 50 d'énergie ; Berserk et Convoke alignés sur Tiger's Fury ; Rake (et Moonfire s'il est pris) entretenu ; sinon Shred.
- **Multi-cibles (Druid of the Claw)** : Primal Wrath pour poser Rip ; Ferocious Bite gratuits d'Apex Predator's Craving sur la cible prioritaire ; Berserk avec Tiger's Fury ; Rake sur jusqu'à 5 cibles qui vivront assez ; Swipe comme générateur, surtout sous Clearcasting ; Feral Frenzy régulièrement ; ne pas saigner des cibles presque mortes.
- **Fenêtre pandémique** : rafraîchir un saignement à 30 % ou moins de sa durée de base ne perd rien (4,5 s pour Rake, 15 s de base). Le bonus de Tiger's Fury reste sur les Rake et Rip posés pendant son effet : ne pas les écraser par une version plus faible.
- **Réflexe** : Tiger's Fury revient avec beaucoup d'énergie : dépenser d'abord.
- **Méta** : option de la compo physique [8oo2DV7_K5U].

**Gardien (M+ et raid)** [pRk8h_HIHqk] [v6A6ntuu8t4]
- **Talents (saison 2, nouveau patch, partiel)** [v6A6ntuu8t4] : Elune's Chosen avec Lunation ; prendre les points du nouveau talent apex (renforce Mangle et Thrash, donne de la rage) ; Soul of the Forest ; pas de Raze ; abandonner les points faibles comme Sundering Roar ; dépenser toute la rage pour réduire Incarnation avec Ursoc's Guidance. Raid : hybride dégâts/survie ; plus défensif, Natural Resilience à la place de Brambles ; mono-cible pur, Killing Blow plutôt qu'Ursoc's Guidance ; plusieurs cibles, Ursoc's Guidance et Twin Moons à la place de Red Moon.
- **Rotation (saison actuelle)** [pRk8h_HIHqk] : Ironfur à 80 de rage ou plus ; Thrash dès que prêt (plus de la moitié des dégâts) ; Mangle ; Moonfire sur Galactic Guardian ; remplir avec Moonfire plutôt que Swipe pour le répandre sur tout le pack (12 % de réduction de dégâts).
- **Rotation (nouveau patch)** [v6A6ntuu8t4] : Thrash en priorité ; Mangle ensuite (devant Thrash pendant les fenêtres de Red Moon en raid) ; Moonfire seulement pour combler ou étaler au regroupement, il ne réduit plus les recharges ; rage en Ironfur ; après avoir réactivé Incarnation, un Maul pour faire apparaître un esprit.
- **⚠ Contradiction (Moonfire)** : remplir avec Moonfire sur tout le pack [pRk8h_HIHqk] ; ne plus spammer Moonfire depuis le nouveau patch [v6A6ntuu8t4].
- **Ironfur et esprit (talent Apex)** [pRk8h_HIHqk] : sans esprit, Thrash, Mangle, puis Ironfur dès 40 de rage (idéalement Thrash et Mangle en recharge) pour faire apparaître un esprit ; avec un esprit actif, Ironfur seulement au-dessus de 80, puis Thrash, Mangle, Moonfire sur proc, et garder la rage pour la fin de l'esprit.
- **Recharges** [pRk8h_HIHqk] : Lunar Beam le plus souvent possible, retenu si Incarnation revient bientôt (Incarnation garantit un esprit) ; après Incarnation, réappuyer pour Dream Conduit (le prochain Maul invoque un esprit), et lancer ce Maul seulement sans esprit actif (sinon la durée ne dépasse pas les 7 s habituelles).
- **Réflexes** [pRk8h_HIHqk] : en rassemblant ou en ajoutant un pack, Barkskin puis Lunar Beam ; Frenzied Regeneration avant un gros coup ou dès un saignement, Survival Instincts pour les plus gros coups ; finir chaque pack avec près de 100 de rage. Heart of the Wild : forme de félin sur boss (Feral Frenzy), Sélénien pour Starfall juste avant un gros pack, ours pour Wild Growth si le soigneur est en difficulté.
- **Stats** : hâte (~1155 pour la marge d'une fiole de hâte, rendements décroissants à 1320), critique, polyvalence, maîtrise en dernier ; pour survivre, polyvalence avant critique [pRk8h_HIHqk]. Niveau d'objet d'abord, puis hâte, polyvalence (le critique peut la dépasser en dégâts de raid), maîtrise en dernier [v6A6ntuu8t4].
- **Méta** : plus présent en tank attendu après le nerf du DK Sang [zCmM6P12vrQ].

**Restauration** [DRC8_KugtK4] (M+, version non écrite) [cOwSHCAL5o8] (saison 2, débutant)
- **Talents (partiel)** [DRC8_KugtK4] : Abundance (Regrowth moins cher et plus souvent critique avec des Rejuvenation actives) ; Everbloom ; Power of the Archdruid (Swiftmend répand des Rejuvenation) ; Nature's Bounty et Flourish ; Reforestation ; Fluid Form si on alterne soin et forme de félin.
- **Boucle M+** [DRC8_KugtK4] : Lifebloom et Efflorescence entretenus (Efflorescence automatique avec le talent qui la lie à Lifebloom) ; Swiftmend souvent, même sans urgence ; Wild Growth sur plusieurs blessés ; Rejuvenation avant les dégâts prévisibles ; Regrowth sur les blessés, Nature's Swiftness en urgence ; dégâts quand le groupe est en sécurité.
- **Boucle débutant** [cOwSHCAL5o8] : Lifebloom en permanence, en général sur le tank ; Wild Growth à chaque recharge quand le groupe est blessé ; Swiftmend à chaque recharge ; Rejuvenation juste avant les dégâts de groupe ; Regrowth sur les blessés ; Wrath pendant que les soins agissent, pour regagner du mana. Regrowth gratuit (déclenché par Lifebloom) : le lancer.
- **Préparer une vague de dégâts** [DRC8_KugtK4] : 5-6 s avant, Lifebloom et Efflorescence ; Rejuvenation sur les futurs touchés ; pendant l'incantation ennemie, Wild Growth puis Swiftmend (de préférence pas sur le porteur de Lifebloom) ; Regrowth sur le plus blessé ; danger immédiat, Nature's Swiftness puis Regrowth ; mécanique très dure, Tranquility, Convoke the Spirits ou Incarnation: Tree of Life.
- **Tranquility** : avec Flourish, rampe 15-20 s avant (Swiftmend, Rejuvenation, plusieurs Regrowth, Swiftmend, Regrowth, Wild Growth juste avant), puis Tranquility qui prolonge les soins, puis Regrowth [DRC8_KugtK4] ; en raid, Wild Growth et Rejuvenation à l'avance, Swiftmend, attendre les dégâts, puis Tranquility [cOwSHCAL5o8].
- **Incarnation et Convoke** [DRC8_KugtK4] : Incarnation 10-12 s avant les gros dégâts, Rejuvenation à coût réduit, Regrowth instantané en mouvement ; sa durée se met en pause pendant Tranquility ; Convoke en forme normale pour soigner, en félin pour les dégâts si le groupe est sauf.
- **Cat weaving** [DRC8_KugtK4] : seulement groupe stable ; Rake depuis Prowl puis sur les ennemis qui vivront assez ; Rip à 5 points ; Swipe à 3 ennemis ou plus, Shred à 1-2 ; Ferocious Bite sur une cible qui a déjà Rip.
- **Réflexes** : effet dangereux sur une cible : ne pas déplacer Lifebloom, poser Rejuvenation, puis Swiftmend et Regrowth [DRC8_KugtK4] ; la maîtrise augmente les soins selon le nombre de soins sur la durée sur la cible : en cumuler plusieurs sur la personne en danger [cOwSHCAL5o8].
- **Méta** : viable en haute clé après buffs (Marque du fauve), concurrent du Paladin Sacré [8oo2DV7_K5U].

### Chasseur de démons
- **Dévastation, JcJ (12.1, Rain from Above, partiel)** [1ZsZE5QDN9o] : fabriqué en maîtrise + hâte ; atteindre le palier de hâte qui donne un Fel Lance de plus, puis tout en maîtrise (Fel Lance = 6 % des PV max de base, le critique, l'agilité et la polyvalence ne comptent pas). Demon Hide, Never Say Die, talent feu/chaos doublé en forme démoniaque. Plan : rester au-dessus de 50 % de PV, Metamorphosis manuelle, Eye Beam canalisé en entier, Rain from Above puis Fel Lance en boucle.
- Duel contre paladin : Blur à l'avance au contact, garder le salto arrière contre l'étourdissement [cOr82Q8Leq0].

**Vengeance (M+, saison 2)** [2bjBlZHWAVo] [o-HandCgH2o]
- **Talents (partiel)** : Felfire Fist (Infernal Strike pose un Sigil of Flame gratuit, +25 de fureur) [o-HandCgH2o] ; Burning Alive (Fiery Brand s'étend à un ennemi proche chaque seconde) et Untethered Rage [2bjBlZHWAVo] ; arbres héroïques Aldrachi Reaver et Annihilator, Bladecraft côté Aldrachi Reaver [o-HandCgH2o].
- **Ouverture en entrant au combat** [o-HandCgH2o] : Infernal Strike, Fiery Brand pendant le saut (hors global), à l'atterrissage Immolation Aura puis Sigil of Spite, puis alterner Fracture et Soul Cleave ; variante : Fracture puis Soul Cleave avant Immolation Aura et Sigil of Spite.
- **Ouverture de burst M+** [2bjBlZHWAVo] : Fiery Brand (Burning Alive), Sigil of Flame une fois le pack regroupé (portée 30 yards), Sigil of Spite, Metamorphosis (3 charges de météore, Spirit Bomb réinitialisé), Spirit Bomb puis Soul Cleave avec ~75 de fureur.
- **Boucle (Untethered Rage)** [2bjBlZHWAVo] : Fracture pour la fureur et les fragments, Soul Cleave pour dépenser ; proc d'Untethered Rage : relancer Metamorphosis (sans toucher à sa recharge normale) et refaire le burst ; à 3 charges de Voidfall, Spirit Bomb puis Soul Cleave ; Immolation Aura glissée (brise des fragments, rafraîchit Fiery Brand).
- **Annihilator** [o-HandCgH2o] : ouverture Infernal Strike, Demon Spikes, Sigil of Spite, deux Fracture, Spirit Bomb avant Metamorphosis (Metamorphosis le rend et donne des charges de Voidfall), Immolation Aura, Fracture, Spirit Bomb, Fel Devastation, puis Fracture, Soul Cleave, Immolation Aura. En combat : Sigil of Spite et Metamorphosis à chaque recharge (pas gardé en défensif) ; Fracture en gardant une charge en recharge ; Spirit Bomb dès que possible ; Soul Cleave quand Spirit Bomb recharge (météores de Voidfall).
- **Aldrachi Reaver** [o-HandCgH2o] : Reaver's Glaive dès qu'il est prêt ; Fracture renforcé d'abord, puis Soul Cleave renforcé (Thrill of the Fight : hâte et Reaver's Glaive suivant renforcé) ; l'ordre inverse renforce plutôt Reaver's Mark.
- **Set saison 2** [o-HandCgH2o] : 2 pièces +50 % au dégât sur la durée de Sigil of Flame, 4 pièces double Immolation Aura et Sigil of Spite contre les cibles touchées : Sigil of Flame avant Immolation Aura et Sigil of Spite ; Soul Cleave prolonge Sigil of Flame de 2 s sur la cible principale ; Immolation Aura et Sigil of Spite à chaque recharge.
- **Défensifs et menace** [2bjBlZHWAVo] : Fiery Brand pour les coups de tank, Metamorphosis pour les gros dégâts ; entre les deux, Demon Spikes contre le physique, Fel Devastation pour se soigner, Darkness pour le groupe. Rassembler avec provocation, glaive et Fel Devastation ; DPS trop pressés : Sigil of Chains, Sigil of Misery ou Chaos Nova ; provocation gardée pour les ennemis partis sur un allié.
- **Stats** [o-HandCgH2o] : niveau d'objet presque toujours d'abord, puis agilité, hâte, critique, polyvalence ; éviter la maîtrise.

**Dévoreur (Devourer, Midnight)** [2kD5t9BA2Y8] [DmHR6qThF2w]
- **Talents (partiel)** : Annihilator recommandé (ressources, hâte passive, jeu à distance), talents qui accélèrent Void Metamorphosis et renforcent Collapsing Star ; Void-Scarred possible en M+ basses où tout meurt vite [2kD5t9BA2Y8]. En 12.1.5 : Annihilator pour raid et M+ (Void-Scarred simule mieux en mono-cible mais se joue mal) ; raid avec un peu de multi-cible : Eradicate et Void Purge ; mono-cible pur : Second Helping à la place de Demonic Instinct ; M+ : sans Improved Consume ni Singular Strikes, deux points dans Demonic Instinct ; Student of Suffering pour la maîtrise [DmHR6qThF2w].
- **⚠ Contradiction (stats)** : intelligence, puis hâte et maîtrise, polyvalence la moins utile [2kD5t9BA2Y8] ; maîtrise d'abord, puis hâte et critique à égalité, polyvalence en dernier (hâte gratuite abondante cette saison) [DmHR6qThF2w]. Bijoux : un actif lancé avec Void Metamorphosis et un passif [2kD5t9BA2Y8].
- **Mono-cible** : Consume juste avant le pull, Reap pour accélérer les ressources, ne pas gaspiller fureur ni fragments, ne pas garder un proc Voidfall avant Void Metamorphosis, métamorphose avec la macro bijou + potion, puis Void Ray à temps et un maximum de Collapsing Star [2kD5t9BA2Y8]. Annihilator (12.1.5) : Soul Immolation avant le combat ; Consume jusqu'à 4 âmes au sol, Reap, Void Ray dès que possible ; garder les âmes au sol avant la métamorphose, y entrer avec un Consume en file ; en métamorphose, Void Ray d'abord, sauf âmes qui vont déborder (maximum 40) : Collapsing Star ; Cull à 4 âmes ou pour déclencher Voidfall ; pas de Soul Immolation pendant la métamorphose [DmHR6qThF2w].
- **Zone** : même structure, plus de fragments donc métamorphose plus vite, Eradicate plus important, ne pas entrer en métamorphose sans préparation [2kD5t9BA2Y8]. Annihilator en M+ : une seule charge de Reap (deux si surtout mono-cible avec de courts packs) ; Eradicate dès 10 âmes, un déclenchement gardé pour l'entrée en métamorphose ; en métamorphose, Collapsing Star, Eradicate, Void Ray, Eradicate, Collapsing Star ; Void Ray dès que disponible [DmHR6qThF2w].
- **Void-Scarred (non recommandé par l'auteur)** [DmHR6qThF2w] : mono-cible : Consume jusqu'à 4 âmes, Reap, Void Ray ; entrée préparée par Voidblade, Vengeful Retreat puis The Hunt, métamorphose pendant la charge ; en métamorphose, les capacités à recharge (Reaper's Toll, Void Ray, Voidblade, Cull) avant Collapsing Star, qui les réduit et rend The Hunt ; ne pas laisser expirer Reaper's Toll. Zone : Eradicate dès 10 âmes, Soul Immolation à chaque recharge ; entrer en métamorphose avec seulement Eradicate ; puis Eradicate, Void Ray, Voidblade, Hungering Slash, Predator's Wake, Collapsing Star ; The Hunt avant l'étoile ; Devourer's Bite sur la cible prioritaire.

### Évocateur
**Dévastation, PvE (saison 2)** [hOfzWNd7IZs]
- **Ouverture multicible M+** : pendant que le tank regroupe, rester sous Hover et lancer Living Flame (pas Azure Strike, qui ralentit) ; une fois la menace prise : deux Deep Breath, Dragonrage, Tip the Scales avec Eternity Surge, Fire Breath rang 1, Mass Disintegrate, consommer les 20 charges de Charged Blast avec Pyre ; boucler sorts à charge, Mass Disintegrate, Pyre.
- **Mono-cible** : un seul Deep Breath, Dragonrage, Tip the Scales sur Fire Breath ou Eternity Surge, Disintegrate en boucle, second Deep Breath avant la fin de Strafing Run, sorts à charge dès qu'ils reviennent.
- **Réflexes** : Deep Breath prêt avec des Mass Disintegrate en réserve : souffler d'abord (+20 % de dégâts des sorts d'essence) ; à court d'essence, Living Flame instantané (Burnout), sinon en multi Azure Strike plutôt qu'un Living Flame incanté ; une charge de Hover par mécanique de déplacement (Deep Breath en rend une, Time Spiral donne un déplacement au groupe) ; une fois le dernier repère de tic passé, relancer Disintegrate pour reporter le dernier tic, jamais couper Mass Disintegrate (gain très faible).

**Dévastation, JcJ (saison 2)** [oeAnlxBcxpw]
- **Build (partiel)** : Scalecommander plutôt que Flameshaper (Slipstream rend une charge de Hover avec Deep Breath) ; Forger of Mountains contre les mêlées (préférence de l'auteur), Innate Magic, Strafing Run, Imminent Destruction, Hardened Scales. Talents JcJ : Scouring Flame et Obsidian Mettle par défaut ; Time Stop en solo ; Chrono Loop surtout en champ de bataille à drapeau ; éviter Divide and Conquer et Dream Walker's Embrace (jugés mauvais ou bugués).
- **Stats** : 4 pièces, maîtrise partout, ~30 % de polyvalence, un peu de hâte ; gemme -5 % de dégâts sous contrôle plutôt que Precognition.
- **Burst** : sous Hover, Disintegrate pour monter Unrelenting Siege ; ennemis groupés et pas immobilisé : Dragonrage, Fire Breath rang 1, Tip the Scales + Eternity Surge, Deep Breath (Melt Armor : +20 % de dégâts d'essence), Mass Disintegrate sur les procs Essence Burst, second Deep Breath avant la fin de Strafing Run ; Unbound Flame pour un burst à la demande.
- **Réflexe** : ennemi sous Sleep Walk près de la cible : lui tourner le dos (caméra) avant Mass Disintegrate.

- **Méta** : Augmentation et Dévastation brillent en raid, peu en M+ (12.1.5) [NARw20LSu00] ; Augmentation trop faible en haute clé [zCmM6P12vrQ].

**Préservation, PvE (saison 1)** [j7rqV8jO1CI]
- **Build (partiel)** : M+ Chronowarden ; raid Flameshaper (soin de zone) ou Chronowarden (soin ciblé). M+ : Stasis, deux charges de Verdant Embrace, Temporal Barrier pour débuter (Nozdormu's Teachings ensuite). Stats raid : maîtrise 1200-1400, puis critique, hâte ; M+ : maîtrise 1100-1200, 15 à 20 % de hâte, reste en critique, la polyvalence vaut plus en haute clé. Huile de phénix ; flacon maîtrise en raid, critique ou polyvalence en M+.
- **M+** : Dream Breath, Temporal Anomaly ou Echo à la main, puis Reversion (Merithra's Blessing) ; proc sans Dream Breath : Echo puis Reversion ; sinon Echo sur les alliés puis Verdant Embrace sur soi ; Essence Burst en Emerald Blossom (Twin Echoes) ; Living Flame seulement pour les dégâts.
- **Raid** : Dream Breath, Temporal Anomaly puis Echo (l'inverse écrase la durée des Echo), Reversion au moment des dégâts ; Stasis (Dream Breath, Temporal Anomaly, Echo) pour un 2e pic ; Verdant Embrace seulement sur soi ; Flameshaper : deux charges de Dream Breath et Fire Breath rang 1 pour les Essence Burst.
- **Réflexes** : avant plusieurs saignements, stocker trois Cauterizing Flame dans Stasis, les relâcher puis dissiper encore (4 cibles, ou 2 fois le tank) ; Verdant Embrace sur soi sauf position sûre de l'allié.

**Préservation, JcJ (saison 2)** [0Gsnn45r0p4] [oaFwLgIcduY]
- **Build (partiel)** : Flameshaper, Innate Magic plutôt qu'Instinctive Arcana (essence), Tailwind pour la mobilité, Verdant Embrace gardé, dégâts via Disintegrate et Essence Burst [0Gsnn45r0p4]. Hâte et polyvalence selon préférence, Arcane Weave sur deux pièces fabriquées (pas les anneaux), 4 pièces (Verdant Embrace donne toujours Essence Burst), talents JcJ Emerald Communion + Nullifying Shroud + un au choix, Energy Loop si manque de mana [oaFwLgIcduY]. **⚠ Nuance** : Chronowarden avec de l'expérience (plus agressif), sinon Flameshaper [oaFwLgIcduY] ; EliteDamit joue Flameshaper [0Gsnn45r0p4].
- **Ouverture** : Echo sur les deux alliés, se placer pour toucher tout le monde avec Dream Breath, Stasis sur le 2e cycle de Dream Breath (toujours un Dream Breath précédé d'Echo dedans), puis attaquer plutôt que sur-soigner [0Gsnn45r0p4]. **⚠ Contradiction** : pas de Stasis dans la salle de départ [0Gsnn45r0p4] contre Stasis activée dans la salle de départ avec deux Dream Breath chargés stockés, le 3e sort à l'ouverture, macro d'annulation [oaFwLgIcduY].
- **Réflexes** : sortie de contrôle avec un allié très bas : Time Dilation d'abord (hors global) puis les soins sur la durée ; on peut aussi la poser avant un contrôle, puis prévoir les dégâts différés [0Gsnn45r0p4]. Verdant Embrace (soin, mobilité, Nullifying Shroud) consomme les Dream Breath : le doubler avec Echo seulement pour sauver quelqu'un [0Gsnn45r0p4]. Allié avec Echo très touché dans les 5 dernières s : Reversion (Golden Hour rend 15 % des dégâts récents, doublé par Echo) [oaFwLgIcduY]. Plus gros soin (Flameshaper) : Reversion active, Echo Dream Breath, puis Echo + Verdant Embrace (consomme 8 s du Breath au lieu de 4) [oaFwLgIcduY].
- **Placement (soigneurs)** : hors ligne de vue ou de portée de ce qu'on veut éviter, distance maximale en défense, n'avancer que pour placer un contrôle (ex. peur du Prêtre) [0Gsnn45r0p4].

**Augmentation, PvE (Midnight)** [66xm6t10UAc] [5YI2V_9ktvo]
- **Talents (partiel)** [66xm6t10UAc] : Scalecommander pour presque tout le PvE (Chronowarden seulement pour du mono-cible pur) ; M+ : version avec Molten Embers, plus contrôles et utilitaires selon le groupe (Cauterizing Flame, Spatial Paradox) ; raid : garder Time Spiral et Zephyr, envisager Quell.
- **Stats** [66xm6t10UAc] : intelligence loin devant (elle renforce aussi Ebon Might), puis critique, hâte, maîtrise et polyvalence.
- **Avant le combat** : Blessing of the Bronze, Source of Magic sur le soigneur, Blistering Scales sur le tank [66xm6t10UAc] [5YI2V_9ktvo].
- **Ouverture** [66xm6t10UAc] : Living Flame préincanté, Ebon Might, Prescience sur l'allié choisi, se placer pour Breath of Eons, potion et bijou si besoin, Fire Breath rang 1, Tip the Scales puis Upheaval au rang maximal, Eruption pour dépenser, Living Flame pour combler.
- **Priorités M+** [5YI2V_9ktvo] : Prescience (2 charges, cible les DPS automatiquement) ; Ebon Might ; Breath of Eons sur le pack ; Tip the Scales puis Fire Breath ; Upheaval (cible requise) ; Eruption sur deux cibles différentes pour poser Bombardments, puis en boucle ; sans essence, Living Flame, ou Azure Strike en mouvement.
- **⚠ Contradiction (Fire Breath)** : rang 1 à l'ouverture [66xm6t10UAc] ; chargé au maximum presque toujours (plus de dégâts immédiats et plus de Living Flame, donc d'Essence Burst) [5YI2V_9ktvo].
- **Cycle de buffs** : tout tourne autour d'Ebon Might, prolongé par Fire Breath, Upheaval et Eruption (ce qui prolonge aussi le double et Inferno's Blessing) [5YI2V_9ktvo] [66xm6t10UAc] ; Prescience sur les bonnes cibles, Ebon Might rafraîchi avant sa fin, Breath of Eons sur un vrai moment de dégâts, Upheaval bien placé en zone, ne pas gaspiller Essence Burst [66xm6t10UAc].
- **Réflexes** [5YI2V_9ktvo] : Bombardments sur deux ennemis à beaucoup de vie (une marque chacun), les deux sur un boss seul, jamais sur de petits ennemis prêts à mourir ; avec le talent de héros, Breath of Eons fait voler jusqu'au second appui : atterrir avant de tirer d'autres packs ; en mouvement, Hover pour continuer à incanter, ou Azure Strike instantané pour garder Hover.
- **Macros** [66xm6t10UAc] : Prescience, Blistering Scales et Cauterizing Flame au survol.

**Augmentation, JcJ (saison 2)** [wN3LstaOuqg]
- **Build** : Scalecommander plutôt que Chronowarden ; polyvalence/hâte (37 % polyvalence, environ 29 % hâte) ou critique/hâte, éviter la maîtrise ; Echoing Strike avec Azure Strike plutôt que Living Flame ; Seismic Slam avec Forge of the Mountain ; Walloping Blow pour enchaîner Tail Swipe et Landslide ; Draconic Attunements ; éviter Molten Blood et Blistering Scales (purgé trop facilement).
- **Ouverture / burst** : avant les portes, buffs et Source of Magic sur le soigneur ; Prescience sur un allié et sur soi ; Ebon Might, Fire Breath ; Breath of Eons, Tip the Scales, Upheaval et Landslide pour étourdir ; vider les Mass Eruption pendant Temporal Wound ; entretenir Ebon Might et les sorts renforcés pour raccourcir Breath of Eons.
- Contres : voir A2.

### Compositions M+ (méta)
- **Compo physique** (25 septembre, avant mi-patch) : Moine Maître brasseur + Chaman Restauration + Guerrier Armes + un parmi Marche-vent, Farouche, Hors-la-loi, Vindicte [8oo2DV7_K5U].
- Compo à plusieurs Finesse : Guerrier Protection + Chaman Restauration (Furie-des-vents) [w1T3QBKrX48].
- 12.1.5 : Armes, Arcanes et DK Sang forts en clés comme en raid ; Paladin Sacré domine en clés et reste très joué en raid sans y être le plus performant [NARw20LSu00].
- Écart d'équipement raideur mythique / joueur M+ : ~3,5 niveaux d'objet, ~3 % de dégâts ; ce n'est pas ça qui bloque les clés moyennes [45LBv6YijrQ].

### Mode « Tailbound » (nom incertain, 12.1.7, testé sur PTR) [plwFKQ1rBWw]
- Classes du mode (noms tels qu'entendus) : la **Witch** nettoie le mieux en zone en normal mais n'a pas d'immunité ; la **Slayer** est mobile avec immunités, mieux pour les hautes difficultés. Slayer : Silver Bolt ou Dance Macabre contre une attaque difficile à esquiver.
- Farm : prendre quêtes quotidienne et hebdo, valider les hauts faits, choisir la difficulté qu'on finit vite, se répartir en groupe (carte / énigmes), se séparer sur deux zones avant le boss.

## A2. Contres en JcJ (Retail)
- **Contre Chasseur de démons Dévastation (Rain from Above)** : couper la ligne de vue pendant le vol, sinon défensif ; le punir à l'atterrissage (peu de polyvalence) [1ZsZE5QDN9o].
- **Contre mage Arcanosphere** : repérer le mage qui charge (surtout après Éveil des arcanes), l'interrompre ou le contrôler ; sinon quitter la ligne droite ou changer de hauteur [kQCF3tPgB-E].
- **Contre mage (arène, Chaman Amélioration)** : user d'abord ses Blocs de glace par la pression, puis Ascendance [aeDiVswQKDI].
- **Contre lanceurs (Démoniste Destruction, Chasseur de démons Dévoreur), en Évocateur Augmentation** [wN3LstaOuqg] : sur Collapsing Star ou Chaos Bolt, Tail Swipe puis Landslide ; l'étourdissement Upheaval + Landslide ne se dissipe pas (bijou ou immunité forcés) ; attention au renvoi de sort (Guerrier, Nether Ward du Démoniste) ; Sleepwalk ensuite puis pilier ; repositionner avec Wing Buffet.
- **Contre Chaman (Grounding Totem), en Chasseur** [J-xgx-vzxPQ] : ne pas annoncer le piège par Intimidation si le Chaman peut répondre ; ralentir avec Concussive Shot et piéger à la main, ou poser Tar Trap pour faire sortir le totem avant ; profiter du ralentissement pour piéger avec Bestial Wrath.
- **Contre Moine Marche-vent ou Guerrier Armes, en Voleur Assassinat (Solo Shuffle)** [3McG3W26-DA] : Sap sur le soigneur d'abord, puis ouvrir sur la mêlée par un étourdissement, car leur premier geste est souvent un désarmement.
- **Contre Évocateur Préservation porteur de drapeau** : pas seul ; protéger d'abord son porteur ; focus coordonné avec Solar Beam, Spear of Bastion et les recharges ; ramener le drapeau après [Nkcjs-wgxPc].
- **Contre Chasseur** : purger son Master's Call [5XWCKEaFMZE].
- **Contre Chasseur ou Paladin Vindicte (Prêtre Ombre)** : surveiller son soigneur en ouverture ; Mass Dispel sur Hammer of Justice ou Freezing Trap, incanté hors de vue des interruptions ; garder la première utilisation pour l'ouverture [kdPyQysDl1I].
- **Contre Druide Restauration (Prêtre Ombre)** : ne pas foncer au début (laisser expirer ses soins s'il est camouflé) ; changer souvent de cible, effets sur les trois ennemis ; purger Lifebloom à une charge ; pas de grosse recharge quand il approche en félin (étourdissement) ; à court de mana, contrôler ses DPS plutôt que lui [kdPyQysDl1I].
- **Contre RMP (Voleur/Mage/Prêtre), en Évocateur Dévastation** : Time Stop au lieu d'Obsidian Mettle, pour bloquer leur enchaînement sur vous ou votre soigneur ; dissiper l'Alter Time du mage [oeAnlxBcxpw].
- **Paladin Vindicte, Protection ou Spellwarding** : deux physiques = Blessing of Protection ; deux lanceurs = Spellwarding ; mixte avec dissipation offensive adverse = Spellwarding (indissipable), sans = Protection ; jamais Protection contre un Mage (vol de sort) ; contre Druide Farouche, Protection retire les saignements [ECM-1WAXQhg].
- **Paladin contre Mage** : macro qui annule Blessing of Freedom ; Freedom pour sortir de l'enracinement puis l'annuler aussitôt (vol de sort) ; la garder contre Snowdrift [ECM-1WAXQhg].
- **Contre Voleur camouflé** (Silvershard Mines) : totem d'entrave sur le pont, il attrape même camouflé [5XWCKEaFMZE].
- **Contre un soigneur qu'on ne tue pas** (sans réduction de soins ni contrôle) : le lâcher et aller sur un chariot [5XWCKEaFMZE].
- **Duels** : DH contre paladin, Blur à l'avance + garder le salto [cOr82Q8Leq0] ; prêtre contre DK, un silence pendant sa pression laisse le temps de se soigner [cOr82Q8Leq0].
- **Silvershard Mines (Blitz)** : les points viennent des chariots, pas du centre ; retenir beaucoup d'ennemis avec peu de joueurs ; garder quelqu'un sur le chariot non surveillé ; arriver avant la fin du trajet [5XWCKEaFMZE] ; chariot perdu : partir sur un autre au lieu de mourir [MFFFxXpkdwM].
- **Équipement JcJ** : pièces fabriquées pour choisir les stats (commande publique ; niveau JcJ automatique) [8Nm3amuah0g] [1ZsZE5QDN9o] ; garder au moins ~15 % de polyvalence [keQideUdUXE].

## A3. Donjons et raids (Retail, Midnight saison 2 sauf mention)

### Donjons Mythique+

**Le Repos des rois** [4Fzjj8svGO8] (+ réflexes tank [YMgn4pcvVh8])
- Golems d'entrée : sortir du frontal, soins de groupe à chaque coup sur le tank ; sous 50 %, enrage non dissipable : garder des recharges.
- Premier boss : flaques posées côte à côte au point prévu ; ne pas être projeté dans l'or ; défensif si debuff ; tuer les blobs avant qu'ils atteignent le boss.
- Boss des sarcophages : interrompre toutes les momies ; soigner à fond la cible du drain puis remplir l'absorption de soins ; brûlure sur les bords ; ouvrir seulement le tombeau qui bouge.
- Conseil à trois boss : chaque boss mort garde sa technique ; lame : sortir, attendre un passage, rentrer ; retarder l'interruption du poison ; totems dans l'ordre : explosion, anti-interruption, flaques.
- Salle des souverains (ordre aléatoire) : interrompre Guérison et le commando (rotation), quitter la mêlée pendant la surcharge, dissiper l'enrage de la reine et du raptor.
- Ombre de Zul (mini-boss) : s'écarter avec le debuff d'explosion ; décider qui absorbe chaque orbe ; ralentir/étourdir/dissiper le petit esprit avant.
- Roi Dazar (dernier boss) : zone sûre à chaque fois ; boss et adds dos au groupe ; interrompre les adds ; se disperser sur les bonds ; défensif tank sur chaque enchaînement ; focus le roi. Tank Brasseur : garder 2 purifications + Breuvage céleste (ou bijou défensif) avant le gros coup, et faire lancer la Furie sanguinaire par le groupe à l'arrivée du premier add [YMgn4pcvVh8].
- Trash : add qui fixe = reculer, ralentir ou Dissipation de masse ; raptor qui bondit = un pas en avant.
- En groupe non organisé, prévoir soi-même les interruptions critiques [YMgn4pcvVh8].

**Le Val aveuglant / The Blinding Vale** [5ECJKm1PRww]
- Trash : interrompre le Hurlement des colibris (peur 12 s), les trois packs sont liés (longer le bord droit), se méfier du surveillant (il peut pousser dans un autre pack ou dans le vide) ; le « semeur radieux » (nom tel qu'entendu) annonce un monstre renforcé : son cercle est insensible aux étourdissements et interruptions et il récupère 5 % de vie toutes les 2 s : le focus et briser vite son bouclier ; Gueule épine : remonter le tank à 100 % pour retirer le saignement.
- Boss 1 : interrompre, ne pas se superposer ni rester entre les fleurs, sortir avant l'éventail, absorber faisceaux et champignons.
- Lightwarden Ruia (nom anglais tel qu'entendu ; rang du boss non précisé), saignement Grievous Thrash : il ne part qu'à 100 % de vie, donc remonter les cibles une ou deux à la fois ; alterner Divine Hymn et Apotheosis sur les vagues ; sans grosse recharge, potion pour soi, puis Guardian Spirit et Serenity sur le même allié ; garder des charges pour chaque vague [Sn_-UIyLnhY]. (Concorde avec « Gueule épine : remonter le tank à 100 % pour retirer le saignement » [5ECJKm1PRww].)
- Boss 2 (placement) : se rapprocher avant le piétinement sans racine dans le dos ; détruire les zones ; la cible kite le boss dans les racines ; sous 50 %, défensifs sur le rugissement.
- Boss 3 (changeur de forme) : tuer les petits loin du milieu ; interrompre Courroux ; s'écarter avec les orbes ; remonter tout le monde à 100 % au changement de forme ; sous 35 % tout se combine.
- Dernier boss : groupés au contact ; ramasser les orbes avant qu'elles touchent le boss (+10 % dégâts/soins, dégâts continus) ; en très haute clé, 4 cumuls peuvent tuer un DPS, le soigneur en prend ; souffle orienté sur les adds. Groupe très organisé : prendre les orbes une par une pour garder le bonus pendant tout le burst.

**Temple de Sephraliss** (tourné en Mythique 0, référence PTR) [NLXNaIkXATk]
- Vipéris et Aspix : taper celui sans bouclier, changer quand le bouclier passe ; se disperser sur les lignes puis revenir partager ; zones posées sur un côté ; défensif tank ; tuer les deux en même temps (sinon enrage).
- Boss serpent : défensif tank sur le gros coup de foudre ; libérer les joueurs étourdis (frapper ou Bénédiction de liberté, Carapace anti-magie, Robustesse glaciale) ; joueurs fléchés s'écartent ; en transition le tank prend le gros œuf ; interrompre les crachats ; éviter la ligne de charge.
- Galvazt : un joueur par rayon de pylône, jamais le tank ; soigner fort ces joueurs ; ne pas laisser le boss atteindre 100 d'énergie ; ne pas faire prendre 3 pylônes à un seul joueur.
- Avatar de Sephraliss : tank sur le gardien ; interrompre le choc de flammes du maléficieur ; focus la souilleuse en ramassant les orbes au sol, puis soigner le boss jusqu'à 100 % ; ralentir et tuer les poursuivants du healer (leurs orbes soignent le boss) ; gardien loin de la souilleuse.
- Trash : rester écarté des anomalies statiques ; Krolusk insoumis = un mob camouflé va frapper le tank (garder un étourdissement/peur) ; purger les charges du Nimbus agité avant 3.

**Voidscar Arena / arène de la Cicatrice du Vide** [gNtDE2Klx0o]
- Route : côté gauche (bonus de polyvalence après les deux mini-boss) ; le droit (maîtrise) fait trop mal au tank.
- Trash d'entrée : interrompre le cri (-25 % dégâts, cumulable) et la vague de flammes ; tuer le totem de magma. Mini-boss surveillant : briser son bouclier vite.
- Tortue : ne pas traîner le pack près d'elle (-75 % dégâts subis), la frapper pendant sa vulnérabilité ; Brutok dos à un mur.
- Boss aux images : poser son image à l'écart, le tank éloigne le boss, éviter les orbes, se replacer près sans superposition.
- Boss poison près du puits : dissiper, sortir des flaques et du frontal, défensif tank, le tank éloigne le boss de l'add (debuff +50 % nature) et tout le monde tue l'add.
- Dernières salles : un seul mortivore hurleur par pull, interrompre sa peur ; tuer le totem ; défensif tank 7 s ; focus le mob visé par la dévoration.
- Charonus : groupés au milieu ; les porteurs d'orbe traversent les failles aussitôt ; gros défensif tank sur le cône ; la cible de la cascade court.

**L'antre de Nalorakk** [vW1zTKFZbWs]
- Début : interrompre le pillage de l'oiseau ; détruire l'effigie avant la fin de l'incantation (-15 % PV).
- Ours : enrage cumulable (vitesse) : tirer petit, retirer l'enrage, surveiller la réduction d'armure. Totems : les cibler tout de suite.
- Blizzard : aller aux abris, interrompre les marteleurs (réduction de hâte), ne pas tuer les revenants au milieu du passage.
- Boss 1 : soigner le saignement de groupe, esquiver le frontal, ramasser tous les champignons (les tanks prennent ceux des zones dangereuses ; un immunisé peut aussi).
- Boss 2 (patinoire) : porteurs du debuff regroupés avant dissipation ; tuer les deux adds près du groupe ; absorber la flaque de chaque add ; à 100 d'énergie, aller dans le cercle.
- Dernier mini-boss : rotation d'interruptions sur les chaînes d'éclairs, séismes au bord, totems détruits.
- Dernier boss : esprits d'ours toujours dans le même coin ; derrière le bouclier de Zul'jarra (-80 %) ; sortir pour le dernier coup (gros défensif tank) ; en transition, intercepter les ours rouges avec une rotation d'immunités.

**Ruby Life Pools (nom anglais tel qu'entendu)** : premier boss, poser Blessing of Freedom sur le tank avant les cumuls des petits dragons [w4MTlSOTaLM].

**Murder Row** [l6bJ-pcX-h4] : malédiction du démoniste dissipée par druide ou mage ; sinon le maudit se regroupe pour partager ; ne pas mourir maudit (garde funeste).

**Temple of the Jade Serpent** : 3e boss cité comme exemple de rotation des recharges en Tisse-brume [O5vXZBm1jRA] (voir Moine).

**Donjon(s) non nommé(s)** (+24 et premier +23 mondial)
- Contrôler les petits (Maléfice, Assommer) avant de tirer les gros ours ; ne pas tuer les petits près d'un ours (enrage) ; un voleur peut retirer l'enrage d'un ours [JbqP-XJ-2Qc] [EZ30DgyUAHs]. Contrôler ou écarter par une poigne les ours en trop avant un gros pack [EZ30DgyUAHs].
- Oiseaux à saignement en premier ; tuer l'ours ensuite [EZ30DgyUAHs].
- Totems qui maudissent (-15 % vie) : ne pas les laisser aller au bout ; sinon dissiper le tank d'abord ou racial nain [EZ30DgyUAHs].
- Passage à totems : la première vague de zone n'est pas un souci, défensifs sur la 2e vague (totems sortis), puis détruire les totems sans attendre [EZ30DgyUAHs].
- Garder l'héroïsme pour le pack à deux ours avant le dernier boss [EZ30DgyUAHs].
- Premier boss : tirer un pack en plus, ne faire que du « funnel » (pas de zone), enchaîner les défensifs, totem anti-poison [JbqP-XJ-2Qc]. Un joueur ramasse le bonus de polyvalence (+5 %) une fois le tank engagé [JbqP-XJ-2Qc].

### Raids
**L'ura (Marche sur Quel'Danas, saison 1)** [-gUc0z2-95g]
- P1 : les marqués placent les notes dans l'ordre, sens horaire depuis le tank (3 en normal, 5 en héroïque, un annonceur) ; zone sans glaive ; tourner avec les lignes ; retirer les charges des sphères (interruptions, contrôles, purges, Dissipation de masse, Anneau de paix) ; prismes du crépuscule sous le boss ; soigner les prismes de l'aube, ramasser les fragments ; changement de tank à 5 charges de lance.
- Intermission (~50 %) : au centre, éviter les rayons ; si l'étoile vous cible avec un fragment, le poser puis le reprendre.
- Réacteur : les 4 ciblés dirigent leur ligne sur des sphères éloignées entre elles ; en héroïque, deux moitiés et rayons partagés ; porteurs de fragments hors des rayons ; toutes les sphères traitées sinon wipe.
- P3 : rester dans la lumière des cristaux (hors de la lumière : dégâts constants et ralentissement croissant) ; sur Archange sombre, un seul porteur active la barrière (99 %), puis quitter le quart détruit ; esquiver les constellations ; en héroïque, remplir les grosses sphères avec un défensif en alternant.

**Venomous Abyss (saison 2, nom anglais tel qu'entendu)**
- Twin Fang(s) (nom incertain : singulier ou pluriel) : interrompre, partager les absorptions au sol, esquiver les vagues, tuer les adds avant leur 2e rayon, éviter les morts (orbes en plus) [C9AQaiKbUEg] ; en mythique, rotation de 14 interruptions gérée par une macro de ping qui désigne le suivant [i_-gE4p9Ngo] ; soin des affaiblissements qui explosent (Paladin Sacré) : voir Paladin [w4MTlSOTaLM] (l'entrée dit « Twin Fangs » sans nommer le raid).
- Malacrass : briser le bouclier d'Eternal Nightfall avec des recharges prévues [C9AQaiKbUEg].
- Œufs : deux porteurs ne doivent pas se croiser (le choc fait naître l'oiseau-serpent trop tôt) [C9AQaiKbUEg].

**Premier boss du raid saison 2 (non nommé)** [ZZ5_GGoFEGk] : aucun squelette au centre (ralentir, agripper, repousser) ; dissipation loin du milieu ; le tank marqué d'un trait s'éloigne, raid derrière ; alternance des tanks ; à 50 % tuer les deux adds et absorber le lien ; en héroïque brûler les cadavres avec le faisceau ; héroïsme en phase 2.

**Boss final avec Liadrin (nom incertain)** [vZcg0z00X30]
- P1 : gros add dos au raid, amené sur les lanceurs ; tuer les deux lanceurs ; adds verts un par un après remontée du raid ; prendre un orbe de lumière ; héroïque : détruire les œufs ; dissiper un par un ; ne jamais tanker le boss sur les adds ; ne pas échanger les tanks tant que le gros add vit.
- Intermède : dans la lumière près de Liadrin, soigner les absorptions, intercepter les orbes d'ombre.
- Phase finale (< 25 %) : portails du Vide au bord, esquiver les orbes violets (6 touches en normal, 5 en héroïque = mort), le tank affaibli entre dans un portail en 10 s ; Bloodlust à la fin si les dégâts manquent.

## A4. Progression, équipement, or (Retail)
- **Avant la saison 2 (12.1)** : finir le 1er chapitre de campagne et la suite amani, faire les 5 suites qui donnent des points de talent bonus, puis les 8 donjons Mythique 0 avec le même groupe de même armure ; ne pas s'acharner sur les écus [0fhrcnCfW-A].
- **Ordre de la 1re semaine** : chambre-forte, hebdos à Lune-d'Argent, quête Trovehunter's Bounty, Outil Raids (pièce d'ensemble), Traque Cauchemar, Gouffres généreux palier 8 avec la carte, étincelles d'artisanat (arme d'abord) [dRGjviQEu2g].
- **M+ pour l'équipement** : M0 (butin 292, chaque jour), puis +6 (305, piste héros), au moins un +10 pour un choix mythique en chambre-forte [dRGjviQEu2g].
- **Gouffres** : clés et carte seulement en palier 8 ou plus [-ZSeUYGWF8c] [Ixd8HBGOSOI] ; la carte hebdo en palier 8 donne un objet héroïque 1/6 [Ixd8HBGOSOI].
- **Écus** : monter tous les emplacements au même rythme ; 282 partout = aventurier → vétéran ; 295 = vétéran → champion ; 308 = champion → héros ; convertir le stock après chaque palier [-ZSeUYGWF8c].
- **Ensemble** : en chambre-forte, préférer une pièce héros en tête, épaules, torse, jambes ou gants à passer au Catalyseur [-ZSeUYGWF8c].
- **Traque** : faire quêtes mondiales et événement hebdo dans la zone de sa cible [-ZSeUYGWF8c].
- **Chambre-forte / jets bonus** : prendre souvent le jeton de jet bonus plutôt que l'objet (sauf objet très fort ou bijou précis ; en raid mythique deux boss en semaine 1 peuvent justifier l'objet) ; jets bonus sur les derniers boss, même en héroïque, pour viser les meilleurs bijoux et armes ; le meilleur bijou de soigneur pour le M+ est sur le 1er boss [0fhrcnCfW-A]. La chambre-forte est le choix sûr ; le cœur du Vide permet un tirage sur un boss précis [dRGjviQEu2g]. (Nuance plutôt que contradiction : Kusa privilégie le jeton, The Comeback Kids présente l'objet de chambre-forte comme sûr.) Astuce DK Givre : passer la spécialisation de butin sur Sang avant les jets bonus sur Ula'tek, puis revenir sur Givre après 2 objets [f-cPztz6gVc].
- **Renom** : les objets des 4 réputations Midnight peuvent être repris au niveau saison 2 (bijou vétéran 279) [Ixd8HBGOSOI].
- **Nouvelle île (Coil Isle)** : passer par le voisinage (logement) si le quartier a choisi le bon portail ; un portail s'ouvre ensuite à Lune-d'Argent [Ixd8HBGOSOI].
- **12.1.7** : nouveaux points d'Omnium Folios débloqués par de courtes quêtes de compte : les faire avant la saison 3 [TzSiVKp_7Vo].
- **Préparer un boss** : site Mythic Trap, normal puis héroïque puis mythique, lire tous les rôles [ZZ5_GGoFEGk].

## A5. Bons réflexes généraux (Retail)
- **Survie en M+** [nN28Rxe40_Y] : défensifs pour les superpositions (zone + sort ciblé ou saignement) ; défensif ou potion avant la chute de vie ; ne pas boire la potion quand les dégâts sont finis ; cri de ralliement / recharge de groupe 1-2 s avant le pic ; couper les incantations avant de lancer ses recharges de dégâts ; premier pull ou gros pack : défensif plus libre.
- Ralentissement qui fait mal : le retirer soi-même (Désengagement, Soif du tigre, Bénédiction de liberté, téléportation du Cercle avec Brûlure d'âme) [l6bJ-pcX-h4] ; la téléportation du Démoniste retire aussi un debuff qui compte comme enracinement ou ralentissement [7in67yj-Lzw]. Saignements : peu de dissipations (Bénédiction de protection, Flamme cautérisante), prévoir défensifs et soins [l6bJ-pcX-h4].
- Tank : amener les mêlées sur les lanceurs immobiles, gros monstres vers le milieu ; reculer dans la Pluie guérisseuse plutôt que bouger loin [YMgn4pcvVh8].
- **Apprendre une spé en 5 étapes** : expérimenter (mannequins, leveling), se documenter (Icy Veins, Maxroll, Method, Discord de classe), imiter un très bon joueur (vidéo, Warcraft Logs), intégrer un seul aspect à la fois, se critiquer (Warcraft Recorder, logs, WoWAnalyzer) [UQw46lnKaX4]. Ne pas copier un log atypique ; surinvestir un seul boss (simple pour la rotation, complexe pour le placement) ; macros ciblées et macro de burst, seuil d'exécution 35 % sur les barres, cadres de boss pour les DoT [UQw46lnKaX4].
- **Avant chaque patch** : copier les dossiers Interface et WTF [2p8ovIPPcMg] [DywQSccR3K8] (12.1.7 : des bugs peuvent écraser raccourcis, macros, mode édition).
- **Gestionnaire de recharges** : /cdm pour afficher des buffs précis avec alerte sonore [iI2O02l_tE4] ; placer les sorts clés au centre, annonce par son ou synthèse vocale [HZgCGVy1Y90].

---

# PARTIE B : PTR (patch 12.2 / saison 3 de Midnight)

Tout est provisoire : réglages susceptibles de changer d'après les vidéos elles-mêmes. Rien ici ne vaut pour le Retail actuel.

- **Classement provisoire des ensembles** : très prometteurs DK Sang, Dévoreur, Affliction ; décevants Démonologie, Destruction, Guerrier Protection [pMracDoDXtw].
- **Spés fortes en M+ (premières impressions)** : DK Givre (Porte-mort), Druide farouche (Griffe), Voleur Finesse (Trickster), Paladin Vindicte (Templier), Guerrier Fureur (Témérité en AoE), Moine Marche-vent (Pandashan), Chasseur Survie (bombes), DK Impie (Faucheur d'âme, San'layn) [L_fiCGSU32E].
- **Guerrier Armes** : Dur au mal ne déclenche plus le temps de recharge global, dure 5 s au lieu de 12 : le lancer pile au moment des dégâts [Zb9_H-18Ry8].
- **Guerrier Fureur** : en multicible, le set + Tourbillon amélioré gardent Témérité presque en continu (pas en mono-cible ; nerf probable) [L_fiCGSU32E] ; le Void Blast du set part en cône devant : garder Tourbillon amélioré actif et se placer face aux groupes [j9vmj1WH0Is].
- **Paladin Vindicte** : le Templier fait mieux que le Héraut du soleil [L_fiCGSU32E] (**⚠ Contradiction** avec le Retail actuel, où Héraut est préféré [zCmM6P12vrQ]). Le 4 pièces accélère les longues recharges ; prendre deux bijoux passifs ou retenir les bijoux à activer [pMracDoDXtw] [L_fiCGSU32E].
- **Chasseur Survie** : retour au build bombes, qui remplace Frappe du raptor ; le set renforce le Boomstick et Takedown [L_fiCGSU32E]. Le 2 pièces pousse à prendre le talent qui ramène Takedown à 1 minute et les bonus de Boomstick [pMracDoDXtw].
- **Voleur Finesse** : burst très élevé (Technique secrète), on joue surtout Trickster [L_fiCGSU32E] ; avec le set, la Technique secrète se relance une 2e fois à dégâts réduits et crée un clone du Vide : la placer dans la fenêtre de burst [j9vmj1WH0Is].
- **Voleur Hors-la-loi** : Déluge de lames sans plafond de cibles (dégâts réduits au-delà de 5) ; les hausses de dégâts subis ne comptent que sur la cible principale [Zb9_H-18Ry8].
- **Prêtre Ombre** : Halo part avec Forme du Vide, et un talent raccourcit de 30 s la recharge de Forme du Vide : aligner les bijoux sur ~1 min 30 [Zb9_H-18Ry8].
- **DK Impie** : le set oblige à jouer Faucheur d'âme activement ; San'layn devant le Cavalier selon les logs [L_fiCGSU32E] ; prolonger Soul Reaper avec Scourge Strike et en superposer plusieurs, surtout en exécution [j9vmj1WH0Is].
- **DK Givre** : une des spés fortes, gros burst, bonne endurance ; voie Porte-mort avec Marque de la Faucheuse [L_fiCGSU32E].
- **DK Sang** : set très prometteur [pMracDoDXtw].
- **Chaman Amélioration** : avec Arc Discharge modifié, Tempest réinitialise Fouet de lave, qui inflige 75 % de dégâts en plus et lance une Frappe-tempête à pleine puissance, jusqu'à 2 charges : il revient dans la rotation [Zb9_H-18Ry8] [l6jOeBSv8z4] [k5t1WxEHuMo]. Les 10 charges de Maelström se cumulent au total (deux Éclairs à 5 suffisent) [l6jOeBSv8z4]. Set : avec 2 pièces, Fouet de lave peut déclencher des flammes du Vide ; avec 4 pièces, cela réinitialise Frappe-tempête et Fouet de lave et les augmente de 55 % pendant 8 s [l6jOeBSv8z4]. Le set rend Voltaic Blaze utile en mono-cible ; lancer Voltaic Blaze seulement quand Crash Lightning est déjà en recharge [wsw7WdioLbI]. Totemic : Hot Hand ne part que via Searing Totem (bug), spé nettement derrière Stormbringer [k5t1WxEHuMo] ; pour prendre Fire Nova en Totemic, retirer Converging Storms plutôt que Stormflurry [wsw7WdioLbI].
  - **⚠ Changement par rapport au Retail** : « 10 cumuls d'un coup » et « Fouet de lave en dernier recours » (saison 2) [JtlSV0Yz40s] ne valent plus sur le PTR [l6jOeBSv8z4] [Zb9_H-18Ry8].
  - **⚠ Contradiction** : Totemic « nettement derrière » [k5t1WxEHuMo] mais « pourrait profiter le plus » du set [l6jOeBSv8z4].
- **Chaman Élémentaire** : avec Master of the Elements, alterner Lava Burst et Earthquake pour le 2 pièces ; plus facile en raid qu'en M+ [pMracDoDXtw].
- **Mage Feu** : entretenir Ignite pour stocker des dégâts, que Météore fait exploser [j9vmj1WH0Is].
- **Démoniste Affliction** : set autour de Dark Harvest ; un build mono-cible de raid fait aussi beaucoup de zone en M+ [pMracDoDXtw].
- **Démoniste Démonologie et Destruction** : sets décevants [pMracDoDXtw].
- **Moine Marche-vent** : Pandashan sans Conduit ; pour le 4 pièces, prioriser la réduction de recharge de Rushing Wind Kick et des Poings de fureur [L_fiCGSU32E].
- **Druide Farouche** : Druide de la Griffe plus simple et plus solide que Traqueur sauvage ; très fort en zone, faible en mono-cible [L_fiCGSU32E] ; Balayage et Fureur primordiale touchent 2 cibles de plus (meilleur sur 2-3 cibles) [Zb9_H-18Ry8] ; le set donne une attaque renforcée tous les 225 d'énergie dépensés (hypothèse : talents d'énergie plus forts) [pMracDoDXtw].
- **Chasseur de démons Dévoreur** : en Void Metamorphosis, au moins 3 Collapsing Star, sortir vite, Consume sur la cible pour faire tomber les Star Remnant, recommencer [j9vmj1WH0Is]. Set très prometteur [pMracDoDXtw].

---

# PARTIE C : WoW FOREVER

## C0. Repères de version (Forever)
- Bêta, « patch de la semaine 2 », lancement, ~5 semaines après la sortie : [7_WZZj8Wsk4] [5B0cZzPxGAs] [3Ra1jbFb_8Y] [KY99NAl5c-g] ; bêta niveau 30 : [NxYry1_2ZqA] ; avant le premier raid : [UC7VzjyPxTM].

## C1. Par classe et spécialisation

### Guerrier
**Protection** (niveau 60) [1za8-HwORNs] [VdPGFPboww0] [yTF3PA0EyMg] [ol4GLfQNw-g]
- **Leveling** : 5 Shield Specialization, Improved Revenge, Improved Thunder Clap, Master of Defense, Last Stand ou Improved Bloodrage, Vanguard (Charge en posture défensive), Improved Sunder Armor, Focused Rage, Shield Wall, Bastion, Shield Slam ; puis Fureur : Cruelty, Booming Voice, Piercing Howl, Blood Craze, 1 point coût de Cleave, reste en Enrage [yTF3PA0EyMg]. Variante sans Piercing Howl : Unbridled Wrath, 4 Enrage, 5 Deflection, points vers Anticipation, finir Improved Thunder Clap [VdPGFPboww0].
- **Leveling, autre ordre (partiel)** : 5 Shield Specialization, puis Improved Bloodrage si on peut payer le coût en vie, sinon Improved Revenge d'abord, puis l'autre ; en donjon, Defiance si la menace ne suit pas [jtadUTfgFKM]. Jusqu'à ~29 : Shield Specialization, Improved Bloodrage (2), Improved Revenge, Improved Thunder Clap, Last Stand, Master of Defense, Improved Sunder Armor, Vanguard (vers 25) [ZNI9rdgc3r0]. **⚠ Nuance** : Improved Revenge vient avant Improved Bloodrage chez [yTF3PA0EyMg], après chez [ZNI9rdgc3r0] ; [jtadUTfgFKM] laisse le choix selon la vie.
- **Donjons** : 5 Shield Specialization, 3 Improved Revenge, 2 Improved Thunder Clap, Master Defense, Defiance (en montée plutôt Improved Sunder Armor), Vanguard, Last Stand, 2 Improved Bloodrage, 5 Bastion, Shield Slam ; ailleurs Cruelty, Unbridled Wrath, Enrage, 1 Piercing Howl, 3 Deflection [1za8-HwORNs]. Menace globale qui manque : Defiance ; reprendre vite une cible : Improved Sunder Armor ; en solo, ces points vont à la survie [VdPGFPboww0].
- **JcJ** : arbre proche du PvE avec Anticipation au lieu de Defiance/Improved Sunder ; pas de Vanguard ; 2 Improved Shield Bash, Improved Shield Wall, Concussion Blow, Tactical Mastery, Anger Management ; Armes : Deflection, Improved Rend, Improved Overpower, 1 Improved Charge, Impale ; option Iron Will [1za8-HwORNs]. Autre version : Booming Voice + Piercing Howl, 2 Improved Shield Bash, Blood Craze, 2 Improved Shield Wall [VdPGFPboww0].
- **Équipement JcJ de départ** : ensemble de plaques JcJ (dès 55 ; Intercept -5 s), toucher sur cou, cape, anneaux, arme à distance ; bouclier The Immovable Object (Alterac, exalté) ; arme Dragon's Call, sinon Scale Guard Scimitar [1za8-HwORNs].
- **Rotation JcE** : charger puis Shield Block tout de suite ; Shield Slam à chaque retour, Revenge à chaque activation ; multi : Thunder Clap + Cleave ; temps morts : Sunder Armor, Demoralizing Shout ; rage en trop : Heroic Strike (mono) ou Cleave [1za8-HwORNs]. Charger en posture défensive grâce à Vanguard ; bloquer/esquiver/parer donne 5 de rage [ol4GLfQNw-g].
- **Rotation de leveling par palier** [jtadUTfgFKM] : niveaux 1-15 : Charge avant d'être repéré, Rend (utile si le monstre fuit), Thunder Clap, Heroic Strike, Sunder Armor (deux suffisent) et Demoralizing Shout sur les groupes ; surtout en posture de combat jusqu'à 16. Niveaux 16-39 : Charge, posture défensive, Blood Rage ; Shield Block et Revenge en recharge permanente ; puis Rend, Thunder Clap, Demoralizing Shout, Sunder Armor ; dès 20, Victory Rush après un monstre non gris (10 % de vie) ; avec Vanguard (~25), charger sans quitter la défense. Niveau 40+ : Charge, Blood Rage, Shield Slam et Shield Block ensemble, Revenge ; Thunder Clap à l'expiration sur une cible, dès que prêt sur plusieurs (4 cibles max) ; Sunder Armor et Demoralizing Shout en remplissage.
- **Rotation de leveling après 25** [ZNI9rdgc3r0] : posture défensive, Charge (Vanguard), Shield Block puis Revenge en continu, puis Rend, Thunder Clap, Demoralizing Shout, Sunder Armor selon la rage ; Tab et ennemis devant soi.
- **Rotation JcJ** : Charge + Hamstring (Concussion Blow juste avant Shield Slam en ouverture) ; Shield Slam toutes les 6 s ; si la cible frappe : Defensive Stance, Shield Block, Revenge ; sinon Battle Stance pour Rend (Rend se pose seulement en Battle Stance), Berserker possible ensuite, et Sunder ; Overpower sur esquive, Execute en fin [1za8-HwORNs].
- **Réflexes de leveling** : beaucoup de rage en défense : ne pas repasser en combat pour charger [jtadUTfgFKM] ; avant Vanguard, charger en combat puis passer en défense seulement avec peu de rage [ZNI9rdgc3r0] ; trop de monstres : posture de combat pour Retaliation, retour en défense, puis Last Stand et Shield Wall [jtadUTfgFKM] ; lanceur de sorts : Shield Bash, il doit alors frapper au contact, ce qui réactive Revenge [ZNI9rdgc3r0].
- **Conseils de leveling** [ZNI9rdgc3r0] : arme rapide en tank (rage plus vite), arme lourde en solo ; apprendre le jet et tirer les ennemis un par un avec une arme de jet bon marché ; ne pas payer de respécialisation, garder l'or pour la double spécialisation (50 or) et la monture (100 or).
- **Macros** : changement de posture + technique ; Shield Block + Revenge (hors recharge globale, peut être martelée) [1za8-HwORNs] [yTF3PA0EyMg]. Booming Voice rend Piercing Howl peu cher, sans quitter la posture défensive [yTF3PA0EyMg].
- Impale en Protection : seulement vers 18-20 % de critique [VdPGFPboww0].

**Armes** [CnE4LsUoAZA] [ol4GLfQNw-g]
- **Leveling** : Improved Rend, Deflection, Improved Overpower, puis Anger Management, Deep Wounds, talents Slam ; Fureur : Booming Voice ou Unbridled Wrath, puis Enrage et Blood Craze ; fin : Execute ou Improved Bloodrage. En PvE, Deflection → Improved Heroic Strike.
- **JcJ (partiel)** : socle Mortal Strike, Slam (au moins 1 point Improved Slam) et Spearing Strike ; de préférence (facultatif) 1 point dans Improved Hamstring pour immobiliser ; Booming Voice puis Piercing Howl ; points libres entre Enrage, Iron Will (surtout orc), Blood Craze.
- Réflexe : cible étourdie (Intercept) ou immobilisée (Improved Hamstring) = Slam, attaque auto, Mortal Strike [CnE4LsUoAZA].

**Fureur** [DfejDtsfFsk] [Rk2oYOWVSG8] [BSQRXoCC4No]
- **Ambidextrie, leveling** : tout en Fureur d'abord (main gauche, soins, Enrage), Death Wish, Flurry, Bloodthirst au plus tôt ; 33 à 34 points en Fureur avant les Armes ; Impale quand le critique le justifie [DfejDtsfFsk].
- **Deux mains, leveling** : Unbridled Wrath ou cris, 5 Enrage, Blood Craze ou Execute, Death Wish, Flurry, 1-2 Improved Whirlwind, Bloodthirst, puis Impale (Deflection en solo), Two-Handed Weapon Specialization [DfejDtsfFsk].
- **Deux mains, JcJ (partiel)** : Bloodthirst, Improved Berserker Rage, Improved Intercept, Anger Management, Improved Overpower, Impale, éventuellement Execute. Improved Overpower vaut le coup avec une deux-mains (Deep Wounds, Flurry) [DfejDtsfFsk].
- **Rotation mono-cible, ambidextrie** [Rk2oYOWVSG8] : Battle Shout et Sunder Armor en permanence, Berserker Stance dès que possible ; Whirlwind dès que prêt, puis Bloodthirst ; Overpower sous 50 de rage ; Heroic Strike au-dessus de 65 ; au-dessus de 85 avec un global libre, Hamstring pour ne jamais atteindre 100.
- **Rotation mono-cible, deux mains** [Rk2oYOWVSG8] : Battle Shout et Sunder Armor ; Whirlwind puis Bloodthirst ; si les deux sont en recharge, Overpower déclenché sous 50 de rage puis retour en Berserker ; Hamstring sur les autres globaux pour déclencher Windfury (avant Heroic Strike) ; Heroic Strike seulement pour un vrai surplus ; Victory Rush peut remplacer Hamstring (gratuit).
- **Rotation mono-cible, autre version** [BSQRXoCC4No] : Battle Shout (et Sunder Armor si le groupe l'utilise) ; Execute en priorité sous 20 % ; Bloodthirst dès que prêt ; Whirlwind dès que prêt ; Overpower sous 30 de rage ; Heroic Strike au-delà de ~65 ; Hamstring au-delà de ~85.
- **⚠ Contradiction** : Whirlwind avant Bloodthirst [Rk2oYOWVSG8] ou Bloodthirst avant Whirlwind [BSQRXoCC4No] ; Overpower sous 50 de rage [Rk2oYOWVSG8] ou sous 30 [BSQRXoCC4No].
- **Zone** : Battle Shout et Sunder Armor (sur les deux cibles si elles ont les mêmes PV) ; Whirlwind puis Bloodthirst ; Overpower prudent (sous 30 de rage en ambidextrie, vers 33-35 à deux mains) ; ambidextrie : Cleave au-dessus de 60, presque jamais Hamstring ; deux mains : Cleave le plus souvent possible, Hamstring pour Windfury [Rk2oYOWVSG8]. Autre version : Whirlwind d'abord, Execute sur la cible dangereuse sous 20 %, Bloodthirst, Overpower sous 30, Cleave au-delà de ~60 [BSQRXoCC4No].
- **Exécution** [Rk2oYOWVSG8] : Sunder Armor et Battle Shout gardés ; Whirlwind quand la rage suffit ; dès 1893 de puissance d'attaque, Bloodthirst plutôt qu'un Execute à 30 de rage ; Execute sur tous les autres globaux ; sans rage, Blood Rage, Berserker Rage ou l'autre aptitude de rage.
- **Death Wish et Recklessness** : Death Wish gardé pour les 30-40 dernières secondes (exécution) ; un premier plus tôt si le combat dépasse ~3 min 30 ; bijoux, Mighty Rage Potion et racial pendant Death Wish ; Recklessness seulement pendant Death Wish, avec au moins 15 s restantes [Rk2oYOWVSG8]. Death Wish (+20 % de dégâts, 30 s, 3 min) pour l'exécution ou un gros cleave, avec Recklessness pour le meilleur burst [BSQRXoCC4No].
- **Réflexe** : entrer en combat avec de la rage, Berserker Rage avant les dégâts attendus (ex. onde de zone du boss), Blood Rage (hors global) pour compléter [Rk2oYOWVSG8].

**Tous guerriers** : Frappe héroïque en file d'attente n'aide plus la main gauche (bêta, semaine 2) [7_WZZj8Wsk4] ; addon Overpower Alert pour Overpower et Revenge [SI1PT6SjInM].

### Voleur
**Combat (JcE, pré-raid)** [8DST2L5Xsyc]
- **Talents (partiel)** : Sinister Strike avec arme lourde (Cold Blood pris en Assassinat) ; ou Backstab avec dague (Puncturing Wounds, Hack and Slash) ; ou expérimental Shank + poison (Flashing Steel, Venom).
- **Ouverture** : poisons, camouflage, Ambush (dague) ou Garrote + potion, Sinister Strike/Backstab, Shank, Slice and Dice, Adrenaline Rush + Blade Flurry, Cold Blood + Eviscerate à 4-5 points.
- **Rotation** : Slice and Dice permanent avec peu de points ; Eviscerate à 5 (Sinister) ou 4+ (Backstab) ; Shank dès qu'il est prêt sans déborder ; Adrenaline Rush souvent, Blade Flurry pour une 2e cible prévue ; macro Cold Blood + Eviscerate ; Thistle Tea hors Adrenaline Rush.
- Sans guerrier pour Sunder Armor, poser Expose Armor après accord du groupe.

**Assassinat** [LaX_pfeF_YQ]
- **Talents (partiel)** : critiques, Seal Fate, Vigor, Cold Blood, Envenom, 5 Improved Poisons (option Vile Poisons), en Combat : Puncturing Wounds, Precision, Aggression.
- **Rotation** : Garrote en ouverture, Slice and Dice (1-3 points), Shank, construire en Mutilate, Cold Blood + Eviscerate à 4-5 points, Vanish pour replacer Garrote. Dépenser dès 4 points (un Mutilate critique en donne trop).

**Finesse (JcE)** [u5OVwu1PJ7Q]
- **Talents (partiel)** : version profonde (Premeditation, Ghostly Strike, Hemorrhage, Preparation, Boot Knife, Deathmark, + Precision et prolongation des saignements) ou version Seal Fate jusqu'à Hemorrhage puis Assassinat (assez de critique requis).
- **Ouverture boss** : Premeditation, Garrote, Rupture, Hemorrhage, Slice and Dice, Shank, Ghostly Strike, Ambush, Deathmark, Vanish + Ambush, Preparation, Hemorrhage, Premeditation, 2e Deathmark, Shank.
- **Rotation** : maintenir Garrote (via Ghostly Strike ou Vanish), Slice and Dice (peu de points), Rupture (3+ points) ; Hemorrhage pour le debuff ou contre le débordement ; Shank dès que possible ; 4+ points : Deathmark ou Eviscerate. Cibles qui meurent vite : juste Ambush + Eviscerate.

**Stats (Combat et Assassinat)** : ~8 % toucher, 6,5 % expertise, 308 de compétence d'arme, puis agilité, critique, hâte ; 17 % toucher des sorts seulement pour un build poison très équipé [8DST2L5Xsyc] [LaX_pfeF_YQ].

**Poisons** : Instant en main droite, Deadly en main gauche ; utilitaires (Crippling, Mind-numbing, Wound) seulement si personne d'autre ne les apporte [LaX_pfeF_YQ] [u5OVwu1PJ7Q]. **⚠ Nuance** : pour le Combat, Instant avec le build Sinister Strike et Deadly avec les dagues [8DST2L5Xsyc].

**Utilitaires et leveling** [oK4-5hISXEc] : quête des poisons au niveau 20 (Horde : 22 conseillé), outils de voleur, crochetage 70-80, une dague ; Alliance : Mathias Shaw à Hurlevent puis tour de Klaven (Marche de l'Ouest) ; Horde : Orgrimmar puis tour de la KapitalRisk ; retirer Touch of Zanzil ensuite. Crochetage : 1-100 Alther's Mill (A) ou bateau pirate au sud de Cabestan (H) ; de 100 à 125-150, Zoram Strand (Orneval) ; puis, jusqu'à ce que les coffres passent au vert, Bluegill Marsh aux Paluns (A) ou Windshear Crag aux Serres-Rocheuses (H) ; ensuite forteresse d'Angor (Terres ingrates) ; 200-250 Slag Pit (Gorge des Vents brûlants) ; au-delà Shadowforge (Rochenoire) ou Tyr's Hand. Garder poudre éclipsante et poudre aveuglante ; Thistle Tea quand l'énergie est vide ; Crippling Poison contre les fuyards ; vol à la tire (Monastère écarlate, Profondeurs de Rochenoire).
- Points de combo : ils restent sur la cible d'origine quand on va interrompre une autre cible [ol4GLfQNw-g].
- Le sac 16 places de quête réduit le camouflage de 2 : à éviter sur Voleur [lbgSM4Gr3Rk].

### Mage
**Givre (premier raid, partiel)** [F_AIX2o4AIQ] : toucher au maximum ; Frostbolt, Ice Shards, Ice Lance, Frost Channeling, Arctic Reach, Improved Cone of Cold, Shatter, 1 Frost Warding, Ice Barrier ; compléter en Arcane pour Missile Barrage. Rotation : Ice Barrier maintenu, Frostbolt, sur Fingers of Frost Frostbolt puis Ice Lance, puis procs de Missile Barrage. Consommables : huile de sorcier, Flask of Supreme Power, Elixir of the Mongoose, Greater Arcane Elixir, Mageblood Potion, élixir de robustesse, grandes potions de mana.
**Arcanes** : vraie rotation Arcane Blast, puis Arcane Missiles gratuit et rapide sur Missile Barrage ; surveiller le coût croissant d'Arcane Blast [ol4GLfQNw-g]. Les sorts de rang 1 en rafale ne déclenchent plus les procs (bêta, semaine 2) [7_WZZj8Wsk4]. Leveling et JcJ Arcanes : voir version incertaine (partie D).

### Chaman
**Amélioration** [vkkGWN7mI_0] [ol4GLfQNw-g] [8OIXg6TMrQc]
- **Leveling** : 5 Tidal Focus d'abord (toucher), Thundering Strikes, Mental Dexterity, intelligence, Shamanistic Focus, Elemental Weapons, 1 Anticipation, Stormstrike ; si mana : Mindfulness, Improved Reincarnation, Water Shield ; Improved Ghost Wolf ; Flurry, puis Spirit Weapons, Improved Stormstrike et Mental Quickness ; ensuite soit Maelstrom + Rage of the Farseer, soit Élémentaire (Concussion, Elemental Devastation, Call of Flame, Elemental Focus) avec le reste en Flurry.
- **PvE 60** : Thundering Strikes, Mental Dexterity, intelligence, Shamanistic Focus, Elemental Weapons, Stormstrike, Flurry, Improved Stormstrike, Mental Quickness ; Élémentaire : Concussion, Elemental Devastation, Call of Flame, Elemental Focus, Convection ; Trial by Fire ; Mindfulness ; sans assez de toucher, Tidal Focus à la place de Trial by Fire et d'une partie de Call of Flame/Convection.
- **JcJ « bagarreur »** (contre mêlées) : Thundering Strikes, Guardian Totems, Shamanistic Focus, Elemental Weapons, Anticipation, Stormstrike, Improved Ghost Wolf, Toughness, Flurry ; Restauration : Tidal Focus, Mindfulness, Improved Reincarnation, Water Shield ; 5 points libres selon la durée des combats.
- **JcJ kite aux chocs** (partiel, non testé) : Concussion, Reverberation, Elemental Focus, Elemental Warding ou Elemental Devastation, 1 Call of Flame, immobilisation du Totem de lien terrestre, Earth's Grasp, Stormstrike, Improved Ghost Wolf, Flurry, Mental Quickness.
- **Plan** : deux mains sans talent requis ; Storm Strike sans 60 s de recharge ; cumuler Maelstrom Weapon jusqu'à un Lightning Bolt instantané ; Rage of the Farseer (+30 % vitesse d'attaque, 25 s, 3 min) pour le burst [ol4GLfQNw-g].
- **Arme** : chaîne « Appel de l'air » dès le niveau 30 (formateur à Forgeforge ou Orgrimmar ; Hautes-terres d'Arathi / Mille pointes ; Charlga Trancheflanc au Kraal de Tranchebauge ; composants de totem à 40 ; vagues d'élémentaires en groupe ; fin aux montagnes d'Alterac). En Amélioration, prendre Rage of the Storm (+10 % Frappe-tempête) [8OIXg6TMrQc].
- Horde : monter avec des masses à deux mains (Cavernes des Lamentations, excavation des Paluns, quête de chaman vers 36-37, prison d'Alcaz) ; Stormstrike va bien avec Arme Furie-des-vents [vkkGWN7mI_0].

**Restauration** [GeRcRnu7LzA] [pEItWKQMcgw]
- **Talents (partiel)** : 41 points en Restauration, le reste en Amélioration, aucun en Élémentaire ; nœuds clés en route : renfort de Healing Wave, Mindfulness, Nature's Swiftness, Mana Tide Totem, Riptide ; en montée, soigner les donjons en spé de dégâts avant les talents clés, puis double spécialisation [GeRcRnu7LzA]. Leveling 41/10 (Amélioration) : Tidal Focus, Mindfulness et Water Shield tôt, puis Restorative Totems (Healing Stream Totem) et Ancestral Healing ; pour monter seul, Amélioration est meilleure [pEItWKQMcgw].
- **Soin en groupe (60)** [GeRcRnu7LzA] : avant le pull, Water Shield, totems de soutien, à portée du tank ; tank : Riptide puis Healing Wave par défaut, Lesser Healing Wave seulement si l'incantation longue arrive trop tard ; dégâts de groupe : Riptide sur une cible puis Chain Heal sur elle si les blessés sont proches ; urgence : Nature's Swiftness + Healing Wave ; Mana Tide Totem avant que le groupe soit à sec ; Earth Shock pour interrompre, Purge pour les buffs ennemis.
- **Soin en donjon (leveling)** [pEItWKQMcgw] : Flametongue Weapon et Lightning Shield ou Water Shield ; Strength of Earth, Windfury, Searing Totem ; Riptide puis Healing Wave ; Lesser Healing Wave en urgence ; Chain Heal sur plusieurs blessés.
- **Mana** : la plupart des problèmes viennent d'incantations trop nombreuses : ne pas soigner sans arrêt, boire entre les packs, rafraîchir Water Shield au calme [GeRcRnu7LzA] ; rangs de soin plus bas, laisser passer les 5 s sans dépense, ne pas reposer tous les totems à chaque pack [pEItWKQMcgw]. **⚠ Contradiction** : « le déclassement de rang pour économiser le mana ne paie plus » [5B0cZzPxGAs] (voir C5).
- **Stats en montée** [GeRcRnu7LzA] : bonus de soins, intelligence et esprit ; comparer les armes sur les soins et le mana, pas sur leur DPS.
- **Macro** [GeRcRnu7LzA] : arrêter l'incantation puis Earth Shock rang 1 pour interrompre (annuler un soin vital peut tuer un allié).
- **Solo** [pEItWKQMcgw] : tirer avec Lightning Bolt, Searing Totem ; Frost Shock pour la distance, Earth Shock pour interrompre ; plusieurs ennemis : Earthbind Totem, Stoneclaw, Grounding contre les sorts ; limiter Fire Nova et Magma Totem (mana).

### Druide
- **Équilibre** : Wrath pour cumuler la réduction d'incantation de Starfire (Eclipse), puis Starfire rapides, DoT dont Insect Swarm, racines sur les ennemis qui approchent [ol4GLfQNw-g]. La mana s'épuise vite : Moonglow et Natural Shapeshifter ; Moonfire et Insect Swarm centraux ; critique fort ; Moonkin Form tard, montée lente (bêta) [UsH9BKBxAEc]. Pas d'arbre de talents complet.
- **Farouche, leveling (nom de version non dit dans la vidéo)** [gCUaNBFCmWs] : talents : Ferocity au maximum ; Feral Instinct et Feral Swiftness au maximum ; Feral Charge ; Savage Fury puis Shredding Attacks ; Lacerate, Predatory Strikes et Sharpened Claws ; Heart of the Wild au maximum ; Restauration : Natural Shapeshifter, puis Naturalist, Subtlety et Omen of Clarity. Rotation félin : Rake si la cible vit au moins 6 s ; 5 points puis Rip si la cible dure ; Shred dans le dos, sinon Claw ; Clearcasting sur Shred (ou Claw) ; cible presque morte avec plus de 3 points : Ferocious Bite ; groupe d'ennemis : Swipe, forme d'ours pour encaisser. Leveling : éviter les changements de forme inutiles (mana), Prowl pour contourner, apprendre tôt à tanker pour trouver des groupes.
- Auras Équilibre et farouche valables pour tout le raid : un seul de chaque [3Ra1jbFb_8Y] [5QFReRKcQb4].
- Ne pas acheter la monture à 40 % : forme de voyage 40 % (+ racial tauren) [klpqxavG7PM].

### Paladin
- **Protection** : bloquer rend du mana ; Seal of Fury (absorptions, mana rendu, provocation au jugement) ; Swift Judgment pour provoquer deux fois ; Templar's Bulwark (absorption 100 % de la vie, 8 s) pour les pulls dangereux [ol4GLfQNw-g].
- **Vindicte** : Twist of Light, alterner les sceaux (Seal of Command / Seal of Righteousness) pour garder un écho de l'ancien [ol4GLfQNw-g].
- Formation de monture gratuite (quête) [c82NazjzRRQ].

### Démoniste
- **Démonologie (raid, 2/31/18)** [4BPY1PHuspE] : Affliction (2) Improved Corruption ; Démonologie (31) Unholy Power, Demonic Energies, Demonic Sacrifice, amélioration de la succube, Master Summoner, puis Demonic Brand, Decimation, Soul Link, Master Demonologist et Demonic Pact ; Destruction (18) Bane, Improved Shadow Bolt, Ruin, Agonizing Flames. Avant le combat : invoquer le diablotin, le sacrifier, invoquer la succube (Demonic Pact garde le bonus d'ombre), Demon Armor, Soul Link. Rotation : Bane of Doom si la cible vit encore une minute, sinon Bane of Agony, plus la malédiction assignée ; Searing Pain quand Demonic Brand n'est plus sur la cible (pas avant) ; Immolate et Corruption entretenus ; Shadow Bolt pour le reste, Life Tap pour le mana ; deux cibles : Corruption et Immolate sur la seconde ; trois ou plus : Hellfire ou Rain of Fire ; garder la marque sur la cible de la succube et la succube vivante au contact. Stats (boss de raid) : toucher jusqu'à 17 % (profite aussi aux démons), puis puissance des sorts, critique, hâte, intelligence.
- **Démonologie, autre exemple (partiel)** : Demonic Pact ; sacrifier un démon (ex. succube) et en invoquer un autre (ex. marcheur du Vide) en gardant le bonus ; avec Demonic Brand, Searing Pain [ol4GLfQNw-g].
- **Affliction, leveling en drain tanking (bêta, niveau 30, partiel)** [NxYry1_2ZqA] : Improved Corruption 5 (Corruption instantanée), Suppression 5 (toucher des sorts, menace), Improved Life Tap 2, Improved Drains, Fell Concentration et Soul Siphon 3 chacun, Improved Bane of Agony 2, Grim Reach (portée) et Siphon Life ; au-delà de 30 (non testé) : Wreck, 5 Shadow Mastery, puis Démonologie. Rotation : Bane of Agony, Corruption, Curse of Elements au besoin, Drain Life pour frapper et se soigner, Siphon Life seulement sur un ennemi qui vit assez ; plusieurs ennemis : propager les effets, Fear sur l'un, drainer un autre (jusqu'à 3) ; Life Tap pour enchaîner sans boire. Avant Fear, vérifier les alentours (un fuyard ramène des renforts). Démon : marcheur du Vide (menace, bouclier d'urgence avec Sacrifice) ou succube (plus de dégâts si on encaisse). Équipement : dégâts des sorts et esprit (renforce Life Tap dans cette version).
- Formation de monture gratuite (quête) [c82NazjzRRQ].

### Chasseur
**Leveling (talents, partiels)** [iWfQci7IQpc]
- **Maîtrise des bêtes** (conseillée pour monter) : Endurance Training, Deadly Aspects (Improved Aspect of the Monkey seulement si le familier meurt), 2 points Aspect of the Cheetah vers 18-19, Bestial Swiftness au 20, 4 Unleashed Fury, Ferocity, 5 Frenzy, Intimidation, Spirit Bond, jusqu'à Bestial Wrath.
- **Précision** (Aimed Shot au niveau 20) : Lethal Attacks, Careful Aim (surtout avec de l'Intelligence), Rapid Killing, Efficiency ou Improved Stings, Trueshot Aura, 4 Mortal Shots, Rapid Recuperation, 1 point dans Distracting Shot, Scatter Shot, dernier point de Mortal Shots ; vers 33, Deadly Aspects en Maîtrise des bêtes.
- **Survie** (devenue une spé de mêlée ; Wyvern Sting a disparu) : Deflection, Savage Strikes, Entrapment (bloque un groupe 3 s), Deterrence, Surefooted, Improved Wing Clip puis Counterattack seulement si vous tankez, la nouvelle frappe à +30 % de vitesse dès que possible, Resourcefulness, Expose Prey, Lightning Reflexes, Lacerating Strikes avec Mongoose Bite.
- **Réflexes** : touche pour l'attaque du familier, vérifier qu'il connaît Growl, l'envoyer avant de tirer ; mana : pas de Serpent Sting sur une cible qui meurt, pas de spam d'Arcane Shot, profiter des 5 s sans incanter [iWfQci7IQpc].

**Survie (niveau 60)** [ZCjATeXcxtQ] [UC7VzjyPxTM]
- **Talents fin de jeu (partiel)** [ZCjATeXcxtQ] : 33 Survie, 10 Précision, 7 Maîtrise des bêtes ; d'abord profondément en Survie, puis Maîtrise des bêtes pour le familier, puis Précision (Careful Aim, qui valorise l'intelligence) ; spé complète seulement après 40.
- **Talents avant le premier raid (partiels)** [UC7VzjyPxTM] : raid : 31 Survie (sans le talent de piège), puis Précision : Lone Wolf, Trueshot Aura, Mortal Shots ; pur corps à corps : 25 Survie, 10 Précision sans Lone Wolf, reste en Maîtrise des bêtes (dégâts du familier puis Summon Hawk, lançable au contact) ; donjon AoE : 26 Précision (dégâts à distance, talent de mana, Barrage pour Multi-Shot et Volley) et 25 Survie (pièges améliorés).
- **⚠ Nuance** : répartition 33/10/7 [ZCjATeXcxtQ] contre 31 Survie + Précision pour le raid [UC7VzjyPxTM].
- **Rotation simple** [ZCjATeXcxtQ] : Hunter's Mark et familier envoyé en même temps ; Arcane Shot en courant vers la cible ; Immolation Trap ; Mongoose Bite dès qu'il se déclenche ; Raptor Strike et l'autre attaque de mêlée dès que prêtes ; répéter. Plusieurs cibles / donjon : Multi-Shot en approche, Explosive Trap à la place d'Immolation Trap, reprendre de la distance quand Multi-Shot revient ; en donjon, Growl désactivé, laisser le tank prendre la menace avant Multi-Shot et Explosive Trap ; Immolation Trap pour les boss.
- **Tissage (raid, mono-cible)** [UC7VzjyPxTM] : de base : Hunter's Mark, Aspect of the Hawk ; recharges puis Aimed Shot (lançable avant le pull), Serpent Sting, Arcane Shot ; attendre le tir automatique puis courir au contact ; Raptor Strike, Strider Kick, Mongoose Bite si proc, Immolation Trap ; revenir à distance. Le tissage vaut 15 à 20 % de plus que le pur corps à corps, et le tissage de base n'est qu'environ 2 % sous le tissage avancé. Avancé : un seul sort à distance puis un tir automatique, au contact un seul sort de mêlée puis une attaque automatique, Multi-Shot au lieu d'Aimed Shot, jamais deux sorts de suite. Dès que le tir automatique part, aller au contact ; en mêlée, Wing Clip pour patienter.
- **Pur corps à corps** [UC7VzjyPxTM] : Hunter's Mark, Serpent Sting et Arcane Shot en approche, Aspect of the Beast ; Raptor Strike à chaque recharge (hors global) ; Serpent Sting s'il manque (vitesse de Strider Kick pour sortir) ; Immolation Trap, Mongoose Bite sur proc, Strider Kick, Summon Hawk ; Wing Clip pour combler.
- **AoE en donjon 60** [UC7VzjyPxTM] : Hunter's Mark sur la cible la plus forte ; Multi-Shot (sauf mana) ; Explosive Trap dès deux ennemis ; Volley ; Feign Death pour la menace puis Volley ; Explosive Trap à chaque recharge.
- **Réflexes** [ZCjATeXcxtQ] : tir automatique = immobile ~0,5 s : bouger pendant sa recharge, s'arrêter au tir, intercaler la mêlée (compteur séparé) ; zone morte : les tirs ne partent pas à moins de 8 yards et la mêlée porte à 5 : ne pas rester entre les deux ; félin conseillé pour les dégâts, familier en passif en groupe ; améliorer d'abord l'arme à distance et l'arme principale.
- **Tous chasseurs** : zone morte toujours présente : surveiller la distance, envoyer le familier, Feindre la mort [ol4GLfQNw-g]. Nourrir le familier : sur la bêta, sa satisfaction ne baissait pas ; depuis le patch de la semaine 2, elle baisse [7_WZZj8Wsk4]. Race : nain (toucher) [dQIL2QyMIh4] ou orc [cym48aVpt9U].

### Prêtre
**Sacré / Discipline JcJ, champs de bataille (niveau 60 ; version Forever déduite du contenu, partiel)** [7ZVXIQuNOHM]
- **Build (un seul build sur les deux arbres)** : arbre Discipline : Twin Disciplines, Silent Resolve, Martyrdom, un point de moins en Mental Agility pour Soul Warding ; arbre Sacré : Improved Renew, 4/5 en critique, Divine Fury, Holy Nova, Improved Healing, 4/5 Spiritual Guidance, Spiritual Healing, Prayer of Mending (jugé plus fort que Penance). Variante : Penance à la place de Prayer of Mending.
- **Plan** : Prayer of Mending à chaque recharge, relancé par Lesser Heal ou Holy Nova rang 1 ; en variante, Penance à chaque recharge ; Renew entretenu ; boucliers en avance ou contre la réduction de soins ; Flash Heal en urgence ; rester derrière son groupe, ne pas s'avancer pour fear.
- **Équipement** : enchantements d'endurance (1 point = 15 PV) ; baguette rapide pour les totems et les fins de vie.

**Ombre, PvE (niveau 60)** [NZ2YxhEi4wM]
- **Mono-cible** : Fade avant le combat si la menace pose problème ; Mind Blast précasté ; Shadow Word: Pain, Devouring Plague, puis Shadow Word: Death ; Vampiric Embrace si le groupe a besoin de soins, puis Mind Blast et un Mind Flay complet ; ensuite Shadow Word: Pain puis Devouring Plague entretenus, Mind Blast et Shadow Word: Death dès que prêts, Mind Flay en remplissage.
- **Plusieurs cibles** : ouvrir comme en mono sur la cible principale ; Shadow Word: Pain seulement sur les cibles qui vivront assez (sinon manque de mana) ; Devouring Plague sur la cible principale ; avec Devouring Contagion, Devouring Plague sur un ennemi à peu de vie pour favoriser la propagation.
- **Réflexes** : avec Improved Mind Flay, les dégâts montent pendant la canalisation : ne pas la commencer si on doit l'interrompre ; longs combats : choisir ses cibles de Shadow Word: Pain ; avec Spirit Tap, Vampiric Embrace sur un ennemi à peu de vie pour récupérer du mana.

**Ombre, leveling (partiel)** [JqCJSN4oAyo] : monter en Ombre en finissant à la baguette pour économiser le mana avant 40 ; au niveau 40, respécialiser en retirant les points du talent de baguette (Wand Specialization) et prendre Shadowform (coût en mana des sorts d'Ombre -50 %, plus de dégâts et de résistance) ; Power Word: Shield, Devouring Plague et Vampiric Embrace pour survivre. En donjon, peu de burst de zone (dégâts de zone par dots), mais Vampiric Embrace, dissipations, Fear Ward et Mind Soothe restent utiles ; pour un soin direct, sortir de Shadowform puis y revenir.

### Races (avis des streamers, équilibrage mouvant)
- JcJ : gnome et nain très hauts (Alliance), tauren et orc (Horde) [1DnzFpJjlDk] ; humain, mort-vivant et gnome très bien notés, Skyborne faible, troll peu utile hors Prêtre et Mage [cym48aVpt9U].
- **⚠ Contradiction** : mort-vivant « nettement affaibli » [1DnzFpJjlDk] contre « très bien noté en JcJ » [cym48aVpt9U].
- JcE : Skyborne (nom incertain : « Skyborne » / « Skyborn »), humain, gnome, actif de l'orc ; elfe de la nuit pour les combats courts [cym48aVpt9U].
- Par classe : Guerrier Skyborn (JcE, hâte) ou gnome (JcJ) ; Chasseur nain ; Voleur et Mage gnome ; Paladin nain ; Guerrier Horde troll ; Chaman orc [dQIL2QyMIh4] ou troll/orc [cym48aVpt9U] ; Druide tauren (Choc martial) ou Skyborn (JcE) [dQIL2QyMIh4] ; Tauren surtout pour druide ou tank [cym48aVpt9U] [1DnzFpJjlDk] ; Druide Équilibre elfe de la nuit (Elune's Light : +10 % critique 15 s / 3 min) [UsH9BKBxAEc].

## C2. Contres en JcJ (Forever)
- **Mage** (guerrier) : à la charge, Improved Shield Bash tout de suite, avant Hamstring : il ne peut pas Blink [1za8-HwORNs] [VdPGFPboww0].
- **Chasseur** : pas en terrain découvert ; l'amener dans un bâtiment, casser la ligne de vue, coller pour la zone morte, surveiller familier et pièges ; en druide, contourner camouflé vers le porteur de drapeau [hTtDhXRuDY8]. Les immobilisations du piège de givre ont des rendements décroissants (bêta) [5B0cZzPxGAs].
- **Voleur** (chaman) : après Coup bas + Aiguillon perfide, Totem de lien terrestre, s'éloigner, se soigner (~5 s) [vkkGWN7mI_0].
- **Ennemi monté** (guerrier Armes) : Spearing Strike le fait descendre ; bonus contre géants et draconides [ol4GLfQNw-g].
- **Compos à étourdissements** : l'orc (-20 % durée) [1DnzFpJjlDk].
- **Raciaux défensifs** [1DnzFpJjlDk] : Camouflage dans l'ombre (elfe de la nuit) avant la fin d'une incantation adverse ; Forme de pierre (nain) contre saignements, poisons, maladies (-10 % physique) ; Maître de l'évasion (gnome) contre ralentissements/immobilisations ; Volonté de survie (humain) déclenche la recharge globale ; Volonté des Réprouvés pour peur/charme/sommeil, sans immunité après ; Choc martial (tauren, 2 s, utilisable en forme).
- **Purge** : empiler des buffs de parchemins par macro pour protéger un buff important [3Ra1jbFb_8Y].
- **Champs de bataille** : jouer groupé, protéger les soigneurs, concentrer une cible ; aller chercher et annoncer le porteur [hTtDhXRuDY8]. Goulet des Chanteguerres sans chrono (3 drapeaux, pas de malus) : porteur solide, défense possible près de son cimetière à l'étage [hTtDhXRuDY8]. S'inscrire en haut de sa tranche de niveau [hTtDhXRuDY8].
- **Mage Arcane/Feu « canon de verre »** : voir version incertaine (partie D).

## C3. Donjons et raids (Forever)
- Aucun plan de boss ou de donjon. Seulement : composition de raid (un seul porteur de Moonkin Aura, Leader of the Pack, Trueshot Aura, Windfury) [5QFReRKcQb4] [3Ra1jbFb_8Y] ; consommables (voir C5) ; voleur : Expose Armor sans guerrier [8DST2L5Xsyc] ; rotations de groupe par spé (Chasseur Survie, Chaman Restauration, Prêtre Ombre, Démoniste Démonologie) : voir C1.

## C4. Progression, leveling, métiers, or (Forever)
- **Donjons pendant le leveling** : prendre toutes les quêtes avant d'entrer, faire chaque donjon une fois, puis passer au suivant ou aux quêtes (l'XP des monstres de donjon baisse, celle des quêtes de donjon monte ; le boost en boucle rend moins) [O9ewGQehlbk] [kaRBHCBYNNw] [klpqxavG7PM]. Quêtes partageables à distance [klpqxavG7PM].
- **En groupe** : plus rentable qu'en solo [LmBoZipAj98] ; boucle de farm à 5 (triple Mage, Chaman, tank Paladin) avec changement de layer par invitation (il faut être dans la zone) [LmBoZipAj98].
- **Nourriture** : garder un buff de nourriture : +5 % d'expérience sur les monstres, la cuisine est très rentable [pEItWKQMcgw].
- **Nouvelle zone (niveaux 30-45)** : bateau depuis le port le plus à l'est de Tanaris ; finir les quêtes débloque son arène à boss [kaRBHCBYNNw].
- **Démarrer** : un métier de récolte dès la zone de départ, un personnage banque niveau 1 en capitale (courrier gardé 30 jours), faire tous les donjons une fois ; les premiers raids arrivent ~1 mois après la sortie [klpqxavG7PM].
- **Points d'héritage (saison 1, partiel)** : 1 point par personnage à 25, 45 et 60 ; métiers d'artisanat à 150, 225, 300 ; une fois par compte ; 16 points maximum ; bonus récolte +100 %, repos +20 %, récupération après chaque kill, +10 % honneur ; réinitialisation 10 po [klpqxavG7PM]. Avec 5 points ou moins, prendre Gourmet (Well Fed dure 30 min) ; au-delà, viser Talented, qui demande 5 points dans Well Rested [gCUaNBFCmWs] (nom de version non dit dans cette vidéo).
- **Double spécialisation** : 50 or [ZNI9rdgc3r0].
- **Métiers (annonces avant lancement)** : minage +5 % vie (tanks), dépeçage +5 % dégâts contre bêtes et draconides, forge réparation totale sur recharge, couture plus de tissu [O9ewGQehlbk]. Addon Master Craft pour fabriquer ce qui rapporte [SI1PT6SjInM].
- **Montures** : 100 po (avant réductions) pour la monte à 60 % au 40, première monture raciale offerte ; 1000 po pour la monte à 100 % au 60 ; ~200 po de plus pour une épique ; monture d'une autre race = exalté + 100 po [c82NazjzRRQ]. Garder l'or pour la monture (100 or) plutôt que payer des respécialisations [ZNI9rdgc3r0]. (Montant à 900 po cité dans une vidéo de version incertaine : voir partie D.)
- **Honneur et réputation** (~5 semaines après la sortie) : Bassin d'Arathi ~1000 honneur en 15-20 min contre ~300 pour une heure au Goulet ; réputation bien plus rapide en Alterac (Exalté en 1-2 jours) [KY99NAl5c-g]. Attendre ~59 et s'équiper avant de viser le classement d'honneur [ZCMvNhcHB30].
- **Quêtes utiles** : sac 16 places dès 55 (Tanaris Lands End, plateforme pétrolière (la potion reçue avant aide à y aller), Long-Guet, Steppes ardentes) [lbgSM4Gr3Rk].
- **Serveur** : règles JcJ = marqué d'office en zone contestée, une seule faction ; règles normales = /pvp à volonté [klpqxavG7PM].
- **Choisir son personnage** : profil (compétitif ou non, temps, meneur ou soutien), rôle, plaisir du leveling 1-60, rythme et ressources, puis ambiance [5REUWjSUmU4]. Ne pas choisir sur des clips de duels [3Ra1jbFb_8Y].
- **Lancement** : se connecter vers 5-6 h le lendemain plutôt qu'à minuit [1qCO62Ys2eg].

## C5. Bons réflexes généraux (Forever)
- Ne pas copier un ancien build Classic : préparer l'arbre dans l'addon Talents Forever [jDJvJsy_o4Q].
- Addons : Glowing Bars (buffs manquants, anciens rangs), What's Training (sorts et coûts par niveau), Dungeon Journal (quêtes et butin) [jDJvJsy_o4Q] ; Battleground Enemies Fixed, Capping, Forever PvP Gear [SI1PT6SjInM].
- Lanceurs de sorts : le déclassement de rang pour économiser le mana ne paie plus [5B0cZzPxGAs] ; le spam de rang 1 ne déclenche plus les procs [7_WZZj8Wsk4]. **⚠ Contradiction** : un guide Chaman Restauration conseille encore des rangs de soin plus bas pour économiser le mana [pEItWKQMcgw].
- Consommables de raid : un flacon se cumule avec des élixirs (pas de séparation combat/gardien), une seule nourriture ; runes (Démoniaque et Noire) séparées des potions de mana et de vie ; vérifier les doublons avec les buffs de classe (intelligence du mage) ; élixir de mana/5 s utile sans paladin [DywQSccR3K8].

## C6. Builds par spécialisation (Forever)
- **Guerrier** : Protection (leveling, donjon, JcJ + rotations), Armes (leveling, JcJ ; pas de rotation), Fureur (leveling, JcJ + rotations mono, zone, exécution).
- **Voleur** : Combat, Assassinat, Finesse : talents partiels + rotations ; stats communes.
- **Mage** : Givre (premier raid, complet) ; Arcanes : plan seulement (build en version incertaine) ; Feu : rien hors version incertaine.
- **Chaman** : Amélioration (talents + plan) ; Restauration (talents partiels, rotation, stats) ; Élémentaire : rien.
- **Druide** : Farouche (talents de leveling + rotation) ; Équilibre (plan sans build) ; Gardien, Restauration : rien.
- **Paladin** : Protection et Vindicte : conseils sans build ; Sacré : rien.
- **Démoniste** : Démonologie (talents, rotation, stats) ; Affliction (leveling niveau 30) ; Destruction : rien.
- **Chasseur** : builds de leveling (Maîtrise des bêtes, Précision, Survie) ; Survie niveau 60 (talents partiels, rotations) ; Maîtrise des bêtes et Précision : pas de build 60.
- **Prêtre** : Sacré/Discipline JcJ (build + plan, version déduite) ; Ombre (rotation PvE, leveling partiel) ; Ombre JcJ seulement en version incertaine [WMH1IQ5XyAc].
- Aucun plan de donjon ou de raid sur Forever.

---

# PARTIE D : VERSION INCERTAINE (probablement Forever, non dit)

- **Mage Arcanes, leveling (état au niveau 21, partiel)** [rvnpMOoTMWI] : 5 Improved Channeling, 2 Missile Barrage, 3 Arcane Concentration, Arcane Blast, Arcane Subtlety (1 puis 2 points), finir Arcane Concentration, puis Arcane Wrath, puis portée et Improved Counterspell, Arcane Meditation, Présence spirituelle. Rotation : Déflagration des arcanes (2 charges max), Projectiles sur Missile Barrage tout de suite, baguette pour finir. Monstre dangereux : Éclair de givre, Déflagration, proc Missile Barrage s'il se déclenche, Déflagration, Nova de givre et distance, Projectiles.
- **Mage Arcane/Feu JcJ « canon de verre » (partiel)** [hQqGnMic3zI] : Arcane Blast, Missile Barrage, Presence of Mind + Arcane Power, Improved Counterspell ; Feu : Incineration, Flame Throwing, Ignite, Improved Fire Blast (jusqu'à 41 m), Impact au fil du toucher ; pas d'Ice Block ni d'Ice Barrier. Plan : rester derrière le groupe, Fire Blast à chaque recharge (accélère Pyroblast), Pyroblast accéléré, reculer si on fonce sur vous. Interrompu en Feu : continuer en Arcane.
- **Prêtre Ombre JcJ, champs de bataille (« Forever probable, niveau 60 d'après la vidéo », talents seulement)** [WMH1IQ5XyAc] : arbre Ombre : Shadow Focus (toucher), Blackout, Shadow Word: Pain prolongé, Shadow Reach, Improved Psychic Scream, Improved Mind Flay, Shadow Weaving, Vampiric Embrace, Silence, Devouring Contagion, Darkness, Shadowform. Arbre Discipline « solide » : Twin Disciplines, Silent Resolve, Martyrdom, Mental Agility plutôt que Meditation (peu d'Esprit sur l'équipement JcJ), Improved Power Word: Shield, Improved Inner Fire, dernier point en Soul Warding plutôt qu'Inner Focus. But : rester longtemps en Shadowform. Pas de rotation.
- **Mage, burst en monde ouvert** : cumuler Arcane Power (+30 %), Eureka et l'intelligence avant de frapper [6lztfauSJgc].
- **Quête de classe Chaman (50+)** : ruines des montagnes d'Alterac ; acheter les éléments à l'hôtel des ventes (~2 po) ; œil et griffe dans les Maleterres de l'ouest ; au Temple englouti, après deux boss, six mini-boss trolls (2 plumes ambre, 2 bleues, 2 vertes) ; donne mains, bijou et bâton [3v2BRIGkm8g].
- **Or** : prendre la récompense de quête qui se vend le plus (50 pa à 2 po d'écart) ; n'acheter que les sorts utiles, revendre tissu et verts, l'or rentre vite vers 37-40 [CU_nJrTm85o] ; donjons + revente, minage et pêche, vendre les matériaux demandés (essences), éviter enchantements et réinitialisations [cfB7uh1Jc7o] ; garder les minerais pour plus tard ; Dépeçage dès le départ (Ingénierie trop chère au début) ; pêche à 150 puis coffres à la Baie-du-Butin (astuce non vérifiée) [yNa_7B3bQko].
- **Monture** : prévoir 900 po pour l'entraînement et la monture épique [cfB7uh1Jc7o]. (Écart avec ~1200 po en Forever [c82NazjzRRQ], partie C4.)

---

## Noms incertains ou orthographes variables
- « Tailbound » (mode), « Witch », « Slayer » (classes du mode) [plwFKQ1rBWw].
- « Liadrin » (boss final) [vZcg0z00X30].
- « Twin Fang » / « Twin Fangs » [C9AQaiKbUEg] [i_-gE4p9Ngo] [w4MTlSOTaLM].
- « Semeur radieux » (monstre du Val aveuglant, entendu « semsor radieux » / « SEM ») [5ECJKm1PRww].
- « Ruby Life Pools » (donjon, nom anglais tel qu'entendu) [w4MTlSOTaLM].
- [WMH1IQ5XyAc] : « Forever probable », version non certaine.
- « Skyborne » / « Skyborn » (race Forever) [cym48aVpt9U] [dQIL2QyMIh4].
- « Le Val aveuglant » = « The Blinding Vale » ; « Voidscar Arena » = « l'arène de la Cicatrice du Vide » (même lieu selon les entrées) [5ECJKm1PRww] [qyQ4UilUC30] [gNtDE2Klx0o].
- Donjons non nommés : [EZ30DgyUAHs] [JbqP-XJ-2Qc] (beaucoup d'ours ; pas de lien sûr avec L'antre de Nalorakk).
- Noms anglais tels qu'entendus : Venomous Abyss, Malacrass, Eternal Nightfall, Trovehunter's Bounty, Coil Isle, Arcanoweave, Omnium Folios, Coiled Altar (boss) [Jpkqk31FKPY], Soulcoiler Ritual Vessel (bijou du 1er boss du raid) [z_K76xUjoxI], Lightwarden Ruia (boss du Blinding Vale) [Sn_-UIyLnhY], Ula'tek (boss, raid non nommé) [f-cPztz6gVc].
- « Execution Sentence » mal transcrit dans les sous-titres de [ibqrxJdyUNs].
- Héros du prêtre : « Void Weaver » / « Voidweaver » (même nom, deux graphies) [2_zNT-PJDX8] [kdPyQysDl1I] [mYt-nBOsKus].
- Héros du chasseur de démons Dévoreur : « Void-Scarred » / « Void Scarred » [DmHR6qThF2w] [2kD5t9BA2Y8].
- [7ZVXIQuNOHM] : version (Forever) déduite du contenu, pas dite. [gCUaNBFCmWs] : nom de version non dit dans la vidéo.
- Entrées Retail dont le champ context ne nomme pas la version : [3McG3W26-DA] (Solo Shuffle), [YMUQNvUGxB8] (Spellslinger), [a0Brk7RJjAE] (saison 2, arène), [pRk8h_HIHqk] (M+, saison actuelle), [DRC8_KugtK4] (M+).
