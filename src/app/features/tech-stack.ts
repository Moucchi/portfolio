import {
  afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, input, signal, untracked, viewChild,
} from '@angular/core';

import { logos } from './tech-logos';

const cycleMs = 1000;
const frames = 12;
const frameMs = 25;

@Component({
  selector: 'tech-stack',
  templateUrl: './tech-stack.html',
  styleUrl: './tech-stack.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TechStack {
  readonly en = input(false);
  protected readonly groups = [
    { fr: 'Langages', en: 'Languages', tools: ['Java', 'TypeScript', 'C++'] },
    { fr: 'Front-end', en: 'Frontend', tools: ['Angular', 'RxJS', 'Tailwind CSS', 'GSAP'] },
    { fr: 'Back-end', en: 'Backend', tools: ['Spring Boot', 'Spring MVC'] },
    { fr: 'Données', en: 'Data', tools: ['PostgreSQL'] },
    { fr: 'Objets connectés', en: 'IoT', tools: ['ESP32', 'MQTT', 'KiCad'] },
    { fr: 'Outils et tests', en: 'Tools & testing', tools: ['Git', 'Docker', 'JUnit'] },
  ] as const;
  protected readonly frame = signal<string>(logos.Java);
  protected readonly tools = this.groups.flatMap(group => [...group.tools]);
  protected readonly active = signal(0);
  private readonly art = viewChild.required<ElementRef<HTMLElement>>('art');

  constructor() {
    afterRenderEffect(onCleanup => {
      const figure = this.art().nativeElement;
      if (!window.matchMedia || !window.IntersectionObserver) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let timer: number | undefined;
      let visible = false;
      const hold = () => {
        timer = window.setTimeout(() => {
          const next = (this.active() + 1) % this.tools.length;
          const target = logos[this.tools[next]];
          const interpolate = morph(this.frame(), target);
          let step = 0;
          const move = () => {
            if (++step < frames) {
              this.frame.set(interpolate(step / frames));
              timer = window.setTimeout(move, frameMs);
            } else {
              this.active.set(next);
              this.frame.set(target);
              hold();
            }
          };
          timer = window.setTimeout(move, frameMs);
        }, cycleMs - frames * frameMs);
      };
      const sync = () => {
        window.clearTimeout(timer);
        this.frame.set(logos[this.tools[untracked(this.active)]]);
        if (visible && !document.hidden && !reduced.matches) hold();
      };
      const observer = new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
      });
      const applyMotion = () => {
        observer.disconnect();
        visible = false;
        sync();
        if (!reduced.matches) observer.observe(figure);
      };
      applyMotion();
      document.addEventListener('visibilitychange', sync);
      reduced.addEventListener('change', applyMotion);
      onCleanup(() => {
        window.clearTimeout(timer);
        observer.disconnect();
        document.removeEventListener('visibilitychange', sync);
        reduced.removeEventListener('change', applyMotion);
      });
    });
  }
}

function morph(source: string, target: string) {
  const cells = (art: string) => art.split('\n').flatMap((row, y) =>
    Array.from(row, (glyph, x) => ({ glyph, x, y })).filter(p => p.glyph !== ' '));
  const from = cells(source);
  const to = cells(target);
  const count = Math.max(from.length, to.length);
  const grid = Array<string>(53 * 28);
  return (time: number) => {
    const t = time * time * (3 - 2 * time);
    grid.fill(' ');
    for (let y = 0; y < 27; y++) grid[y * 53 + 52] = '\n';
    for (let i = 0; i < count; i++) {
      const a = from[Math.floor(i * from.length / count)];
      const b = to[Math.floor(i * to.length / count)];
      const x = Math.round(a.x + (b.x - a.x) * t);
      const y = Math.round(a.y + (b.y - a.y) * t);
      grid[y * 53 + x] = t < .5 ? a.glyph : b.glyph;
    }
    return grid.join('');
  };
}
