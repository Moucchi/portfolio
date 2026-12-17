# Contrôles de publication

Le projet utilise le modèle de qualité du produit [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html) et des recommandations de sécurité [ISO/IEC 27002:2022](https://www.iso.org/standard/75652.html) comme repères. Cette sélection couvre les risques du portfolio. Elle ne constitue ni une certification, ni un audit complet de conformité.

## Critères de qualité

| Objectif | Vérification | Critère de publication |
| --- | --- | --- |
| Fonctionnement | Tests Angular et tests de la synchronisation | Les deux langues, la navigation, les animations et le consentement passent les tests. Le calcul exclut les parties en double et les autres joueurs. |
| Maintenabilité | Contrôles TypeScript, modèles Angular stricts et Prettier | Aucune erreur de type ou de formatage dans les sources TypeScript. |
| Performance | Budgets de compilation dans [angular.json](../angular.json) | Le chargement initial déclenche un avertissement à 500 kB et bloque la compilation à 1 MB. Les styles de composant sont limités à 8 kB. |
| Fiabilité | Contrôles de [synchronisation](../tools/henrik.test.ts) et de [prérendu](../tools/check-seo.mjs) | Une réponse invalide interrompt la synchronisation. Le français et l’anglais doivent avoir des métadonnées cohérentes. |
| Interaction | Tests de la navigation, des gestes, des liens et de la réduction des animations | Vérifier aussi les deux langues au clavier et sur un écran étroit lors de chaque changement de mise en page. |

## Sécurité et respect de la vie privée

- Le dépôt est public. Conserver les clés dans les secrets GitHub Actions. La clé HenrikDev est disponible uniquement pour la synchronisation sur `main`. Elle ne doit apparaître ni dans le navigateur, ni dans le fichier de statistiques.
- Vérifier l’historique complet avec Gitleaks. La seule exception porte sur la valeur exacte de la préférence locale de consentement dans ses deux emplacements historiques.
- Vérifier les dépendances avec `npm audit --audit-level=high`. En cas d’alerte élevée ou critique, suspendre la publication, corriger le verrou de dépendances et rejouer les tests.
- Le processus de compilation dispose uniquement de la lecture du dépôt. Le travail de déploiement reçoit les droits de publication Pages. Les actions utilisées sont identifiées par leurs révisions complètes.
- Le [contrôle de sortie](../tools/check-public.mjs) vérifie les chemins autorisés, les deux liens de téléchargement du CV, l’absence de liens vers les justificatifs et les champs publiés pour Valorant. Gitleaks examine ensuite la sortie compilée. Relire les nouveaux fichiers binaires et leurs métadonnées avant de les ajouter au dépôt.
- Vérifier le refus, le consentement et le retrait dans les deux langues. L’adresse professionnelle et les liens sociaux sont publics. Le CV et les justificatifs censurés sont ajoutés après vérification de l’empreinte de leur archive. Vérifier les textes extraits, les images, les liens et les métadonnées avant de constituer cette archive. Les justificatifs et les coordonnées privées restent hors de Git.

## Vérification et reprise

Sur une copie propre, utiliser Node.js 24.15 ou plus récent de la branche 24. Exécuter `npm ci --ignore-scripts`, `npm audit` et `npm run check`. Le [workflow](../.github/workflows/portfolio.yml) conserve le résultat de chaque passage. Après déploiement, vérifier les deux routes, les liens, la date des statistiques et le comportement du consentement.

Si un secret est exposé, le révoquer à la source, bloquer la publication et examiner les révisions et artefacts concernés. Remplacer le secret et refaire les contrôles avant de republier. Pour corriger une régression, partir de la dernière version saine sur une branche `hotfix/*`, vérifier le correctif et le fusionner dans `main` et `develop` avec une nouvelle étiquette signée.
