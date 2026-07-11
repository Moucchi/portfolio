import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { gsap } from 'gsap';
import { asciiPortrait } from './ascii-portrait';

const titles = ['Full stack web-developer', 'Data scientist', 'Valorant maniac.'];

@Component({
  selector: 'home',
  templateUrl: './home.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly asciiPortrait = asciiPortrait;
  protected readonly displayedTitle = signal(titles[0]);
  private readonly portrait = viewChild.required<ElementRef<HTMLElement>>('portrait');

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (typeof window.matchMedia !== 'function') return;

      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        this.playTypewriter();
        return () => this.displayedTitle.set(titles[0]);
      });
      destroyRef.onDestroy(() => media.revert());
    });
  }

  protected moveHighlight(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;

    const portrait = this.portrait().nativeElement;
    const bounds = portrait.getBoundingClientRect();
    portrait.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
    portrait.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
  }

  private playTypewriter(): void {
    const timeline = gsap.timeline({ repeat: -1, defaults: { ease: 'none' } });

    for (const title of titles) {
      const state = { length: 0 };
      const updateTitle = () => this.displayedTitle.set(title.slice(0, Math.round(state.length)));
      timeline
        .set(state, { length: 0 })
        .call(updateTitle)
        .to(state, { length: title.length, duration: title.length * 0.08, onUpdate: updateTitle })
        .to({}, { duration: 1.2 })
        .to(state, { length: 0, duration: title.length * 0.04, onUpdate: updateTitle });
    }
  }
}
