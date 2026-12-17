import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { mockViewport } from '../testing/viewport';
import { gsap } from 'gsap';
import { App } from '../app';
import { watchPageSwipes } from './project-swipes';
import { readingPosition } from './reading-scale';
import { scrollPixel, sectionStops, watchWheel } from './section-scroll';
import { enterHome, watchHero, wipeProgress } from './reveals';

beforeEach(mockViewport);
afterEach(() => vi.unstubAllGlobals());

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

    entrance.time(0.2);
    expect(Number(header.opacity)).toBeGreaterThan(0);
    expect(Number(header.opacity)).toBeLessThan(1);
    expect(Number(style('.lantern').opacity)).toBeGreaterThan(0);
    expect(foot.opacity).toBe('0');

    entrance.time(0.65);
    expect(Number(foot.opacity)).toBeGreaterThan(0);
    expect(Number(foot.opacity)).toBeLessThan(1);
    const nameEnd = entrance.labels['nameComplete'];
    expect(nameEnd).toBeCloseTo(0.68 + (root.querySelectorAll('.letter').length - 1) * 0.022);
    entrance.time(nameEnd - 0.01);
    expect(period.clipPath).toBe('circle(0%)');
    entrance.time(nameEnd + 0.05);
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
  const entrance = enterHome(root).pause(0.2);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(root.querySelector('#projects')!, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 1152 - scrollY, 1280, 720),
  );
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
  expect(wipeProgress(125, 500)).toEqual({ scale: 0.5, covered: false, wave: 0 });
  expect(wipeProgress(250, 500)).toEqual({ scale: 1, covered: true, wave: 0 });
  expect(wipeProgress(375, 500)).toEqual({ scale: 1, covered: true, wave: 0.5 });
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
  root.innerHTML =
    '<div id="projects"><section class="story"></section><section class="story"></section></div>';
  vi.stubGlobal('scrollY', 0);
  vi.spyOn(root.querySelector('#projects')!, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 720 - scrollY, 1280, 720),
  );
  const track = document.createElement('div');
  track.className = 'project-track';
  const projects = root.querySelector('#projects')!;
  track.append(...projects.children);
  projects.append(track);
  Object.defineProperty(track, 'clientWidth', { value: 1280 });
  track.scrollTo = vi.fn();
  const scroll = vi
    .spyOn(window, 'scrollTo')
    .mockImplementation((options: number | ScrollToOptions) => {
      if (typeof options === 'object') vi.stubGlobal('scrollY', Math.round(options.top ?? 0));
    });
  const height = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3000);
  const quickTo = vi.spyOn(gsap, 'quickTo');
  const dispose = watchWheel(root);
  const glide = quickTo.mock.results[0].value.tween;
  const wheel = (deltaY: number) =>
    window.dispatchEvent(new WheelEvent('wheel', { deltaY, cancelable: true }));
  try {
    expect(wheel(8)).toBe(true);
    expect(scroll).not.toHaveBeenCalled();
    expect(wheel(120)).toBe(false);
    glide.progress(0.3);
    expect(scrollY).toBeGreaterThan(0);
    expect(scrollY).toBeLessThan(120);
    wheel(120);
    glide.progress(1);
    expect(scrollY).toBe(240);

    wheel(120);
    glide.progress(0.3);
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
    glide.progress(0.3);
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
  vi.spyOn(projects, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 1152.375 - scrollY, 1280, 720),
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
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
    const dotRect = vi
      .spyOn(root.querySelector('.period')!, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(312, 190, 8, 8));
    Object.defineProperty(wipe, 'clientWidth', { value: 390 });
    Object.defineProperty(wipe, 'clientHeight', { value: 710 });
    pauseAt(240);
    expect(wipe.querySelector('span')!.style.transform).toContain(
      'translate3d(316px,194px,0) translate(-50%,-50%)',
    );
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
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(projects, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 1152 - scrollY, 1280, 720),
  );
  const scroll = vi
    .spyOn(window, 'scrollTo')
    .mockImplementation((options: number | ScrollToOptions) => {
      if (typeof options === 'object') vi.stubGlobal('scrollY', Math.round(options.top ?? 0));
      window.dispatchEvent(new Event('scroll'));
    });
  const quickTo = vi.spyOn(gsap, 'quickTo');
  const stop = watchHero(root);
  const glide = quickTo.mock.results[0].value.tween;
  const animate = vi.spyOn(gsap, 'timeline');
  const wheel = (deltaY: number) =>
    window.dispatchEvent(new WheelEvent('wheel', { deltaY, cancelable: true }));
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

    const swipe = (type: string, clientY: number) =>
      intro.dispatchEvent(
        Object.assign(new Event(type, { cancelable: true }), {
          touches: [{ clientX: 200, clientY }],
        }),
      );
    swipe('touchstart', 420);
    expect(swipe('touchmove', 325)).toBe(false);
    expect(scrollY).toBe(0);
    expect(animate).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('pointerdown'));
    animate.mockClear();

    expect(wheel(1)).toBe(false);
    expect(animate).toHaveBeenCalledTimes(1);
    const reveal = animate.mock.results[0].value;
    reveal.time(0.32);
    expect(scrollY).toBe(288);
    expect(projects.classList.contains('holding')).toBe(false);
    expect(wheel(800)).toBe(false);
    expect(animate).toHaveBeenCalledTimes(1);
    reveal.time(0.64);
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
    back.time(0.39);
    expect(scrollY).toBe(864);
    expect(projects.classList.contains('holding')).toBe(true);
    expect(wheel(-800)).toBe(false);
    expect(animate).toHaveBeenCalledTimes(2);
    back.time(0.78);
    expect(scrollY).toBe(576);
    back.time(1.1);
    expect(scrollY).toBe(288);
    expect(intro.style.visibility).toBe('');
    back.progress(1);
    expect(scrollY).toBe(0);
    expect(intro.style.getPropertyValue('--expansion')).toBe('0');
    expect(projects.classList.contains('holding')).toBe(false);

    animate.mockClear();
    wheel(180);
    const replay = animate.mock.results[0].value;
    replay.time(0.32);
    wheel(-120);
    expect(replay.parent).toBeNull();
    expect(scrollY).toBe(288);
    const shrink = animate.mock.results[1].value;
    shrink.progress(0.5);
    expect(scrollY).toBe(144);
    wheel(1);
    expect(shrink.parent).toBeNull();
    const resume = animate.mock.results[2].value;
    resume.progress(0.8);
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
    root.addEventListener('click', (event) => event.preventDefault(), { once: true });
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
  expect(readingPosition(points, 400, 1)).toBe(0.5);
  expect(readingPosition(points, 800, 0.5)).toBe(1.5);
  expect(readingPosition(points, 800, 1)).toBe(2);
  expect(readingPosition(points, 1200, 1)).toBe(2.5);
  expect(readingPosition(points, 1600, 0)).toBe(3);
  const tall = points.map((point) =>
    point.slide === undefined ? point : { ...point, bottom: 1100 },
  );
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
  const scroll = vi
    .spyOn(window, 'scrollTo')
    .mockImplementation((options: number | ScrollToOptions) => {
      if (typeof options === 'object') vi.stubGlobal('scrollY', options.top);
    });
  let overflow = 0;
  vi.spyOn(projects, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 1000 - scrollY, 390, innerHeight + overflow),
  );
  const next = vi.fn(() => 2000);
  const stop = watchPageSwipes(projects, projects, track, next);
  const swipe = (dy: number, dx = 0) => {
    const send = (type: string, x: number, y: number) =>
      projects.dispatchEvent(
        Object.assign(new Event(type, { cancelable: true }), {
          touches: [{ clientX: x, clientY: y }],
        }),
      );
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
      expect(tween).toHaveBeenCalledWith(
        document.documentElement,
        expect.objectContaining({
          scrollTo: { y: 2000, autoKill: true },
        }),
      );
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
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(root.querySelector<HTMLElement>('.intro')!, 'offsetHeight', 'get').mockReturnValue(
    innerHeight + 100,
  );
  vi.spyOn(projects, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 1000 - scrollY, 390, innerHeight + 100),
  );
  const scroll = vi
    .spyOn(window, 'scrollTo')
    .mockImplementation((options: number | ScrollToOptions) => {
      if (typeof options === 'object') vi.stubGlobal('scrollY', Math.round(options.top ?? 0));
      window.dispatchEvent(new Event('scroll'));
    });
  const stop = watchHero(root);
  const animate = vi.spyOn(gsap, 'timeline');
  const swipe = (dx = 0) => {
    const touch = (type: string, x: number, y: number) =>
      track.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
          touches: [{ clientX: x, clientY: y }],
        }),
      );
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
    back.time(0.78);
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
