import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { gsap } from 'gsap';
import { TechStack } from './features/tech-stack';
import { scrollPixel, sectionStops, watchWheel } from './features/section-scroll';
import { enterHome, watchHero, wipeProgress } from './features/reveals';
import { App } from './app';

it('renders the bilingual portfolio and resolves internal links', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  expect(page.querySelector('h1')?.textContent).toContain('Emmanuel Rafidinjanahary');
  const anchors = () => Array.from(page.querySelectorAll<HTMLAnchorElement>('a'))
    .filter(a => a.origin === location.origin && a.hash);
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
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(url);
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    const schemas = document.head.querySelectorAll('#portfolio-schema');
    expect(schemas).toHaveLength(1);
    const graph = JSON.parse(schemas[0].textContent!)['@graph'];
    expect(graph).toContainEqual(expect.objectContaining({ '@type': 'ProfilePage', url, inLanguage: lang }));
    link.click();
  }
});

it('keeps the page shortcuts outside projects and links back home in both languages', () => {
  const fixture = TestBed.createComponent(App);
  const root: HTMLElement = fixture.nativeElement;
  for (const en of [false, true]) {
    fixture.detectChanges();
    const labels = en ? ['Projects', 'Tech stack', 'After hours', 'Contact']
      : ['Projets', 'Tech stack', 'Hors du code', 'Contact'];
    const rail = root.querySelector<HTMLElement>('main > .page-shortcuts')!;
    const home = rail.querySelector<HTMLAnchorElement>('a')!;
    expect(home.hash).toBe('#top');
    expect(home.textContent?.trim()).toBe(en ? 'Home' : 'Accueil');
    expect(home.querySelector('use')?.getAttribute('href')).toMatch(/#home$/);
    expect(rail.querySelector('a[href$="#projects"] use')?.getAttribute('href')).toMatch(/#folder$/);
    for (const selector of ['header nav a', '.page-shortcuts a:not(:first-child)']) {
      const links = Array.from(root.querySelectorAll<HTMLAnchorElement>(selector));
      expect(links.map(a => a.hash)).toEqual(['#projects', '#tech-stack', '#valorant', '#contact']);
      expect(links.map(a => a.textContent?.trim())).toEqual(labels);
    }
    expect(rail.querySelectorAll('a svg[aria-hidden="true"] use')).toHaveLength(5);
    root.querySelector<HTMLAnchorElement>('a.lang')!.click();
  }
});

it('shows five projects in order and only links public repositories', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  expect(Array.from(page.querySelectorAll('.story h2'), h => h.textContent))
    .toEqual(['RANEW', 'ADEMA', 'Medikation', 'MadaPay', 'Vrooom']);
  expect(Array.from(page.querySelectorAll('.project-art img'), img => img.getAttribute('src')))
    .toEqual(['art/ranew-ascii.svg', 'art/adema-ascii.svg', 'art/docteur-ascii.svg',
      'art/madapay-ascii.svg', 'art/vrooom-ascii.svg']);
  expect(page.querySelectorAll('.project-art[asciiMark] canvas')).toHaveLength(5);
  expect(page.querySelectorAll('.story a[href^="https"]')).toHaveLength(2);
});

it('pairs each project with its own decorative symbol', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  const symbols = page.querySelectorAll('.project-art[aria-hidden="true"] .project-symbol use');
  expect(Array.from(symbols, icon => icon.getAttribute('href')?.split('#').pop()))
    .toEqual(['water', 'plane', 'capsule', 'wallet', 'wrench']);
});

it('exposes working contact paths and a dated gaming snapshot', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  const scene = page.querySelector<HTMLImageElement>('#valorant img')!;
  expect(scene.getAttribute('src')).toBe('art/hors-du-code.webp');
  expect(scene.getAttribute('loading')).toBe('lazy');
  const mail = page.querySelector<HTMLAnchorElement>('.email')!;
  expect(mail.getAttribute('href')).toBe('mailto:' + mail.textContent);
  expect(page.querySelectorAll('a[download]')).toHaveLength(2);
  expect(page.querySelector('#valorant time')?.getAttribute('datetime')).toBe('2026-12-14');
  expect(page.querySelectorAll('.project-art img[loading="lazy"]')).toHaveLength(5);
});

