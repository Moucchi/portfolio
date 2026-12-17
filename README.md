# Moucchi.

**Emmanuel Rafidinjanahary · Développeur full-stack Java et Angular**

[Portfolio en français](https://www.moucchi.me/) · [English version](https://www.moucchi.me/en/) · [Projets](https://www.moucchi.me/#projects)

J’aime relier ce qui se passe sur un appareil à ce qu’on voit à l’écran. Sur RANEW, par exemple, les images viennent d’un ESP32 et arrivent dans un service Spring Boot. Ce portfolio présente cinq projets, les outils que j’utilise et une partie de ce que je fais hors du code.

## Cinq projets

| Projet | Sujet |
| --- | --- |
| [RANEW](https://www.moucchi.me/#RANEW) | Automatisation du traitement des eaux grises, capteurs et communication MQTT |
| [ADEMA](https://www.moucchi.me/#ADEMA) | Demandes de pièces, stocks et budget en environnement aéroportuaire |
| [Medikation](https://www.moucchi.me/#Medikation) | Simulation en Java du coût d’une combinaison de médicaments |
| [MadaPay](https://www.moucchi.me/#MadaPay) | Prévention des doubles transferts dans une API de paiement |
| [Vrooom](https://www.moucchi.me/#Vrooom) | Interface de garage avec calendrier, tableaux Kanban et rapports imprimables |

## Droits d’utilisation

© 2026 Emmanuel Rafidinjanahary. Tous droits réservés sur mes créations originales. Pour copier, modifier, republier ou vendre tout ou partie du projet, [demandez mon autorisation écrite](https://www.moucchi.me/#contact). La [licence](LICENSE) précise les exceptions applicables et les droits des tiers.

## Lancer le portfolio

Utiliser **Node.js 24.15 ou une version 24.x plus récente** avec npm. Aucune clé n’est nécessaire pour le développement local.

```sh
git clone https://github.com/Moucchi/portfolio.git
cd portfolio
npm ci --ignore-scripts
npm start
```

Ouvrir [localhost:4200](http://localhost:4200/) ou [la version anglaise](http://localhost:4200/en/).

| Commande | Résultat |
| --- | --- |
| `npm run check` | Vérifie les types, le formatage, les tests, la compilation de production et le SEO |
| `npm test -- --watch=false` | Exécute les tests Angular avec Vitest |
| `npm run stats:test` | Vérifie le traitement de réponses simulées de l’API |
| `npm run build:gh` | Prérend les deux langues dans `dist/portfolio/browser` |
| `node tools/check-public.mjs` | Contrôle le contenu du dossier compilé avant sa publication |

## Architecture

Les sections Angular utilisent des composants autonomes, `OnPush` et des signaux. Le site prérend les deux langues et hydrate les interactions dans le navigateur. GSAP pilote les transitions et tient compte de la préférence de réduction des animations.

- [Fonctionnalités](src/app/features) — accueil, projets, technologies, Valorant, contact et consentement.
- [Navigation](src/app/layout) — déplacements au clavier, à la molette ou au toucher et réglette de lecture.
- [Données des projets](src/app/features/projects/projects.ts) — textes français et anglais, technologies et liens.
- [Métadonnées](src/app/seo.ts) — descriptions, liens canoniques et données structurées.

## Statistiques Valorant

Le [profil Tracker.gg](https://tracker.gg/valorant/profile/riot/Jena%23Kanto) reste accessible depuis la page. La [synchronisation](tools/henrik.ts) utilise l’API non officielle [HenrikDev](https://github.com/Henrik-3/unofficial-valorant-api). Elle détecte la région de Jena#Kanto, lit son rang PC et retrouve l’acte de sa dernière partie compétitive.

Le taux de victoire porte sur cet acte. Le K/D divise le total des éliminations par celui des morts sur les parties disponibles parmi les dix dernières du même acte. La page précise la taille de l’échantillon quand il est partiel et affiche la date de mise à jour.

Pour activer la synchronisation, enregistrer une clé [HenrikDev](https://api.henrikdev.xyz/dashboard/) dans le secret GitHub Actions `HENRIK_API_KEY`. Le [workflow](.github/workflows/portfolio.yml) s’exécute sur `main`, toutes les six heures ou à la demande. Il publie uniquement les agrégats validés. Une erreur de l’API interrompt la mise à jour et laisse en ligne la dernière version publiée. Le fichier versionné sert de référence pour le développement hors ligne.

## Publication et confidentialité

Les [critères de qualité et de sécurité](docs/qualite.md) décrivent les contrôles appliqués avant déploiement, leurs limites et la procédure de reprise. Le dépôt utilise Angular 22, TypeScript 6 et GitHub Pages.

Une étiquette signée identifie chaque version. GitHub Pages publie la version contrôlée de `main`.

La mesure d’audience est limitée au domaine de production. Google Analytics et Microsoft Clarity restent désactivés tant que le visiteur n’a pas accepté chaque service. Les justificatifs et les clés d’API sont exclus du dépôt.

Les variables GitHub Actions `PUBLIC_GOOGLE_FILE` et `PUBLIC_BING_ID` contiennent uniquement le nom du fichier de validation Google et l’identifiant public du fichier XML Bing. La compilation de production recrée ces deux preuves publiques à la racine. Ne jamais employer ces variables pour une clé d’API.

### Versions

J’ai reconstitué cette chronologie et signé les commits le 17 décembre 2026. Les versions de février, novembre et décembre reprennent les dates des sources disponibles. Pour les mois de mars à octobre, j’ai décomposé la refonte de l’accueil en huit étapes testées avec les dépendances de février. Leurs dates sont indicatives. La licence figure dès la première révision publique.

Je travaille sur `develop` avec des branches `feature/*`. Une branche `release/*` prépare chaque version. Je regroupe les changements en un seul commit sur `main` pour garder une chronologie linéaire, puis je reporte la version sur `develop`. Les corrections urgentes partent de `main` sur `hotfix/*`.

| Étape | Évolution |
| --- | --- |
| 5 février 2026 | Angular 21.1.3, CLI 21.1.2, TypeScript 5.9.3 et Tailwind CSS 4.1.18 |
| Février 2026 | CLI 21.1.4, animation du nom avec GSAP 3.14.2, puis menu avec Angular Material |
| Mars à mai 2026 (reconstruction) | Simplification de la navigation, adaptation aux petits écrans et prise en compte de la réduction des animations. |
| Juin à octobre 2026 (reconstruction) | Portrait ASCII, éclairage au survol, animation de la première visite et métadonnées. |
| Novembre 2026 | GSAP 3.15.1 et configuration du domaine moucchi.me. |
| Décembre 2026 | Prérendu français et anglais avec Angular SSR, galerie et consentement |
| 17 décembre 2026 | Angular 22.3.3, CLI et SSR 22.3.2, TypeScript 6.0.3 et Tailwind CSS 4.3.5 |

Les fichiers `package-lock.json` conservent les versions installées à ces étapes. Pour démarrer le site, utiliser la version actuelle de `main`.

### CV et justificatifs

Le [CV en français](https://www.moucchi.me/CV-Emmanuel-Rafidinjanahary.pdf) renvoie vers la page de vérification de la licence sur le site d’IT University et vers les copies censurées des relevés de notes. Les pages de consultation des deux relevés sont publiques et demandent aux moteurs de recherche de ne pas les indexer.

Les fichiers proviennent de l’archive jointe à la version GitHub. Ils restent hors de l’historique Git. Pour une mise à jour, relire les PDF et leurs aperçus, publier la nouvelle archive et mettre à jour la version et son empreinte SHA-256 dans le workflow. Après vérification de l’empreinte, le script de publication crée les pages de consultation et ajoute le CV au site.
