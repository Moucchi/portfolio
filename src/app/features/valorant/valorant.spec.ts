import { TestBed } from '@angular/core/testing';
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
