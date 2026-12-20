import { vi } from 'vitest';
import { TestBed, DeferBlockState } from '@angular/core/testing';
import { mockViewport } from './testing/viewport';
import { App } from './app';

beforeEach(mockViewport);
afterEach(() => vi.unstubAllGlobals());

it('renders the bilingual portfolio and resolves internal links', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  expect(page.querySelector('h1')?.textContent).toContain('Emmanuel Rafidinjanahary');
  const anchors = () =>
    Array.from(page.querySelectorAll<HTMLAnchorElement>('a')).filter(
      (a) => a.origin === location.origin && a.hash,
    );
  expect(anchors().length).toBeGreaterThan(10);
  for (const a of anchors()) expect(page.querySelector(a.hash)).toBeTruthy();
  page.querySelector<HTMLAnchorElement>('a.lang')!.click();
  fixture.detectChanges();
  expect(page.textContent).toContain('Get in touch');
  for (const link of anchors()) {
    expect(new URL(link.href).pathname).toBe('/en/');
  }
  page.querySelector<HTMLAnchorElement>('a.lang')!.click();
});
it('keeps the language link, social tags and structured data in sync', () => {
  const fixture = TestBed.createComponent(App);
  const root: HTMLElement = fixture.nativeElement;
  for (const lang of ['fr', 'en']) {
    fixture.detectChanges();
    const en = lang === 'en';
    const link = root.querySelector<HTMLAnchorElement>('a.lang')!;
    expect(link.pathname).toBe(en ? '/' : '/en/');
    expect(document.documentElement.lang).toBe(lang);
    expect(document.title).toContain(en ? 'Java & Angular' : 'Java et Angular');
    const url = en ? 'https://www.moucchi.me/en/' : 'https://www.moucchi.me/';
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      url,
    );
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    const schemas = document.head.querySelectorAll('#portfolio-schema');
    expect(schemas).toHaveLength(1);
    const graph = JSON.parse(schemas[0].textContent!)['@graph'];
    const personId = 'https://www.moucchi.me/#emmanuel';
    expect(graph).toContainEqual(
      expect.objectContaining({
        '@type': 'Person',
        '@id': personId,
        name: 'Emmanuel Rafidinjanahary',
        givenName: 'Emmanuel',
        familyName: 'Rafidinjanahary',
        alternateName: 'Moucchi',
      }),
    );
    expect(graph).toContainEqual(
      expect.objectContaining({
        '@type': 'ProfilePage',
        url,
        inLanguage: lang,
        mainEntity: { '@id': personId },
      }),
    );
    link.click();
  }
});

it('keeps the page shortcuts outside projects and links back home in both languages', () => {
  const fixture = TestBed.createComponent(App);
  const root: HTMLElement = fixture.nativeElement;
  for (const en of [false, true]) {
    fixture.detectChanges();
    const labels = en
      ? ['Projects', 'Tech stack', 'After hours', 'Contact']
      : ['Projets', 'Tech stack', 'Hors du code', 'Contact'];
    const rail = root.querySelector<HTMLElement>('main > .page-shortcuts')!;
    const home = rail.querySelector<HTMLAnchorElement>('a')!;
    expect(home.hash).toBe('#top');
    expect(home.textContent?.trim()).toBe(en ? 'Home' : 'Accueil');
    expect(home.querySelector('use')?.getAttribute('href')).toMatch(/#home$/);
    expect(rail.querySelector('a[href$="#projects"] use')?.getAttribute('href')).toMatch(
      /#folder$/,
    );
    for (const selector of ['header nav a', '.page-shortcuts a:not(:first-child)']) {
      const links = Array.from(root.querySelectorAll<HTMLAnchorElement>(selector));
      expect(links.map((a) => a.hash)).toEqual([
        '#projects',
        '#tech-stack',
        '#valorant',
        '#contact',
      ]);
      expect(links.map((a) => a.textContent?.trim())).toEqual(labels);
    }
    expect(rail.querySelectorAll('a svg[aria-hidden="true"] use')).toHaveLength(5);
    root.querySelector<HTMLAnchorElement>('a.lang')!.click();
  }
});

it('shows five projects in order and only links public repositories', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  expect(Array.from(page.querySelectorAll('.story h2'), (h) => h.textContent)).toEqual([
    'RANEW',
    'ADEMA',
    'MadaPay',
    'Vrooom',
    'Medikation',
  ]);
  expect(
    Array.from(page.querySelectorAll('.project-art img'), (img) => img.getAttribute('src')),
  ).toEqual([
    'art/ranew-ascii.svg',
    'art/adema-ascii.svg',
    'art/madapay-ascii.svg',
    'art/vrooom-ascii.svg',
    'art/docteur-ascii.svg',
  ]);
  expect(page.querySelectorAll('.project-art[asciiMark] canvas')).toHaveLength(5);
  const compact = page.querySelector('#RANEW picture source');
  expect(compact?.getAttribute('media')).toBe('(max-width: 830px)');
  expect(compact?.getAttribute('srcset')).toBe('art/ranew-r-ascii.svg');
  expect(page.querySelectorAll('.story a[href^="https"]')).toHaveLength(2);
});

