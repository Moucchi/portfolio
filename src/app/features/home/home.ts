import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {gsap} from 'gsap';

@Component({
  selector: 'home',
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home implements AfterViewInit {
  protected readonly displayedTitle = signal('');
  protected readonly firstName = signal('Emmanuel');
  protected readonly lastName = signal('R');

  private readonly titles: readonly string[] = ['Full stack web-developer', 'Data scientist', 'Valorant maniac.'];
  private readonly destroyRef = inject(DestroyRef);
  private readonly cursor = viewChild<ElementRef<HTMLSpanElement>>('cursor');
  private readonly typeState: { progress: number } = {progress: 0};
  private readonly typeSpeedPerChar = 0.08;
  private readonly eraseSpeedPerChar = 0.04;
  private readonly holdDelay = 1.2;

  ngAfterViewInit(): void {
    const blinkTween = this.blink();
    const typewriter = this.buildTypewriterTimeline();

    this.destroyRef.onDestroy(() => {
      typewriter.kill();
      blinkTween?.kill();
    });
  }

  private buildTypewriterTimeline(): gsap.core.Timeline {
    const timeline = gsap.timeline({repeat: -1});

    this.titles.forEach((title) => {
      const typeDuration = Math.max(title.length * this.typeSpeedPerChar, 0.2);
      const eraseDuration = Math.max(title.length * this.eraseSpeedPerChar, 0.2);

      timeline
        .set(this.typeState, {progress: 0})
        .to(this.typeState, {
          duration: typeDuration,
          progress: 1,
          ease: 'none',
          onUpdate: () => this.updateTitleFromProgress(title),
        })
        .call(() => this.displayedTitle.set(title))
        .to({}, {duration: this.holdDelay})
        .to(this.typeState, {
          duration: eraseDuration,
          progress: 0,
          ease: 'none',
          onUpdate: () => this.updateTitleFromProgress(title),
        });
    });

    return timeline;
  }

  private updateTitleFromProgress(title: string): void {
    const maxChars = Math.round(title.length * this.typeState.progress);
    const clamped = Math.min(title.length, Math.max(0, maxChars));
    this.displayedTitle.set(title.slice(0, clamped));
  }

  private blink(): gsap.core.Tween | null {
    const cursorElement = this.cursor()?.nativeElement;
    if (!cursorElement) return null;

    return gsap.to(cursorElement, {
      opacity: 0,
      repeat: -1,
      yoyo: true,
      duration: 0.5,
      ease: 'power2.inOut',
    });
  }
}
