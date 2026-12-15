import { watchPageSwipes } from './features/project-swipes';
import { readingPosition } from './features/reading-scale';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { gsap } from 'gsap';
import { TechStack } from './features/tech-stack';
import { scrollPixel, sectionStops, watchWheel } from './features/section-scroll';
import { enterHome, watchHero, wipeProgress } from './features/reveals';
import { App } from './app';

class ViewportStub {
  observe(_: Element) {}
  unobserve(_: Element) {}
  disconnect() {}
}
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', ViewportStub);
  TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Manual });
});
afterEach(() => { vi.unstubAllGlobals(); });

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
    const personId = 'https://www.moucchi.me/#emmanuel';
    expect(graph).toContainEqual(expect.objectContaining({
      '@type': 'Person', '@id': personId, name: 'Emmanuel Rafidinjanahary',
      givenName: 'Emmanuel', familyName: 'Rafidinjanahary', alternateName: 'Moucchi',
    }));
    expect(graph).toContainEqual(expect.objectContaining({
      '@type': 'ProfilePage', url, inLanguage: lang, mainEntity: { '@id': personId },
    }));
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

it('shares one SVG file across the header, projects, shortcuts and contact links', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  const sprites = Array.from(page.querySelectorAll('svg use'), use =>
    use.getAttribute('href')?.split('#')[0]);
  expect(new Set(sprites)).toEqual(new Set(['icons.svg']));
});

