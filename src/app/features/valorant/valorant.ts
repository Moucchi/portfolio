import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  InjectionToken,
  input,
} from '@angular/core';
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
  const rate = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
    stats.wins / stats.games,
  );
  const kd = stats.kd === null ? '—' : stats.kd.toFixed(2).replace('.', en ? '.' : ',');
  const sample = en
    ? stats.sample === 1
      ? '1 match'
      : stats.sample + ' matches'
    : stats.sample === 1
      ? '1 partie'
      : stats.sample + ' parties';
  return { rank, season, date, rate, kd, sample };
}

@Component({
  selector: '[appValorant]',
  imports: [NgOptimizedImage],
  templateUrl: './valorant.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Valorant {
  readonly en = input.required<boolean>();
  protected readonly stats = inject(valorantStats);
  protected readonly view = computed(() => formatStats(this.stats, this.en()));
}
