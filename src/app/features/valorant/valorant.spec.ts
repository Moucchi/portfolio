import { TestBed } from '@angular/core/testing';
import { gsap } from 'gsap';
import { isStats } from './stats';
import { Valorant, valorantStats } from './valorant';
import { mockViewport } from '../../testing/viewport';
import { vi } from 'vitest';

const sample = {
  rank: 'Gold 3',
  season: 'v26a4',
  games: 8,
  wins: 5,
  sample: 6,
  kd: 1.2,
  asOf: '2026-10-03',
};

function scoreboard({ reduced = false, kd = sample.kd as number | null } = {}) {
  mockViewport();
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  vi.stubGlobal('matchMedia', () => motion);
  type Notify = (entries: { isIntersecting: boolean; intersectionRatio: number }[]) => void;
  let notify: Notify = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private readonly callback: Notify) {}
      observe(element: Element) {
        if (element.matches('.stats')) notify = this.callback;
      }
      unobserve() {}
      disconnect() {}
    },
  );
  TestBed.overrideProvider(valorantStats, { useValue: { ...sample, kd } });
  const fixture = TestBed.createComponent(Valorant);
  fixture.componentRef.setInput('en', false);
  const root: HTMLElement = fixture.nativeElement;
  const tween = vi.spyOn(gsap, 'to');
  fixture.detectChanges();
  return {
    fixture,
    tween,
    motion,
    show: (ratio: number) => notify([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]),
    read() {
      fixture.detectChanges();
      return Array.from(root.querySelectorAll('dd'), (dd) =>
        dd.textContent.trim().replace(/\s/g, ''),
      );
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('counts up once from zero to the snapshot and keeps the final values accessible', () => {
  const board = scoreboard();
  board.show(0.05);
  expect(board.tween).not.toHaveBeenCalled();
  expect(board.read()).toEqual(['Or3', '0', '0%', '0,00']);
  const root: HTMLElement = board.fixture.nativeElement;
  expect(root.querySelector('dd[aria-label]')?.getAttribute('aria-label')).toBe('8');
  board.show(1);
  const animation: gsap.core.Tween = board.tween.mock.results[0].value;
  animation.pause().progress(0.5);
  expect(board.read()).toEqual(['Or3', '4', '31,3%', '0,60']);
  board.fixture.componentRef.setInput('en', true);
  expect(board.read()).toEqual(['Gold3', '4', '31.3%', '0.60']);
  animation.progress(1);
  board.show(0);
  board.show(1);
  expect(board.tween).toHaveBeenCalledOnce();
  expect(board.read()).toEqual(['Gold3', '8', '62.5%', '1.20']);
});

it('finishes immediately on reduced motion and never invents a missing ratio', () => {
  const board = scoreboard({ kd: null });
  board.show(1);
  expect(board.read().at(-1)).toBe('—');
  board.motion.matches = true;
  board.motion.dispatchEvent(new Event('change'));
  expect(board.read()).toEqual(['Or3', '8', '62,5%', '—']);
});

it('shows the final scores without a tween for reduced motion', () => {
  const board = scoreboard({ reduced: true });
  board.show(1);
  expect(board.tween).not.toHaveBeenCalled();
  expect(board.read()).toEqual(['Or3', '8', '62,5%', '1,20']);
});

it('displays the refreshed act and the K/D sample in both languages', async () => {
  mockViewport();
  try {
    TestBed.overrideProvider(valorantStats, { useValue: sample });
    await TestBed.configureTestingModule({ imports: [Valorant] }).compileComponents();
    const fixture = TestBed.createComponent(Valorant);
    const root: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('en', false);
    fixture.detectChanges();
    expect(root.textContent).toContain('Or 3');
    expect(root.textContent).toContain('V26 Acte IV');
    expect(root.textContent).toContain('62,5');
    expect(root.textContent).toContain('6 parties');
    expect(root.textContent).toContain('1,20');
    expect(root.querySelector('time')?.dateTime).toBe(sample.asOf);
    fixture.componentRef.setInput('en', true);
    fixture.detectChanges();
    expect(root.textContent).toContain('Gold 3');
    expect(root.textContent).toContain('62.5%');
    expect(root.textContent).toContain('6 matches');
    expect(root.textContent).toContain('1.20');
    expect(root.querySelector('a')?.hostname).toBe('tracker.gg');
  } finally {
    vi.unstubAllGlobals();
  }
});

it('rejects bogus data before prerendering', () => {
  for (const invalid of [
    { rank: '<html>' },
    { season: 'v26a9' },
    { kd: Infinity },
    { games: 0 },
    { sample: 9 },
    { asOf: '2026-02-30' },
  ]) {
    expect(isStats({ ...sample, ...invalid })).toBe(false);
  }
});
