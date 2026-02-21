import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  output,
  viewChild,
  viewChildren,
} from '@angular/core';
import {gsap} from 'gsap';

export interface NavLink {
  label: string;
  href: string;
}

@Component({
  selector: 'nav-overlay',
  templateUrl: './nav-overlay.html',
  styleUrl: './nav-overlay.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavOverlay {
  readonly open = input.required<boolean>();
  readonly links = input.required<NavLink[]>();
  readonly closed = output<void>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly overlay = viewChild<ElementRef<HTMLElement>>('overlay');
  private readonly linkItems = viewChildren<ElementRef<HTMLElement>>('linkItem');
  private readonly meta = viewChild<ElementRef<HTMLElement>>('meta');

  private currentTween: gsap.core.Timeline | gsap.core.Tween | null = null;

  constructor() {
    afterRenderEffect(() => {
      this.currentTween?.kill();
      if (this.open()) {
        this.animateIn();
      } else {
        this.animateOut();
      }
    });

    this.destroyRef.onDestroy(() => {
      this.currentTween?.kill();
    });
  }

  private animateIn(): void {
    const overlayEl = this.overlay()?.nativeElement;
    const linkEls = this.linkItems().map(r => r.nativeElement);
    const metaEl = this.meta()?.nativeElement;
    if (!overlayEl) return;

    gsap.set(overlayEl, {display: 'flex'});

    const timeline = gsap.timeline();
    timeline.fromTo(
      overlayEl,
      {clipPath: 'inset(0 0 100% 0)'},
      {clipPath: 'inset(0 0 0% 0)', duration: 0.6, ease: 'expo.inOut'},
    );

    if (linkEls.length) {
      timeline.fromTo(
        linkEls,
        {y: 120, opacity: 0},
        {y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', stagger: 0.07},
        '-=0.25',
      );
    }

    if (metaEl) {
      timeline.fromTo(
        metaEl,
        {opacity: 0, y: 20},
        {opacity: 1, y: 0, duration: 0.4, ease: 'power2.out'},
        '-=0.3',
      );
    }

    this.currentTween = timeline;
  }

  private animateOut(): void {
    const overlayEl = this.overlay()?.nativeElement;
    if (!overlayEl) return;

    this.currentTween = gsap.to(overlayEl, {
      clipPath: 'inset(0 0 100% 0)',
      duration: 0.5,
      ease: 'expo.inOut',
      onComplete: () => { gsap.set(overlayEl, {display: 'none'}); },
    });
  }

  protected close(): void {
    this.closed.emit();
  }

  protected formatIndex(index: number): string {
    return (index + 1).toString().padStart(2, '0');
  }
}