it('keeps the wordmark and moves directly from projects to the tech stack in both languages', () => {
  const fixture = TestBed.createComponent(App);
  const root: HTMLElement = fixture.nativeElement;
  for (const en of [false, true]) {
    if (en) root.querySelector<HTMLAnchorElement>('.lang')!.click();
    fixture.detectChanges();
    expect(root.querySelector('.name-text + .period')?.textContent).toBe('.');
    expect(root.querySelector('.name-line:last-child .name-text')?.textContent).toBe('Rafidinjanahary');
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
  const tools = () => Array.from(section.querySelectorAll('li'), li => li.textContent?.trim());
  const original = tools();
  expect(original).not.toContain('Vue.js');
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
  vi.stubGlobal('IntersectionObserver', class {
    observe = watch;
    disconnect() {}
  });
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
    expect(observed).toEqual(Array.from(root.querySelectorAll(
      '.story, #tech-stack, #valorant, #contact, footer'
    )));
    expect(root.querySelector('.tool-name[style], .letter[style], .typed[style]')).toBeNull();
  } finally {
    fixture.destroy();
    vi.unstubAllGlobals();
  }
});

it('marks one shortcut while scrolling across projects, sections and the end of the page', () => {
  type Change = { target: Element; isIntersecting: boolean };
  let notify: (entries: Change[]) => void = () => {};
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof notify) { notify = callback; }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduced-motion: reduce'),
    media: query, addEventListener() {}, removeEventListener() {},
  }));
  const fixture = TestBed.createComponent(App);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const check = (expected: string, entering: string[], leaving: string[] = []) => {
      notify([...entering, ...leaving].map(selector => ({
        target: root.querySelector(selector)!, isIntersecting: entering.includes(selector),
      })));
      fixture.detectChanges();
      const marked = root.querySelectorAll<HTMLAnchorElement>('.page-shortcuts a[aria-current="location"]');
      expect(Array.from(marked, a => a.hash)).toEqual([expected]);
    };
    check('#top', []);
    check('#projects', ['#RANEW', '#ADEMA']);
    check('#projects', [], ['#RANEW']);
    expect(root.querySelector('.project-index [aria-current]')?.textContent).toContain('ADEMA');
    check('#projects', ['#Vrooom', '#tech-stack'], ['#ADEMA']);
    check('#tech-stack', [], ['#Vrooom']);
    check('#valorant', ['#valorant', '#contact'], ['#tech-stack']);
    check('#contact', ['footer']);
    check('#valorant', [], ['footer', '#contact']);
    check('#projects', ['#Medikation'], ['#valorant']);
    check('#top', [], ['#Medikation']);
  } finally {
    fixture.destroy();
    vi.unstubAllGlobals();
  }
});

