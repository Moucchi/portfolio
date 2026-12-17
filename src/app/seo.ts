import { socialLinks } from './shared/social-links';
import { projects } from './features/projects/projects';

const origin = 'https://www.moucchi.me';
const givenName = 'Emmanuel';
const familyName = 'Rafidinjanahary';
const name = `${givenName} ${familyName}`;
const personId = origin + '/#emmanuel';
const websiteId = origin + '/#website';

export function updatePageInfo(doc: Document, en: boolean) {
  const lang = en ? 'en' : 'fr';
  const url = origin + (en ? '/en/' : '/');
  const role = en
    ? 'Java & Angular Full-Stack Developer'
    : 'Développeur full-stack Java et Angular';
  const title = name + ' — ' + role;
  const description = en
    ? `Explore ${name}’s portfolio (Moucchi), from IoT water treatment to garage management. Java, Spring Boot and Angular projects and contact details.`
    : `${name} (Moucchi), développeur full-stack Java et Angular. Découvrez mes projets web et IoT avec Spring Boot et mes coordonnées.`;

  doc.documentElement.lang = lang;
  doc.title = title;
  doc.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  const tags = {
    description,
    'og:title': title,
    'og:description': description,
    'og:url': url,
    'og:image:alt': en
      ? 'Moucchi’s black cat on a glowing lantern'
      : 'Le chat noir de Moucchi sur une lanterne lumineuse',
    'twitter:title': title,
    'twitter:description': description,
  };
  for (const [key, value] of Object.entries(tags)) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    let tag = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
    if (!tag) {
      tag = doc.createElement('meta');
      tag.setAttribute(attr, key);
      doc.head.appendChild(tag);
    }
    tag.content = value;
  }

  let schema = doc.head.querySelector<HTMLScriptElement>('#portfolio-schema');
  if (!schema) {
    schema = doc.createElement('script');
    schema.id = 'portfolio-schema';
    schema.type = 'application/ld+json';
    doc.head.appendChild(schema);
  }
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: 'Moucchi',
        alternateName: name,
        url: origin + '/',
        inLanguage: ['fr', 'en'],
        author: { '@id': personId },
      },
      {
        '@type': 'Person',
        '@id': personId,
        name,
        givenName,
        familyName,
        alternateName: 'Moucchi',
        url: origin + '/',
        jobTitle: role,
        knowsAbout: ['Java', 'Angular', 'Spring Boot', 'IoT'],
        sameAs: socialLinks.map((link) => link.url),
      },
      {
        '@type': 'ProfilePage',
        '@id': url + '#portfolio',
        url,
        name: title,
        description,
        inLanguage: lang,
        mainEntity: { '@id': personId },
        isPartOf: { '@id': websiteId },
        hasPart: projects.map((project) => ({
          '@type': 'CreativeWork',
          name: project.name,
          url: url + '#' + project.name,
          headline: project[lang].title,
          description: project[lang].body,
          contributor: { '@id': personId },
        })),
      },
    ],
  }).replace(/</g, '\\u003c');
}