it('shares one SVG file across the header, projects, shortcuts and contact links', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  const sprites = Array.from(
    page.querySelectorAll('svg use'),
    (use) => use.getAttribute('href')?.split('#')[0],
  );
  expect(new Set(sprites)).toEqual(new Set(['icons.svg']));
});

it('pairs each project with its own decorative symbol', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  const symbols = page.querySelectorAll('.project-art[aria-hidden="true"] .project-symbol use');
  expect(Array.from(symbols, (icon) => icon.getAttribute('href')?.split('#').pop())).toEqual([
    'water',
    'plane',
    'wallet',
    'wrench',
    'capsule',
  ]);
});

it('loads the illustration separately from the gaming stats and contact links', async () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  expect(page.querySelector('#valorant time')).toBeTruthy();
  expect(page.querySelector('#valorant picture')).toBeNull();
  const [, art] = await fixture.getDeferBlocks();
  await art.render(DeferBlockState.Complete);
  const scene = page.querySelector<HTMLImageElement>('#valorant img')!;
  expect(scene.getAttribute('loading')).toBe('lazy');
  expect(scene.getAttribute('src')).toBe('art/hors-du-code.webp');
  expect(scene.hasAttribute('fill')).toBe(true);
  expect(
    Array.from(page.querySelectorAll('.gaming-scene source'), (el) => el.getAttribute('type')),
  ).toEqual(['image/avif', 'image/webp']);
  const mail = page.querySelector<HTMLAnchorElement>('.email')!;
  expect(mail.getAttribute('href')).toBe('mailto:' + mail.textContent);
  const downloads = page.querySelectorAll<HTMLAnchorElement>('a[download],a[href*=".pdf"]');
  expect(downloads).toHaveLength(2);
  for (const link of downloads) {
    expect(link.href).toBe('https://www.moucchi.me/CV-Emmanuel-Rafidinjanahary.pdf');
    expect(link.download).toBe('CV-Emmanuel-Rafidinjanahary.pdf');
    expect(link.hreflang).toBe('fr');
  }
  expect(page.querySelector('#valorant time')?.getAttribute('datetime')).toMatch(
    /^\d{4}-\d{2}-\d{2}$/,
  );
  expect(page.querySelectorAll('.project-art img[loading="lazy"]')).toHaveLength(5);
});

