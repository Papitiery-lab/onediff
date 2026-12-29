# Nettoyage des builds Dofus, lots 015 à 028 (2026-12-29)

133 entrées build traitées. Les autres entrées n’ont pas changé et rien n’a été supprimé. Détail par entrée : knowledge/builds-pros/nettoyage-b.json.

| Opération | Nombre |
|---|---|
| DofusDB remplacé par dofusdude ou retiré après contrôle | 6 entrées |
| Mis « à vérifier » | 2 entrées |
| Objets, effets ou niveaux corrigés | 12 entrées |
| Version ajoutée dans le contexte | 2 entrées (lot-027) |
| Tag de version ajouté | 133 (70 avant-3.8, 63 depuis-3.8) |
| Doublons marqués (doublon_de) | 31 |
| Vagues marquées (vague: true) | 11 |
| Rapports de lot annotés | 14 |

## DofusDB
- lot-017 [1-IEfLX-qeU], [Gb3S-67FQjk], [yYJOyalnQF0] : noms et effets cités retrouvés sur dofusdude, source remplacée.
- lot-026 [vAQar_OQnds] Mode feu : le PA à trois pièces Minotot est confirmé, source remplacée.
- lot-028 [4hKNTdyqIHE] Baguette Range : condition fausse. C’est 300 d’intelligence et 300 d’agilité, pas de chance. Texte corrigé, source remplacée.
- lot-028 [gIYixJN4eNA] Bellaphone terre : 400 de force au tour 2 confirmé pour la Dofusteuse. Mention retirée du texte, dofusdude cité dans le contexte.

## Autres corrections
- lot-018 [lv7OBbDGb70] : Muldo Azur.
- lot-020 [1hQDrAbDqfY] : Acrobate majeur (6 % de critique).
- lot-021 [ovU6iVxWgJ0] : Dragodinde Ivoire et Orchidée.
- lot-022 [i85UwaQFoII] : trophée Forcené majeur.
- lot-026 [vAQar_OQnds] : niveaux relevés dans le titre, le contexte et le tag : 185 (Roublard et Steamer), 183 (feu), 188 (air), 189 (Énutrof). Les titres ont donc changé ; l’ancien est noté dans nettoyage-b.json (ancien_titre).
- lot-026, mode air : l’audit proposait 187. La Cape Peupret occupe la place de la cape, donc la troisième pièce de la Panoplignon est l’Anneau Colerette, niveau 188.
- lot-028 [4hKNTdyqIHE] Air do crit : 20 dommages critiques, pas 20 de critique (français et anglais).
- lot-028 [_I6YwQHRnAE] : la troisième pièce Roi Joueur ajoute un PA, pas 10 % de critique (français et anglais).

## À vérifier dans la vidéo
- lot-021 [B9ivKAzXwGQ] Féca Srambad : le PA et le PM notés à côté du Lévitrof et du Culbutœuf ne viennent pas de ces pièces. Sans doute des exos. Texte laissé tel quel.
- lot-025 [9YXZlXtUGhs] Ouginak tout poison : « panoplie Grésil » est peut-être la Grithriloplie. Texte laissé tel quel.

## Limites
- Les objets des six entrées qui citaient DofusDB et des entrées corrigées ont été relus sur dofusdude pendant ce nettoyage. Pour les autres builds, le contrôle dofusdude est celui de l’audit (audit-builds-b.md).
- Sorts et pouvoirs de familier : absents de dofusdude, donc pas re-contrôlés.
- doublon_de ne pointe que vers une fiche. Les entrées proches des lots 034 et 035 signalées par l’audit ne sont pas reliées.
- La fiche enutrof-tetra-feu-1v1 (builds-pros/i-2.json) a la même erreur de monture que le lot 021. Elle est hors de ce nettoyage et n’a pas été modifiée.
- Les points « à préciser, sans erreur prouvée » de l’audit (lots 020 et 025) n’ont pas été touchés.
