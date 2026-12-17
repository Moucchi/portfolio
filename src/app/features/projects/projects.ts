interface ProjectCopy {
  readonly type: string;
  readonly title: string;
  readonly body: string;
}

interface Project {
  readonly name: string;
  readonly art: string;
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
    icon: 'water',
    fr: {
      type: 'Projet entrepreneurial',
      title: 'Automatiser le traitement des eaux grises',
      body: 'Responsable IoT, j’ai conçu le réseau MQTT du prototype et développé le service Spring Boot qui traite les images envoyées par un ESP32. J’ai aussi contribué au code embarqué et à la conception des circuits imprimés.',
    },
    en: {
      type: 'Entrepreneurial project',
      title: 'Automating greywater treatment',
      body: 'As IoT lead, I designed the prototype’s MQTT network and built a Spring Boot service to process images from an ESP32. I also worked on firmware and circuit board design.',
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
      body: 'J’ai réalisé seul cette application interne, du recueil des besoins aux tests d’intégration. J’ai migré les données Access vers PostgreSQL et relié l’interface Vue.js aux services de gestion des demandes, des stocks et du budget sous Spring Boot.',
    },
    en: {
      type: 'Internship · Aéroports de Madagascar',
      title: 'From parts request to stock release',
      body: 'I built this internal application independently, from requirements gathering to integration testing. I migrated Access data to PostgreSQL and connected the Vue.js interface to Spring Boot services for requests, inventory and budgets.',
    },
    stack: ['Vue.js', 'Spring Boot', 'PostgreSQL', 'JUnit'],
    color: '#ffdf88',
    repo: null,
    demo: null,
  },
  {
    name: 'Medikation',
    art: 'docteur-ascii.svg',
    icon: 'capsule',
    fr: {
      type: 'Projet personnel',
      title: 'Calculer le coût d’une combinaison',
      body: 'J’ai utilisé un cas fictif pour explorer un problème d’optimisation en Java. À partir des paramètres saisis, l’application calcule une combinaison de médicaments et son coût total. Cette simulation n’a pas d’usage clinique.',
    },
    en: {
      type: 'Personal project',
      title: 'Calculating the cost of a combination',
      body: 'I used a fictional case to explore an optimization problem in Java. The application takes a set of inputs and calculates a combination of medicines and its total cost. This simulation is for non-clinical use only.',
    },
    stack: ['Java', 'Spring MVC', 'SQL'],
    color: '#ff9986',
    repo: null,
    demo: null,
  },
  {
    name: 'MadaPay',
    art: 'madapay-ascii.svg',
    icon: 'wallet',
    fr: {
      type: 'Projet académique',
      title: 'Éviter les doublons lors d’un transfert',
      body: 'Une coupure réseau peut entraîner un double envoi. J’ai associé chaque transfert à une clé pour que l’API retrouve l’opération initiale. Si le montant ou le bénéficiaire change avec la même clé, elle signale un conflit.',
    },
    en: {
      type: 'Academic project',
      title: 'Preventing duplicate transfers',
      body: 'When a connection drops, a request may be sent twice. I used an idempotency key so the API can retrieve the original transfer on retry. Reusing that key with a different amount or recipient produces a conflict.',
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
      title: 'Organiser le travail de l’atelier',
      body: 'J’ai dessiné l’interface de l’atelier sans utiliser de modèle, puis développé tout le back-office Angular. J’ai créé le calendrier et les tableaux Kanban, utilisé RxJS pour gérer les flux de données et intégré un éditeur WYSIWYG et l’impression des rapports.',
    },
    en: {
      type: 'Two-person academic project',
      title: 'Planning workshop operations',
      body: 'I designed and developed the entire Angular back office from scratch. I built the calendar and Kanban boards, used RxJS for data streams and integrated a rich text editor and report printing.',
    },
    stack: ['Angular', 'TypeScript', 'RxJS'],
    color: '#dfaaff',
    repo: 'm1p12mean-Emmanuel-Nohan',
    demo: null,
  },
];