it('rotates the ASCII technology logos every second and stops offscreen', () => {
  vi.useFakeTimers();
  let visibility: (entries: { isIntersecting: boolean }[]) => void = () => {};
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof visibility) { visibility = callback; }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const fixture = TestBed.createComponent(TechStack);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const caption = () => root.querySelector('figcaption')?.textContent;
    const logo = () => root.querySelector('pre')?.textContent;
    const java = logo();
    visibility([{ isIntersecting: true }]);
    vi.advanceTimersByTime(850);
    fixture.detectChanges();
    const middle = logo();
    expect(middle).not.toBe(java);
    expect(middle?.split('\n')).toHaveLength(28);
    vi.advanceTimersByTime(149);
    fixture.detectChanges();
    expect(caption()).toBe('Java');
    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(caption()).toBe('TypeScript');
    expect(logo()).not.toBe(java);
    expect(logo()).not.toBe(middle);
    visibility([{ isIntersecting: false }]);
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(caption()).toBe('TypeScript');
    visibility([{ isIntersecting: true }]);
    vi.advanceTimersByTime(15 * 1000);
    fixture.detectChanges();
    expect(logo()).toBe(java);
  } finally {
    fixture.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('resumes the ASCII rotation when Angular replaces the visible figure', () => {
  vi.useFakeTimers();
  const observers = new Map<Element, (visible: boolean) => void>();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
    observe(element: Element) {
      observers.set(element, visible => this.notify([{ isIntersecting: visible }]));
    }
    disconnect() { observers.clear(); }
  });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  TestBed.overrideComponent(TechStack, {
    set: { template: `
      @if (en()) { <figure #art></figure> } @else { <figure #art></figure> }
      <figcaption>{{ tools[active()] }}</figcaption>
    ` },
  });
  const fixture = TestBed.createComponent(TechStack);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const original = root.querySelector('figure')!;
    observers.get(original)!(true);
    vi.advanceTimersByTime(800);
    fixture.componentRef.setInput('en', true);
    fixture.detectChanges();
    const replacement = root.querySelector('figure')!;
    expect(replacement).not.toBe(original);
    expect(observers.has(original)).toBe(false);
    observers.get(replacement)!(true);
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(root.querySelector('figcaption')?.textContent).toBe('TypeScript');
  } finally {
    fixture.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('brings the menu down and social bar up, then reveals the period after the last letter', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  const style = (selector: string) => root.querySelector<HTMLElement>(selector)!.style;
  const header = style('.intro header');
  const foot = style('.hero-foot');
  const period = style('.name-line .period');
  const entrance = enterHome(root).pause();
  try {
    expect(period.clipPath).toBe('circle(0%)');
    expect(header.transform).toContain('-100%');
    expect(header.opacity).toBe('0');
    expect(foot.transform).toContain('100%');
    expect(foot.opacity).toBe('0');
    expect(style('.reading-scale').opacity).toBe('0');

    entrance.time(.2);
    expect(Number(header.opacity)).toBeGreaterThan(0);
    expect(Number(header.opacity)).toBeLessThan(1);
    expect(Number(style('.lantern').opacity)).toBeGreaterThan(0);
    expect(foot.opacity).toBe('0');

    entrance.time(.65);
    expect(Number(foot.opacity)).toBeGreaterThan(0);
    expect(Number(foot.opacity)).toBeLessThan(1);
    const nameEnd = entrance.labels['nameComplete'];
    expect(nameEnd).toBeCloseTo(.68 + (root.querySelectorAll('.letter').length - 1) * .022);
    entrance.time(nameEnd - .01);
    expect(period.clipPath).toBe('circle(0%)');
    entrance.time(nameEnd + .05);
    expect(period.clipPath).toMatch(/^circle\([1-9]/);
    expect(period.transform).toBe('');
    entrance.progress(1);
    expect(period.clipPath).toBe('');
    expect(header.transform).toBe('');
    expect(header.opacity).toBe('');
    expect(foot.transform).toBe('');
  } finally {
    entrance.revert();
  }
});

it('hands off entrance transforms to the wipe when the visitor scrolls immediately', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  const entrance = enterHome(root).pause(.2);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(root.querySelector('#projects')!, 'getBoundingClientRect')
    .mockImplementation(() => new DOMRect(0, 1152 - scrollY, 1280, 720));
  const stop = watchHero(root, entrance);
  try {
    expect(entrance.progress()).toBeLessThan(1);
    vi.stubGlobal('scrollY', 144);
    window.dispatchEvent(new Event('scroll'));
    expect(entrance.progress()).toBe(1);
    for (const selector of ['.intro header', '.hero-foot', '.lantern', '.role', '.actions']) {
      const style = root.querySelector<HTMLElement>(selector)!.style;
      expect(style.transform).toBe('');
      expect(style.opacity).toBe('');
    }
    expect(root.querySelector<HTMLElement>('.period')!.style.clipPath).toBe('');
    expect(root.querySelector<HTMLElement>('.project-wipe')!.style.visibility).toBe('visible');
  } finally {
    stop();
    entrance.revert();
    vi.unstubAllGlobals();
  }
});

it('keeps the hero until full coverage and reverses at the same scroll positions', () => {
  expect(wipeProgress(-20, 500).scale).toBe(0);
  expect(wipeProgress(125, 500)).toEqual({ scale: .5, covered: false, wave: 0 });
  expect(wipeProgress(250, 500)).toEqual({ scale: 1, covered: true, wave: 0 });
  expect(wipeProgress(375, 500)).toEqual({ scale: 1, covered: true, wave: .5 });
  expect(wipeProgress(500, 500).wave).toBe(1);
  expect(wipeProgress(650, 500).wave).toBe(1);
  expect(wipeProgress(100, 500).covered).toBe(false);
});

it('uses one stop per short project and leaves the end of long sections reachable', () => {
  expect(sectionStops(720, 1440, 720)).toEqual([720]);
  expect(sectionStops(4000, 5290, 720)).toEqual([4000, 4570]);
  expect(sectionStops(0, 2300, 800)).toEqual([0, 680, 1360, 1500]);
});

