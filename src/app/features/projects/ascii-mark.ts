import { afterNextRender, DestroyRef, Directive, ElementRef, inject, signal } from '@angular/core';
import { watchScatter } from './ascii-scatter';

@Directive({
  selector: '[asciiMark]',
  host: { '[attr.data-entry]': 'entry()' },
})
export class AsciiMark {
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  protected readonly entry = signal<'waiting' | 'entering' | null>(null);

  constructor() {
    afterNextRender(() => {
      const image = this.host.querySelector('img');
      const canvas = this.host.querySelector('canvas');
      const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (!image || !motion) return;
      if (!motion.matches && window.IntersectionObserver) this.watchEntrance(image, motion);
      if (canvas) this.destroyRef.onDestroy(watchScatter(this.host, image, canvas, motion));
    });
  }

  private watchEntrance(image: HTMLImageElement, motion: MediaQueryList): void {
    const threshold = 0.2;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let visible = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries.at(-1);
        visible = !!latest?.isIntersecting && latest.intersectionRatio >= threshold;
        reveal();
      },
      { threshold },
    );
    const disconnect = () => {
      observer.disconnect();
      controller.abort();
    };
    const finish = () => {
      disconnect();
      this.entry.set(null);
    };
    const reveal = () => {
      if (!visible || !image.complete || this.entry() !== 'waiting') return;
      if (!image.naturalWidth) return finish();
      observer.disconnect();
      this.entry.set('entering');
    };

    this.entry.set('waiting');
    image.addEventListener('load', reveal, options);
    image.addEventListener('error', finish, options);
    motion.addEventListener('change', finish, options);
    this.host.addEventListener(
      'animationend',
      (event) => {
        if (event.animationName === 'project-enter') finish();
      },
      options,
    );
    observer.observe(this.host);
    this.destroyRef.onDestroy(disconnect);
  }
}
