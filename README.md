# Moucchi.

Je m’appelle **Emmanuel Rafidinjanahary**. Je développe des applications web en **Java et Angular**. J’aime aussi l’électronique, surtout quand je peux passer du circuit imprimé au code qui tourne sur le serveur. C’est ce qui m’a plu dans RANEW.

[Voir le portfolio](https://www.moucchi.me/) · [English version](https://www.moucchi.me/en/) · [Mon CV](https://www.moucchi.me/CV-Emmanuel-Rafidinjanahary.pdf) · [Me contacter](https://www.moucchi.me/#contact)

## Mes projets

### [RANEW](https://www.moucchi.me/#RANEW) — Automatiser le traitement des eaux grises

J’étais responsable de la partie IoT. J’ai conçu le réseau MQTT et développé le service Spring Boot qui traite les images envoyées par l’ESP32. J’ai aussi participé à la conception des circuits imprimés et à l’écriture du logiciel embarqué.

### [ADEMA](https://www.moucchi.me/#ADEMA) — Suivre les demandes de pièces à l’aéroport

Pendant mon stage chez Aéroports de Madagascar, j’ai développé seul une application interne pour suivre les demandes de pièces, les mouvements de stock et le budget. Je suis parti des besoins des équipes et de leurs données Access. J’ai migré ces données vers PostgreSQL, puis construit l’interface en Vue.js et les services en Spring Boot.

### [MadaPay](https://www.moucchi.me/#MadaPay) — Réessayer un paiement sans payer deux fois

Que se passe-t-il si la connexion se coupe juste après l’envoi d’un paiement ? J’ai développé cette [API de paiement en ligne](https://github.com/Moucchi/madapay) pour travailler sur l’**idempotence** et les bonnes pratiques REST, notamment les codes de réponse HTTP.

Dans l’un de mes tests, huit requêtes identiques arrivent en même temps avec la même clé d’idempotence. Une seule crée le transfert (`201 Created`). Les sept autres récupèrent le transfert existant (`200 OK`). Je vérifie ensuite que le solde du compte n’a diminué que du montant d’un seul transfert.

### [Vrooom](https://www.moucchi.me/#Vrooom) — Organiser le travail d’un garage

Sur ce [projet en binôme](https://github.com/Moucchi/m1p12mean-Emmanuel-Nohan), j’ai dessiné l’interface sans partir d’un modèle et développé toute la partie Angular du back-office (`/garage`).

- **À la connexion**, l’authentification et les règles d’autorisation déterminent les écrans accessibles. Le tableau de bord s’adapte au rôle de chacun.
- **Dans l’atelier**, les mécaniciens disposent d’un calendrier et de tableaux Kanban. Le responsable peut suivre l’avancement des tâches de chaque mécanicien.
- **Pour les rapports**, j’ai intégré un éditeur WYSIWYG et une mise en page pour l’impression.

Les écrans se chargent à la demande (*lazy loading*). J’ai utilisé **RxJS** pour gérer les flux de données et des notifications temporaires (*toasts*) pour confirmer les actions.

### [Medikation](https://www.moucchi.me/#Medikation) — Optimiser le choix des médicaments

Quelle combinaison coûte le moins cher tout en atteignant l’effet attendu pour chaque symptôme ? C’est la question que j’ai modélisée en Java avec **OR-Tools**. Les prix et les effets sont des données de simulation. J’ai utilisé la programmation linéaire en nombres entiers, une méthode de recherche opérationnelle, pour calculer les quantités qui minimisent le coût total.

## Le code du portfolio

J’ai construit le site avec Angular 22 et TypeScript 6. Les pages française et anglaise sont prérendues. Angular prend ensuite le relais dans le navigateur. GSAP anime les transitions en tenant compte des préférences de réduction des animations.

Pour découvrir le code, je vous conseille de commencer par les [fiches des projets](src/app/features/projects/projects.ts), puis de regarder la [navigation](src/app/layout) et les [animations des logos ASCII](src/app/features/projects/ascii-mark.ts).

### Lancer le site en local

Il suffit d’avoir Node.js 24 (à partir de 24.15) et npm. Le site fonctionne en local sans clé d’API.

```sh
git clone https://github.com/Moucchi/portfolio.git
cd portfolio
npm ci --ignore-scripts
npm start
```

Ouvrir la [version française](http://localhost:4200/) ou la [version anglaise](http://localhost:4200/en/). Avant de publier, je lance `npm run check` pour vérifier les types, le formatage, les tests, la compilation et le référencement des deux pages.

<details>
<summary>Tests et publication sur GitHub Pages</summary>

| Commande | Résultat |
| --- | --- |
| `npm test -- --watch=false` | Exécute les tests Angular avec Vitest |
| `npm run stats:test` | Teste le traitement des réponses simulées de l’API Valorant |
| `npm run build:gh` | Prérend les deux langues dans `dist/portfolio/browser` |
| `node tools/check-public.mjs` | Vérifie les fichiers compilés avant publication |

Le [workflow GitHub Actions](.github/workflows/portfolio.yml) publie la version de `main` qui a passé les [contrôles de qualité et de sécurité](docs/qualite.md). Les variables `PUBLIC_GOOGLE_FILE` et `PUBLIC_BING_ID` servent à générer les fichiers publics de validation Google et Bing.

Les [métadonnées](src/app/seo.ts) reprennent les textes des fiches dans chaque langue. Google Analytics et Microsoft Clarity restent désactivés jusqu’à ce que le visiteur accepte chaque service sur le site de production.

Le CV renvoie vers la vérification de ma licence sur le site d’IT University et vers deux relevés de notes censurés. Leurs pages sont publiques et portent la directive `noindex`. Ces documents restent hors de l’historique Git. Après vérification des PDF et de leurs aperçus, je joins l’archive à une version GitHub. Je reporte ensuite la référence et l’empreinte SHA-256 dans le workflow.

</details>

<details>
<summary>D’où viennent mes statistiques Valorant ?</summary>

En local, le site utilise un instantané. En production, [le script de synchronisation](tools/henrik.ts) interroge [HenrikDev](https://github.com/Henrik-3/unofficial-valorant-api) toutes les six heures, à chaque envoi sur `main` ou à la demande. La clé reste dans le secret GitHub Actions `HENRIK_API_KEY`. Si l’API échoue, la dernière version publiée reste en ligne.

Le script détecte la région de [Jena#Kanto](https://tracker.gg/valorant/profile/riot/Jena%23Kanto) et récupère mon rang sur PC. Le taux de victoire correspond à l’acte de ma dernière partie compétitive. Pour le K/D, je divise le total des éliminations par celui des morts sur les dix dernières parties disponibles du même acte. Le site indique la date de mise à jour et précise si l’échantillon est plus petit.

</details>

<details>
<summary>Historique et versions</summary>

Je travaille sur des branches `feature/*` issues de `develop`. Je prépare chaque version sur `release/*`, regroupe ses changements en un commit sur `main`, puis les reporte sur `develop`. Les correctifs urgents partent de `main` sur `hotfix/*`. Chaque version porte un tag signé.

J’ai reconstitué l’historique initial le 17 décembre 2026 à partir des versions disponibles de février, novembre et décembre. Les huit étapes de mars à octobre ont été testées avec les dépendances de février. Leurs dates sont indicatives.

| Période | Évolution |
| --- | --- |
| Février 2026 | Angular 21.1.3, CLI 21.1.2 puis 21.1.4, TypeScript 5.9.3, Tailwind CSS 4.1.18, GSAP 3.14.2 et Angular Material |
| Mars à octobre 2026 (reconstitution) | Adaptation aux petits écrans, réduction des animations, portrait ASCII, survol et introduction |
| Novembre 2026 | GSAP 3.15.1 et configuration de moucchi.me |
| Décembre 2026 | Prérendu bilingue, galerie et consentement, puis Angular 22.3.3, CLI et SSR 22.3.2, TypeScript 6.0.3 et Tailwind CSS 4.3.5 |

Les fichiers `package-lock.json` conservent les versions des dépendances de chaque étape.

</details>

## Droits d’utilisation

© 2026 Emmanuel Rafidinjanahary. Tous droits réservés sur mes créations originales. Pour copier, modifier, republier ou vendre tout ou partie du projet, [contactez-moi](https://www.moucchi.me/#contact) afin d’obtenir mon autorisation écrite. La [licence](LICENSE) précise les exceptions et les droits des tiers.
