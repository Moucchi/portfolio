import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef,
  ElementRef, inject, input, signal, viewChild,
} from '@angular/core';
import { gsap } from 'gsap';

@Component({
  selector: 'home',
  templateUrl: './home.html',
  styleUrl: './home.css',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  readonly en = input(false);
  readonly page = input('');
  protected readonly lanternSizes = [
    '(min-width: 540px) and (max-height: 500px) min(37vw, 68svh)',
    '(max-width: 760px) and (max-height: 830px) min(77vw, clamp(7rem, 100svh - 28rem, 21rem))',
    '(max-width: 760px) min(85vw, clamp(9rem, 100svh - 30rem, 24rem))',
    'min(47vw, 48.25rem, max(22rem, 73svh))',
  ].join(', ');
  protected readonly titles = [
    'Full-stack Developer.',
    'Java & Angular Fullstack Developer.',
    'IoT Enthusiast.',
    'AI Evangelist.',
    'Valorant & Path of Exile 2 Enjoyer.',
  ];
  protected readonly displayedTitle = signal(this.titles[0]);
  protected readonly blinking = signal(false);
  protected readonly nameLines = ['Emmanuel', 'Rafidinjanahary'];
  private readonly introCopy = viewChild.required<ElementRef<HTMLElement>>('introCopy');

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) return;
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const copy = this.introCopy().nativeElement;
        const typing = typewriter(this.titles, (title, resting) => {
          this.displayedTitle.set(title);
          this.blinking.set(resting);
        });
        const observer = new IntersectionObserver(([entry]) => {
          typing.paused(!entry.isIntersecting);
        });
        observer.observe(copy);
        return () => {
          observer.disconnect();
          this.displayedTitle.set(this.titles[0]);
          this.blinking.set(false);
        };
      });
      destroy.onDestroy(() => media.revert());
    });
  }
}

export function typewriter(titles: readonly string[], display: (text: string, resting: boolean) => void) {
  const timeline = gsap.timeline({ repeat: -1, defaults: { ease: 'none' } });
  titles.forEach(title => {
    const cursor = { length: 0 };
    const render = () => display(title.slice(0, Math.round(cursor.length)), cursor.length === title.length);
    timeline
      .to(cursor, { length: title.length, duration: title.length * .045, onUpdate: render })
      .to(cursor, { length: 0, duration: title.length * .022, delay: 2.6, onUpdate: render });
  });
  return timeline;
}
