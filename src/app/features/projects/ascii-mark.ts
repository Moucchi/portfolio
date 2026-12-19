import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  type OnDestroy,
  signal,
} from '@angular/core';
import { gsap } from 'gsap';

@Directive({
  selector: '[asciiMark]',
  host: {
    '[attr.data-entry]': 'entry()',
    '(pointerenter)': 'start($event)',
    '(pointermove)': 'aim($event)',
    '(pointerleave)': 'stop()',
    '(pointercancel)': 'stop()',
  },
})
export class AsciiMark implements OnDestroy {
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  protected readonly entry = signal<'waiting' | 'entering' | null>(null);
  private animation?: gsap.core.Tween;
  private centre = 0.5;

  constructor() {
    afterNextRender(() => {
      const image = this.host.querySelector('img');
      const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (!image || !motion || motion.matches || !window.IntersectionObserver) return;
      this.watchEntrance(image, motion);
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

  protected aim(event: PointerEvent) {
    const rect = this.host.getBoundingClientRect();
    this.centre = rect.height ? (event.clientY - rect.top) / rect.height : 0.5;
  }

  protected start(event: PointerEvent) {
    const image = this.host.querySelector('img');
    if (!image?.naturalWidth || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const canvas = this.host.querySelector('canvas');
    if (!canvas || !this.host.clientWidth) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.stop();
    this.aim(event);
    const size = Math.min(1280, Math.round(this.host.clientWidth * devicePixelRatio));
    const gutter = Math.ceil(size * 0.05);
    canvas.width = size + gutter * 2;
    canvas.height = size;
    const source = document.createElement('canvas');
    source.width = source.height = size;
    const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const sourceContext = source.getContext('2d');
    if (!sourceContext) return;
    sourceContext.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
    const phase = { time: 0 };
    const band = Math.max(1, Math.round(size / 64));
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, size);
      for (let y = 0; y < size; y += band) {
        const distance = y / size - this.centre;
        const amplitude = 0.008 + 0.036 * Math.exp(-20 * distance * distance);
        const dx = Math.round(size * amplitude * Math.sin(distance * 14 - phase.time));
        ctx.drawImage(source, 0, y, size, band, gutter + dx, y, size, band);
      }
    };
    render();
    this.host.classList.add('rippling');
    this.animation = gsap.to(phase, {
      time: Math.PI * 2,
      duration: 1.65,
      repeat: -1,
      ease: 'none',
      onUpdate: render,
    });
  }

  protected stop() {
    this.animation?.kill();
    this.animation = undefined;
    this.host.classList.remove('rippling');
  }

  ngOnDestroy() {
    this.stop();
  }
}