it('keeps the wordmark and moves directly from projects to the tech stack in both languages', () => {
  const fixture = TestBed.createComponent(App);
  const root: HTMLElement = fixture.nativeElement;
  for (const en of [false, true]) {
    if (en) root.querySelector<HTMLAnchorElement>('.lang')!.click();
    fixture.detectChanges();
    expect(root.querySelector('.name-text + .period')?.textContent).toBe('.');
    expect(root.querySelector('.name-line:last-child .name-text')?.textContent).toBe(
      'Rafidinjanahary',
    );
    expect(root.querySelector('.project-wipe .asterisk')).toBeNull();
    expect(root.querySelector('#valorant > .game-label + .game-panel')).toBeTruthy();
    expect(root.querySelector('.logo')?.textContent).toBe('Moucchi.');
    expect(root.querySelector('.logo img, .story a[href*="#"]')).toBeNull();
    expect(root.querySelector('#profile, ascii-portrait')).toBeNull();
    expect(root.querySelector('#projects + #tech-stack')).toBeTruthy();
  }
  root.querySelector<HTMLAnchorElement>('.lang')!.click();
});

it('links to the technology groups and keeps their content when switching languages', () => {
  const fixture = TestBed.createComponent(App);
  const root: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();
  const section = root.querySelector('#tech-stack')!;
  expect(root.querySelector('header nav a[href$="#tech-stack"]')).toBeTruthy();
  expect(section.querySelectorAll('dt')).toHaveLength(6);
  expect(section.querySelector('dt')?.textContent).toBe('Langages');
  const tools = () => Array.from(section.querySelectorAll('li'), (li) => li.textContent?.trim());
  const original = tools();
  expect(original).not.toContain('Vue.js');
  expect(original).not.toContain('GSAP');
  expect(original).not.toContain('SQL');
  expect(original).toContain('PostgreSQL');
  expect(original).toEqual(expect.arrayContaining(['Angular', 'Java', 'Spring Boot', 'MQTT']));
  expect(new Set(original).size).toBe(original.length);
  const language = root.querySelector<HTMLAnchorElement>('.lang')!;
  language.click();
  fixture.detectChanges();
  expect(section.querySelector('dt')?.textContent).toBe('Languages');
  expect(tools()).toEqual(original);
  language.click();
});

it('leaves every section readable when motion is reduced', () => {
  const watch = vi.fn();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = watch;
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduced-motion: reduce'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  const fixture = TestBed.createComponent(App);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const observed = watch.mock.calls.map(([element]) => element);
    expect(observed.filter((el) => !el.matches('.game-panel, .ascii-logo'))).toEqual(
      Array.from(root.querySelectorAll('.story, #tech-stack, #valorant, #contact, footer')),
    );
    expect(root.querySelector('.tool-name[style], .letter[style], .typed[style]')).toBeNull();
  } finally {
    fixture.destroy();
    vi.unstubAllGlobals();
  }
});

it('marks one shortcut while scrolling across projects, sections and the end of the page', () => {
  type Change = { target: Element; isIntersecting: boolean };
  let notify: (entries: Change[]) => void = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: typeof notify, options?: IntersectionObserverInit) {
        if (options?.rootMargin?.startsWith('-')) notify = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduced-motion: reduce'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  const fixture = TestBed.createComponent(App);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const check = (expected: string, entering: string[], leaving: string[] = []) => {
      notify(
        [...entering, ...leaving].map((selector) => ({
          target: root.querySelector(selector)!,
          isIntersecting: entering.includes(selector),
        })),
      );
      fixture.detectChanges();
      const marked = root.querySelectorAll<HTMLAnchorElement>(
        '.page-shortcuts a[aria-current="location"]',
      );
      expect(Array.from(marked, (a) => a.hash)).toEqual([expected]);
    };
    check('#top', []);
    check('#projects', ['#RANEW', '#ADEMA']);
    check('#projects', [], ['#RANEW']);
    expect(root.querySelector('.project-index [aria-current]')?.textContent).toContain('ADEMA');
    check('#projects', ['#Medikation', '#tech-stack'], ['#ADEMA']);
    check('#tech-stack', [], ['#Medikation']);
    check('#valorant', ['#valorant', '#contact'], ['#tech-stack']);
    check('#contact', ['footer']);
    check('#valorant', [], ['footer', '#contact']);
    check('#projects', ['#Vrooom'], ['#valorant']);
    check('#top', [], ['#Vrooom']);
  } finally {
    fixture.destroy();
    vi.unstubAllGlobals();
  }
});