it('pairs each project with its own decorative symbol', () => {
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  const symbols = page.querySelectorAll('.project-art[aria-hidden="true"] .project-symbol use');
  expect(Array.from(symbols, icon => icon.getAttribute('href')?.split('#').pop()))
    .toEqual(['water', 'plane', 'capsule', 'wallet', 'wrench']);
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
  expect(Array.from(page.querySelectorAll('.gaming-scene source'), el => el.getAttribute('type')))
    .toEqual(['image/avif', 'image/webp']);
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
    unobserve() {}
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
    expect(observed.filter(el => !el.matches('.game-panel, .ascii-logo'))).toEqual(Array.from(root.querySelectorAll(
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
    constructor(callback: typeof notify, options?: IntersectionObserverInit) {
      if (options?.rootMargin?.startsWith('-')) notify = callback;
    }
    observe() {}
    unobserve() {}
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

it('rotates the ASCII technology logos every second and stops offscreen', async () => {
  vi.useFakeTimers();
  let visibility: (entries: { isIntersecting: boolean }[]) => void = () => {};
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof visibility, options?: IntersectionObserverInit) {
      if (!options?.rootMargin) visibility = callback;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  await TestBed.configureTestingModule({ imports: [TechStack] }).compileComponents();
  const fixture = TestBed.createComponent(TechStack);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const caption = () => root.querySelector('figcaption')?.textContent;
    const logo = () => root.querySelector('pre')?.textContent;
    const java = logo();
    expect(java?.split('\n')).toHaveLength(28);
    const [rotation] = await fixture.getDeferBlocks();
    await rotation.render(DeferBlockState.Complete);
    expect(logo()).toBe(java);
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

it('resumes the ASCII rotation when Angular replaces the visible figure', async () => {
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
      @if (en()) {
        <figure #art></figure>
        <ng-container [rotateLogos]="art" [tools]="tools" [(frame)]="frame" [(active)]="active" />
      } @else {
        <figure #art></figure>
        <ng-container [rotateLogos]="art" [tools]="tools" [(frame)]="frame" [(active)]="active" />
      }
      <figcaption>{{ tools[active()] }}</figcaption>
    ` },
  });
  await TestBed.configureTestingModule({ imports: [TechStack] }).compileComponents();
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
    const dotRect = vi.spyOn(root.querySelector('.period')!, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(312, 190, 8, 8));
    Object.defineProperty(wipe, 'clientWidth', { value: 390 });
    Object.defineProperty(wipe, 'clientHeight', { value: 710 });
    pauseAt(240);
    expect(wipe.querySelector('span')!.style.transform)
      .toContain('translate3d(316px,194px,0) translate(-50%,-50%)');
    const expansion = () => Number(intro.style.getPropertyValue('--expansion'));
    expect(expansion()).toBeCloseTo(240 / 576);
    pauseAt(310);
    expect(dotRect).toHaveBeenCalledTimes(1);
    expect(expansion()).toBeCloseTo(310 / 576);
    dotRect.mockReturnValue(new DOMRect(320, 198, 8, 8));
    window.dispatchEvent(new Event('resize'));
    expect(dotRect).toHaveBeenCalledTimes(2);
    expect(wipe.querySelector('span')!.style.transform).toContain('translate3d(324px,202px,0)');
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

it('plays both directions from one small wheel step and reverses either phase without jumping', () => {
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
  const animate = vi.spyOn(gsap, 'timeline');
  const wheel = (deltaY: number) => window.dispatchEvent(new WheelEvent('wheel', { deltaY, cancelable: true }));
  try {
    const intro = root.querySelector<HTMLElement>('.intro')!;
    const height = vi.spyOn(intro, 'offsetHeight', 'get').mockReturnValue(innerHeight + 120);
    window.dispatchEvent(new Event('resize'));
    wheel(60);
    glide.progress(1);
    expect(scrollY).toBe(60);
    expect(animate).not.toHaveBeenCalled();
    window.scrollTo({ top: 0 });
    height.mockRestore();
    window.dispatchEvent(new Event('resize'));

    const swipe = (type: string, clientY: number) => intro.dispatchEvent(Object.assign(
      new Event(type, { cancelable: true }), { touches: [{ clientX: 200, clientY }] }
    ));
    swipe('touchstart', 420);
    expect(swipe('touchmove', 325)).toBe(false);
    expect(scrollY).toBe(0);
    expect(animate).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('pointerdown'));
    animate.mockClear();

    expect(wheel(1)).toBe(false);
    expect(animate).toHaveBeenCalledTimes(1);
    const reveal = animate.mock.results[0].value;
    reveal.time(.32);
    expect(scrollY).toBe(288);
    expect(projects.classList.contains('holding')).toBe(false);
    expect(wheel(800)).toBe(false);
    expect(animate).toHaveBeenCalledTimes(1);
    reveal.time(.64);
    expect(scrollY).toBe(576);
    expect(projects.classList.contains('holding')).toBe(true);
    reveal.time(1.03);
    expect(scrollY).toBe(864);
    expect(glide.isActive()).toBe(false);
    reveal.progress(1);
    expect(scrollY).toBe(1152);
    expect(projects.classList.contains('holding')).toBe(false);

    expect(wheel(-1)).toBe(false);
    const back = animate.mock.results[1].value;
    back.time(.39);
    expect(scrollY).toBe(864);
    expect(projects.classList.contains('holding')).toBe(true);
    expect(wheel(-800)).toBe(false);
    expect(animate).toHaveBeenCalledTimes(2);
    back.time(.78);
    expect(scrollY).toBe(576);
    back.time(1.10);
    expect(scrollY).toBe(288);
    expect(intro.style.visibility).toBe('');
    back.progress(1);
    expect(scrollY).toBe(0);
    expect(intro.style.getPropertyValue('--expansion')).toBe('0');
    expect(projects.classList.contains('holding')).toBe(false);

    animate.mockClear();
    wheel(180);
    const replay = animate.mock.results[0].value;
    replay.time(.32);
    wheel(-120);
    expect(replay.parent).toBeNull();
    expect(scrollY).toBe(288);
    const shrink = animate.mock.results[1].value;
    shrink.progress(.5);
    expect(scrollY).toBe(144);
    wheel(1);
    expect(shrink.parent).toBeNull();
    const resume = animate.mock.results[2].value;
    resume.progress(.8);
    expect(scrollY).toBeGreaterThan(576);
    wheel(-1);
    expect(resume.parent).toBeNull();
    animate.mock.results[3].value.progress(1);
    expect(scrollY).toBe(0);

    animate.mockClear();
    window.scrollTo({ top: 4 });
    animate.mock.results[0].value.progress(1);
    expect(scrollY).toBe(1152);
    window.scrollTo({ top: 1148 });
    animate.mock.results[1].value.progress(1);
    expect(scrollY).toBe(0);
    animate.mockClear();

    for (const key of ['End', 'Tab']) {
      window.scrollTo({ top: 0 });
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      window.scrollTo({ top: 120 });
      expect(animate).not.toHaveBeenCalled();
      document.dispatchEvent(new Event('scrollend'));
    }

    const link = document.createElement('a');
    link.href = '#tech-stack';
    root.append(link);
    window.scrollTo({ top: 0 });
    root.addEventListener('click', event => event.preventDefault(), { once: true });
    link.click();
    window.scrollTo({ top: 720 });
    expect(animate).not.toHaveBeenCalled();
  } finally {
    stop();
    animate.mockRestore();
    quickTo.mockRestore();
    scroll.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('includes horizontal projects in the vertical reading scale', () => {
  const points = [
    { y: 0, name: 'Moucchi' },
    { y: 800, name: 'RANEW', slide: 0 },
    { y: 800, name: 'ADEMA', slide: 1 },
    { y: 1600, name: 'Tech stack' },
  ];
  expect(readingPosition(points, 400, 1)).toBe(.5);
  expect(readingPosition(points, 800, .5)).toBe(1.5);
  expect(readingPosition(points, 800, 1)).toBe(2);
  expect(readingPosition(points, 1200, 1)).toBe(2.5);
  expect(readingPosition(points, 1600, 0)).toBe(3);
  const tall = points.map(point => point.slide === undefined ? point : { ...point, bottom: 1100 });
  expect(readingPosition(tall, 1100, 0)).toBe(1);
  expect(readingPosition(tall, 1100, 1)).toBe(2);
  expect(readingPosition(tall, 1350, 1)).toBe(2.5);
});

it('routes vertical swipes through all projects, preserving horizontal gestures and both exits', () => {
  const projects = document.createElement('div');
  const track = document.createElement('div');
  projects.append(track);
  for (let i = 0; i < 5; i++) track.append(document.createElement('section'));
  Object.defineProperty(track, 'clientWidth', { value: 390 });
  track.scrollTo = vi.fn((options?: number | ScrollToOptions) => {
    if (typeof options === 'object') track.scrollLeft = options.left ?? 0;
  });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('scrollY', 1000);
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation((options: number | ScrollToOptions) => {
    if (typeof options === 'object') vi.stubGlobal('scrollY', options.top);
  });
  let overflow = 0;
  vi.spyOn(projects, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 1000 - scrollY, 390, innerHeight + overflow));
  const next = vi.fn(() => 2000);
  const stop = watchPageSwipes(projects, projects, track, next);
  const swipe = (dy: number, dx = 0) => {
    const send = (type: string, x: number, y: number) => projects.dispatchEvent(Object.assign(
      new Event(type, { cancelable: true }), { touches: [{ clientX: x, clientY: y }] }
    ));
    send('touchstart', 100, 300);
    const native = send('touchmove', 100 - dx, 300 - dy);
    send('touchend', 0, 0);
    return native;
  };
  try {
    expect(swipe(-80)).toBe(true);
    expect(swipe(10, 100)).toBe(true);
    swipe(8);
    expect(track.scrollLeft).toBe(0);
    for (let i = 1; i < 5; i++) {
      expect(swipe(100)).toBe(false);
      expect(track.scrollLeft).toBe(i * 390);
      expect(scrollY).toBe(1000);
    }
    expect(swipe(100)).toBe(true);
    expect(swipe(-90)).toBe(false);
    expect(track.scrollLeft).toBe(3 * 390);
    overflow = 160;
    swipe(100);
    expect(scrollY).toBe(1160);
    expect(track.scrollLeft).toBe(3 * 390);
    swipe(100);
    expect(scrollY).toBe(1000);
    expect(track.scrollLeft).toBe(4 * 390);

    overflow = 0;
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const tween = vi.spyOn(gsap, 'to');
    try {
      expect(swipe(80)).toBe(false);
      expect(next).toHaveBeenLastCalledWith(1);
      expect(tween).toHaveBeenCalledWith(document.documentElement, expect.objectContaining({
        scrollTo: { y: 2000, autoKill: true },
      }));
      tween.mock.results[0].value.kill();
    } finally {
      tween.mockRestore();
    }
  } finally {
    stop();
    scroll.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('returns from the first project with one swipe and restores the top on a short screen', () => {
  const root = document.createElement('main');
  root.innerHTML = `<div id="top"><div class="intro"><div class="name-line"><span class="period"></span></div></div></div>
    <div class="project-wipe"><span></span><svg></svg></div>
    <div id="projects"><div class="project-track"><section></section><section></section></div></div>`;
  const projects = root.querySelector<HTMLElement>('#projects')!;
  const track = root.querySelector<HTMLElement>('.project-track')!;
  vi.stubGlobal('scrollY', 1000);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(root.querySelector<HTMLElement>('.intro')!, 'offsetHeight', 'get').mockReturnValue(innerHeight + 100);
  vi.spyOn(projects, 'getBoundingClientRect')
    .mockImplementation(() => new DOMRect(0, 1000 - scrollY, 390, innerHeight + 100));
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation((options: number | ScrollToOptions) => {
    if (typeof options === 'object') vi.stubGlobal('scrollY', Math.round(options.top ?? 0));
    window.dispatchEvent(new Event('scroll'));
  });
  const stop = watchHero(root);
  const animate = vi.spyOn(gsap, 'timeline');
  const swipe = (dx = 0) => {
    const touch = (type: string, x: number, y: number) => track.dispatchEvent(Object.assign(
      new Event(type, { bubbles: true, cancelable: true }), { touches: [{ clientX: x, clientY: y }] }
    ));
    touch('touchstart', 100, 300);
    return touch('touchmove', 100 + dx, 350);
  };
  try {
    track.scrollLeft = 390;
    expect(swipe()).toBe(true);
    track.scrollLeft = 0;
    expect(swipe(90)).toBe(true);
    vi.stubGlobal('scrollY', 1100);
    expect(swipe()).toBe(true);
    expect(animate).not.toHaveBeenCalled();
    vi.stubGlobal('scrollY', 1000);
    expect(swipe()).toBe(false);
    const back = animate.mock.results[0].value;
    back.time(.78);
    expect(scrollY).toBe(550);
    back.time(1.42);
    expect(scrollY).toBe(100);
    back.progress(1);
    expect(scrollY).toBe(0);
    expect(animate).toHaveBeenCalledTimes(1);
  } finally {
    stop();
    animate.mockRestore();
    scroll.mockRestore();
    vi.unstubAllGlobals();
  }
});