it('uses the same reachable scroll position for the wave and the first project at high DPI', () => {
  vi.stubGlobal('devicePixelRatio', 2);
  try {
    expect(scrollPixel(1350.390625)).toBe(1350.5);
    expect(scrollPixel(1350.5)).toBe(1350.5);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('smooths coarse wheel input, reverses immediately and stops at the first project', () => {
  const root = document.createElement('main');
  root.innerHTML = '<div id="projects"><section class="story"></section><section class="story"></section></div>';
  vi.stubGlobal('scrollY', 0);
  vi.spyOn(root.querySelector('#projects')!, 'getBoundingClientRect')
    .mockImplementation(() => new DOMRect(0, 720 - scrollY, 1280, 720));
  const track = document.createElement('div');
  track.className = 'project-track';
  const projects = root.querySelector('#projects')!;
  track.append(...projects.children);
  projects.append(track);
  Object.defineProperty(track, 'clientWidth', { value: 1280 });
  track.scrollTo = vi.fn();
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation((options: number | ScrollToOptions) => {
    if (typeof options === 'object') vi.stubGlobal('scrollY', Math.round(options.top ?? 0));
  });
  const height = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3000);
  const quickTo = vi.spyOn(gsap, 'quickTo');
  const dispose = watchWheel(root);
  const glide = quickTo.mock.results[0].value.tween;
  const wheel = (deltaY: number) => window.dispatchEvent(new WheelEvent('wheel', { deltaY, cancelable: true }));
  try {
    expect(wheel(8)).toBe(true);
    expect(scroll).not.toHaveBeenCalled();
    expect(wheel(120)).toBe(false);
    glide.progress(.3);
    expect(scrollY).toBeGreaterThan(0);
    expect(scrollY).toBeLessThan(120);
    wheel(120);
    glide.progress(1);
    expect(scrollY).toBe(240);

    wheel(120);
    glide.progress(.3);
    const turn = scrollY;
    wheel(-60);
    glide.progress(1);
    expect(scrollY).toBe(turn - 60);

    wheel(900);
    glide.progress(1);
    expect(scrollY).toBe(720);
    expect(wheel(50)).toBe(false);
    expect(scrollY).toBe(720);
    wheel(-120);
    glide.progress(.3);
    window.dispatchEvent(new Event('keydown'));
    expect(glide.paused()).toBe(true);
    vi.stubGlobal('scrollY', 719);
    wheel(100);
    glide.progress(1);
    expect(scrollY).toBe(720);
    expect(wheel(-8)).toBe(true);
    wheel(90);
    expect(track.scrollTo).toHaveBeenCalledWith({ left: 1280 });
    track.scrollLeft = 1280;
    wheel(-90);
    expect(track.scrollTo).toHaveBeenLastCalledWith({ left: 0 });
  } finally {
    dispose();
    quickTo.mockRestore();
    scroll.mockRestore();
    height.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('holds the first project until the wave clears and pins it again in reverse', () => {
  const root = document.createElement('main');
  root.innerHTML = `<div id="top"><div class="intro"><div class="name-line"><span class="period"></span></div></div></div>
    <div class="project-wipe"><span></span><svg></svg></div><div id="projects"></div>`;
  const intro = root.querySelector<HTMLElement>('.intro')!;
  const wipe = root.querySelector<HTMLElement>('.project-wipe')!;
  const wave = wipe.querySelector('svg')!;
  const projects = root.querySelector<HTMLElement>('#projects')!;
  const held = () => projects.classList.contains('holding');
  vi.spyOn(projects, 'getBoundingClientRect')
    .mockImplementation(() => new DOMRect(0, 1152.375 - scrollY, 1280, 720));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const stop = watchHero(root);
  const pauseAt = (y: number) => {
    vi.stubGlobal('scrollY', y);
    window.dispatchEvent(new Event('scroll'));
    document.dispatchEvent(new Event('scrollend'));
  };
  const free = () => document.documentElement.classList.contains('scrolling-cover');
  try {
    const introHeight = vi.spyOn(intro, 'offsetHeight', 'get').mockReturnValue(innerHeight + 120);
    window.dispatchEvent(new Event('resize'));
    pauseAt(120);
    expect(intro.style.top).toBe('-120px');
    expect(intro.style.getPropertyValue('--expansion')).toBe('0');
    expect(wipe.style.visibility).not.toBe('visible');
    introHeight.mockRestore();
    window.dispatchEvent(new Event('resize'));
    pauseAt(240);
    const expansion = () => Number(intro.style.getPropertyValue('--expansion'));
    expect(expansion()).toBeCloseTo(240 / 576);
    expect(free()).toBe(true);
    expect(intro.style.visibility).not.toBe('hidden');
    expect(scroll).not.toHaveBeenCalled();
    expect(held()).toBe(false);
    pauseAt(576);
    expect(held()).toBe(true);
    expect(projects.style.getPropertyValue('--wave-travel')).toBe('576px');
    expect(projects.style.getPropertyValue('--wave-offset')).toBe('0.375px');
    expect(expansion()).toBe(1);
    expect(intro.style.visibility).toBe('hidden');
    expect(wipe.classList.contains('revealing')).toBe(true);
    pauseAt(864);
    const halfway = wave.style.transform;
    expect(halfway).toContain('-50%');
    expect(wipe.style.visibility).toBe('visible');
    expect(held()).toBe(true);
    pauseAt(1151);
    expect(held()).toBe(true);
    pauseAt(1152);
    expect(held()).toBe(false);
    expect(wipe.style.visibility).not.toBe('visible');
    expect(wave.style.transform).toContain('-100%');
    pauseAt(1200);
    expect(held()).toBe(false);
    expect(free()).toBe(false);
    pauseAt(864);
    expect(free()).toBe(true);
    expect(wave.style.transform).toBe(halfway);
    expect(held()).toBe(true);
    pauseAt(240);
    expect(held()).toBe(false);
    expect(expansion()).toBeCloseTo(240 / 576);
    pauseAt(0);
    expect(expansion()).toBe(0);
    expect(wipe.classList.contains('revealing')).toBe(false);
    expect(scroll).not.toHaveBeenCalled();
    expect(intro.style.visibility).not.toBe('hidden');
    pauseAt(864);
  } finally {
    stop();
    scroll.mockRestore();
    vi.unstubAllGlobals();
  }
  expect(free()).toBe(false);
  expect(held()).toBe(false);
  expect(projects.style.getPropertyValue('--wave-travel')).toBe('');
  expect(projects.style.getPropertyValue('--wave-offset')).toBe('');
});

it('finishes the wave without another wheel step and leaves the return under user control', () => {
  const root = document.createElement('main');
  root.innerHTML = `<div id="top"><div class="intro"><div class="name-line"><span class="period"></span></div></div></div>
    <div class="project-wipe"><span></span><svg></svg></div><div id="projects"></div>`;
  const projects = root.querySelector<HTMLElement>('#projects')!;
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(projects, 'getBoundingClientRect')
    .mockImplementation(() => new DOMRect(0, 1152 - scrollY, 1280, 720));
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation((options: number | ScrollToOptions) => {
    if (typeof options === 'object') vi.stubGlobal('scrollY', Math.round(options.top ?? 0));
    window.dispatchEvent(new Event('scroll'));
  });
  const quickTo = vi.spyOn(gsap, 'quickTo');
  const stop = watchHero(root);
  const glide = quickTo.mock.results[0].value.tween;
  const animate = vi.spyOn(gsap, 'to');
  const wheel = (deltaY: number) => window.dispatchEvent(new WheelEvent('wheel', { deltaY, cancelable: true }));
  try {
    wheel(480);
    glide.progress(1);
    expect(scrollY).toBe(480);
    expect(animate).not.toHaveBeenCalled();
    wheel(800);
    glide.progress(1);
    expect(scrollY).toBe(576);
    expect(animate).toHaveBeenCalledTimes(1);
    const wave = animate.mock.results[0].value;
    wave.progress(.5);
    expect(scrollY).toBe(864);
    expect(projects.classList.contains('holding')).toBe(true);
    expect(wheel(120)).toBe(false);
    expect(glide.isActive()).toBe(false);
    wave.progress(1);
    expect(scrollY).toBe(1152);
    expect(projects.classList.contains('holding')).toBe(false);
    wheel(-720);
    glide.progress(.2);
    expect(scrollY).toBeLessThan(1152);
    glide.progress(1);
    expect(scrollY).toBe(432);
    expect(animate).toHaveBeenCalledTimes(1);

    wheel(180);
    glide.progress(1);
    const replay = animate.mock.results[1].value;
    replay.progress(.5);
    wheel(-120);
    expect(replay.parent).toBeNull();
    glide.progress(1);
    expect(scrollY).toBe(744);

    const link = document.createElement('a');
    link.href = '#tech-stack';
    root.append(link);
    window.scrollTo({ top: 0 });
    root.addEventListener('click', event => event.preventDefault(), { once: true });
    link.click();
    window.scrollTo({ top: 720 });
    expect(animate).toHaveBeenCalledTimes(2);
  } finally {
    stop();
    animate.mockRestore();
    quickTo.mockRestore();
    scroll.mockRestore();
    vi.unstubAllGlobals();
  }
});
