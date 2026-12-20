interface ProjectCopy {
  readonly type: string;
  readonly title: string;
  readonly body: string;
}

interface Project {
  readonly name: string;
  readonly art: string;
  readonly compactArt?: string;
  readonly icon: string;
  readonly fr: ProjectCopy;
  readonly en: ProjectCopy;
  readonly stack: readonly string[];
  readonly color: string;
  readonly repo: string | null;
  readonly demo: string | null;
}

export const projects: readonly [Project, ...Project[]] = [
  {
    name: 'RANEW',
    art: 'ranew-ascii.svg',
    compactArt: 'ranew-r-ascii.svg',
    icon: 'water',
    fr: {
      type: 'Projet entrepreneurial',
      title: 'Automatiser le traitement des eaux grises',
      body: 'Pour le prototype de RANEW, j’ai développé le service Spring Boot qui analyse les images envoyées par un ESP32. Responsable de la partie IoT, j’ai aussi conçu le réseau MQTT et contribué au code embarqué et à la conception des circuits imprimés.',
    },
    en: {
      type: 'Entrepreneurial project',
      title: 'Automating greywater treatment',
      body: 'In the RANEW prototype, an ESP32 sends images to a Spring Boot service I built to analyze them. As the IoT lead, I also designed the MQTT network and contributed to the firmware and circuit board design.',
    },
    stack: ['Spring Boot', 'MQTT', 'ESP32', 'C++'],
    color: '#23e4d9',
    repo: null,
    demo: null,
  },
  {
    name: 'ADEMA',
    art: 'adema-ascii.svg',
    icon: 'plane',
    fr: {
      type: 'Stage · Aéroports de Madagascar',
      title: 'De la demande de pièces à la sortie de stock',
      body: 'Chez Aéroports de Madagascar, j’ai développé seul l’application qui permet aux équipes de suivre les demandes de pièces, les stocks et le budget. J’ai recueilli leurs besoins, migré les données Access vers PostgreSQL et testé les échanges entre Vue.js et Spring Boot.',
    },
    en: {
      type: 'Internship · Aéroports de Madagascar',
      title: 'Tracking parts from request to dispatch',
      body: 'I built an internal app for airport staff to track parts requests, stock levels and budgets. As the sole developer, I gathered requirements, migrated the data from Access to PostgreSQL and tested the integration between Vue.js and Spring Boot.',
    },
    stack: ['Vue.js', 'Spring Boot', 'PostgreSQL', 'JUnit'],
    color: '#ffdf88',
    repo: null,
    demo: null,
  },
  {
    name: 'MadaPay',
    art: 'madapay-ascii.svg',
    icon: 'wallet',
    fr: {
      type: 'Projet académique',
      title: 'Huit requêtes, un seul débit',
      body: 'J’ai utilisé cette API REST de paiement en ligne pour mettre en pratique l’idempotence. Dans un test, j’envoie huit requêtes simultanées avec la même clé. Une seule crée le transfert (HTTP 201). Les sept autres renvoient le transfert existant (HTTP 200).',
    },
    en: {
      type: 'Academic project',
      title: 'Eight requests, one debit',
      body: 'I built this REST API for online payments to put idempotency into practice. In one test, I send eight simultaneous requests with the same idempotency key. Only one creates a transfer (HTTP 201). The other seven return the existing transfer (HTTP 200).',
    },
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker'],
    color: '#ceff44',
    repo: 'madapay',
    demo: null,
  },
  {
    name: 'Vrooom',
    art: 'vrooom-ascii.svg',
    icon: 'wrench',
    fr: {
      type: 'Projet académique en binôme',
      title: 'Organiser le travail des mécaniciens',
      body: 'J’ai créé toute l’interface Angular du back-office du garage. Le rôle détermine les accès et le tableau de bord après connexion. Le responsable suit les tâches des mécaniciens sur un Kanban. J’ai intégré un calendrier, un éditeur WYSIWYG pour les rapports imprimables et des notifications toast. Les vues se chargent à la demande et RxJS gère les flux de données.',
    },
    en: {
      type: 'Two-person academic project',
      title: 'Managing a repair shop’s workload',
      body: 'I designed and built the entire Angular back office. After sign-in, each role gets its own dashboard and permissions. The manager tracks mechanics’ tasks on a Kanban board. I added a calendar, a WYSIWYG editor for printable reports and toast notifications. Views load on demand, and RxJS handles the data streams.',
    },
    stack: ['Angular', 'TypeScript', 'RxJS'],
    color: '#dfaaff',
    repo: 'm1p12mean-Emmanuel-Nohan',
    demo: null,
  },
  {
    name: 'Medikation',
    art: 'docteur-ascii.svg',
    icon: 'capsule',
    fr: {
      type: 'Projet personnel',
      title: 'Optimiser le choix des médicaments',
      body: 'Dans cette simulation, chaque médicament a un prix et un effet fictif sur les symptômes. J’ai utilisé la programmation linéaire en nombres entiers, une méthode de recherche opérationnelle, pour trouver la combinaison la moins chère qui atteint l’effet demandé pour chaque symptôme.',
    },
    en: {
      type: 'Personal project',
      title: 'Optimizing medication selection',
      body: 'In this simulation, each medication has a price and a hypothetical effect on symptoms. I used integer linear programming, a technique from operations research, to find the lowest-cost combination that meets the target for each symptom.',
    },
    stack: ['Java', 'OR-Tools', 'Spring MVC', 'SQL'],
    color: '#ff9986',
    repo: null,
    demo: null,
  },
];
