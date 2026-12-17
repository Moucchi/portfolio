import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const dir = process.argv[2] ?? 'dist/portfolio/browser';
const read = file => readFileSync(join(dir, file), 'utf8');
const origin = 'https://www.moucchi.me';
const pages = { fr: '/', en: '/en/' };
const sitemap = new JSDOM(read('sitemap.xml'), { contentType: 'text/xml' }).window.document;
assert.deepEqual([...sitemap.querySelectorAll('loc')].map(loc => loc.textContent),
  Object.values(pages).map(path => origin + path));
assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
assert.match(read('404.html'), /name="robots" content="noindex"/);

const favicon = readFileSync(join(dir, 'favicon-96.png'));
assert.equal(favicon.readUInt32BE(16), 96);
assert.equal(favicon.readUInt32BE(20), 96);
const iconSelector = 'link[rel="icon"][type="image/png"][sizes="96x96"]';
const errorPage = new JSDOM(read('404.html'), { url: origin + '/missing/page' }).window.document;
assert.equal(errorPage.querySelector(iconSelector)?.href, origin + '/favicon-96.png');

for (const [lang, path] of Object.entries(pages)) {
  const url = origin + path;
  const doc = new JSDOM(read(path + 'index.html'), { url }).window.document;
  const one = selector => {
    const nodes = doc.querySelectorAll(selector);
    assert.equal(nodes.length, 1, url + ' ' + selector);
    return nodes[0];
  };
  assert.equal(doc.documentElement.lang, lang);
  for (const location of ['.hero', '#contact']) {
    const cv = one(location + ' a[download]');
    assert.equal(cv.href, origin + '/CV-Emmanuel-Rafidinjanahary.pdf');
    assert.equal(cv.hreflang, 'fr');
    assert.equal(cv.type, 'application/pdf');
    assert.equal(cv.textContent.trim(), lang === 'fr' ? 'Mon CV' : 'CV (FR)');
  }
  const license = one('footer a[href="/LICENSE.txt"]');
  assert.equal(license.hreflang, 'fr');
  assert.equal(license.textContent.trim(), lang === 'fr' ? 'Licence' : 'License (FR)');
  assert.equal(one(iconSelector).href, origin + '/favicon-96.png');
  assert.equal(one('link[rel="canonical"]').href, url);
  for (const [locale, href] of Object.entries({ ...pages, 'x-default': '/' })) {
    assert.equal(one(`link[rel="alternate"][hreflang="${locale}"]`).href, origin + href);
  }
  assert.equal(one('meta[property="og:url"]').content, url);
  assert.equal(one('meta[property="og:title"]').content, doc.title);
  assert.equal(one('meta[property="og:description"]').content, one('meta[name="description"]').content);
  assert.match(one('h1').textContent, /Emmanuel\s+Rafidinjanahary/);
  assert.equal(doc.querySelectorAll('.story').length, 5);
  assert.equal(one('a.lang').pathname, lang === 'fr' ? '/en/' : '/');
  for (const link of doc.querySelectorAll('a')) {
    if (link.origin !== origin || !link.hash) continue;
    assert.equal(link.pathname, path);
    assert.ok(doc.getElementById(link.hash.slice(1)), link.href);
  }
  const graph = JSON.parse(one('script[type="application/ld+json"]').textContent)['@graph'];
  const profile = graph.find(entity => entity['@type'] === 'ProfilePage');
  const person = graph.find(entity => entity['@type'] === 'Person');
  const site = graph.find(entity => entity['@type'] === 'WebSite');
  assert.equal(person.givenName, 'Emmanuel');
  assert.equal(person.familyName, 'Rafidinjanahary');
  assert.equal(person.name, person.givenName + ' ' + person.familyName);
  assert.equal(person.alternateName, 'Moucchi');
  assert.equal(person['@id'], origin + '/#emmanuel');
  assert.equal(site.author['@id'], person['@id']);
  assert.equal(profile.mainEntity['@id'], person['@id']);
  assert.equal(one('meta[name="author"]').content, person.name);
  assert.equal(one('h1').getAttribute('aria-label'), person.name);
  assert.ok(doc.title.startsWith(person.name + ' — '));
  assert.ok(one('meta[name="description"]').content.includes(person.name));
  for (const section of ['.hero', 'footer']) {
    const profiles = [...doc.querySelectorAll(`${section} a[rel~="me"]`)].map(link => link.href);
    assert.deepEqual(new Set(profiles), new Set(person.sameAs));
  }
  assert.equal(profile.url, url);
  assert.equal(profile.inLanguage, lang);
  assert.deepEqual(profile.hasPart.map(({ name, headline, description }) => ({ name, headline, description })),
    [...doc.querySelectorAll('.story')].map(story => ({
      name: story.querySelector('h2').textContent.trim(),
      headline: story.querySelector('h3').textContent.trim(),
      description: story.querySelector('p').textContent.trim(),
    })));
  console.log('OK', url, doc.title);
}
