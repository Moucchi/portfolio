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
const introKey = 'moucchi-intro-v1';

@Component({
  selector: 'home',
  templateUrl: './home.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly asciiPortrait = asciiPortrait;
  protected readonly displayedTitle = signal(titles[0]);
  private readonly loader = viewChild.required<ElementRef<HTMLElement>>('loader');
  private readonly loaderBar = viewChild.required<ElementRef<HTMLElement>>('loaderBar');
  private readonly introCopy = viewChild.required<ElementRef<HTMLElement>>('introCopy');
  private readonly portrait = viewChild.required<ElementRef<HTMLElement>>('portrait');

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (typeof window.matchMedia !== 'function') return;

      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const delay = this.shouldPlayIntro() ? this.playIntro() : 0;
        this.playTypewriter(delay);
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

  private shouldPlayIntro(): boolean {
    try {
      if (localStorage.getItem(introKey)) return false;
      localStorage.setItem(introKey, '1');
    } catch {
    }
    return true;
  }

  private playIntro(): number {
    const loader = this.loader().nativeElement;
    const copy = this.introCopy().nativeElement;
    const portrait = this.portrait().nativeElement;
    const timeline = gsap.timeline({ defaults: { ease: 'power2.out' } });

    timeline
      .set(loader, { display: 'grid' })
      .fromTo(this.loaderBar().nativeElement, { scaleX: 0 }, { scaleX: 1, duration: 0.48 })
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.43, ease: 'power3.inOut' })
      .set(loader, { display: 'none' })
      .from(copy, { y: 22, opacity: 0, duration: 0.5 }, '-=0.25')
      .fromTo(portrait, { clipPath: 'inset(0 100% 0 0)' }, {
        clipPath: 'inset(0)', duration: 0.7,
      }, '<');

    return timeline.duration();
  }

  private playTypewriter(delay: number): void {
    const timeline = gsap.timeline({ delay, repeat: -1, defaults: { ease: 'none' } });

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
