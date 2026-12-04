# Skills Claude du projet

Copiées depuis leur dépôt d'origine le 2026-12-04, après relecture du SKILL.md et des scripts.
Pour les mettre à jour, recopier le dossier depuis le dépôt d'origine et relire le diff dans une pull request.

| Skill | Dépôt d'origine | Dossier source | Commit | Licence |
|---|---|---|---|---|
| impeccable (v4.13.1) | https://github.com/pbakaus/impeccable | .claude/skills/impeccable | 63469aa | Apache-2.0 |
| frontend-design | https://github.com/anthropics/skills | skills/frontend-design | 6e83444 | Apache-2.0 |
| web-design-guidelines (v1.1.0) | https://github.com/vercel-labs/agent-skills | skills/web-design-guidelines | 5a37a63 | MIT |
| vercel-react-best-practices (v1.0.0) | https://github.com/vercel-labs/agent-skills | skills/react-best-practices | 5a37a63 | MIT |

## Points de vigilance

- **impeccable** lance un petit programme (`scripts/impeccable`). Au premier usage, il télécharge son moteur depuis les releases GitHub officielles du projet (version 0.1.35) dans `~/.impeccable`, et refuse tout fichier dont l'empreinte SHA-256 ne correspond pas à `scripts/engine-checksums.txt`. Son hook de détection automatique (`/impeccable hooks on`) n'est pas activé : il faut le demander.
- **web-design-guidelines** utilise ses règles locales (`references/command.md`, figées à un commit précis), sans accès réseau.
- **frontend-design** et **vercel-react-best-practices** ne contiennent que du texte, aucun script.
