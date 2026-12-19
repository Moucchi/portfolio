import { NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  InjectionToken,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { gsap } from 'gsap';
import snapshot from '../../../../public/valorant.json';
import { isStats, type ValorantStats } from './stats';

export const valorantStats = new InjectionToken<ValorantStats>('Valorant stats', {
  factory: () => {
    if (!isStats(snapshot)) throw new Error('Invalid Valorant snapshot');
    return snapshot;
  },
});

const ranks: Record<string, string> = {
  Iron: 'Fer',
  Silver: 'Argent',
  Gold: 'Or',
  Platinum: 'Platine',
  Diamond: 'Diamant',
  Immortal: 'Immortel',
  Unranked: 'Non classé',
};
const acts = ['I', 'II', 'III', 'IV', 'V', 'VI'];

function formatStats(stats: ValorantStats, en: boolean) {
  const locale = en ? 'en-GB' : 'fr-FR';
  const [episode, act] = stats.season.toUpperCase().split('A');
  const season = episode + (en ? ' Act ' : ' Acte ') + acts[Number(act) - 1];
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(stats.asOf));
  const rank = en ? stats.rank : stats.rank.replace(/^[a-z]+/i, (key) => ranks[key] ?? key);
  const percentage = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const ratio = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const counts = (progress: number) => ({
    games: Math.round(stats.games * progress),
    rate: percentage.format((stats.wins / stats.games) * progress),
    kd: stats.kd === null ? '—' : ratio.format(stats.kd * progress),
  });
  const sample = en
    ? stats.sample === 1
      ? '1 match'
      : stats.sample + ' matches'
    : stats.sample === 1
      ? '1 partie'
      : stats.sample + ' parties';
  return { rank, season, date, sample, counts, totals: counts(1) };
}

@Component({
  selector: '[appValorant]',
  imports: [NgOptimizedImage],
  templateUrl: './valorant.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Valorant {
  readonly en = input.required<boolean>();
  private readonly scoreboard = viewChild.required<ElementRef<HTMLDListElement>>('scoreboard');
  private readonly progress = signal(1);
  protected readonly stats = inject(valorantStats);
  protected readonly view = computed(() => formatStats(this.stats, this.en()));
  protected readonly counts = computed(() => this.view().counts(this.progress()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (!motion || motion.matches || !window.IntersectionObserver) return;

      const threshold = 0.3;
      const counter = { value: 0 };
      let tween: gsap.core.Tween | undefined;
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries.at(-1);
          if (
            !entry?.isIntersecting ||
            entry.intersectionRatio < threshold ||
            tween ||
            motion.matches
          )
            return;
          observer.disconnect();
          tween = gsap.to(counter, {
            value: 1,
            delay: 0.18,
            duration: 1.35,
            ease: 'power1.inOut',
            onUpdate: () => this.progress.set(counter.value),
            onComplete: finish,
          });
        },
        { threshold },
      );
      const dispose = () => {
        observer.disconnect();
        motion.removeEventListener('change', finish);
        tween?.kill();
      };
      const finish = () => {
        dispose();
        this.progress.set(1);
      };
      this.progress.set(0);
      motion.addEventListener('change', finish);
      observer.observe(this.scoreboard().nativeElement);
      destroyRef.onDestroy(dispose);
    });
  }
}
