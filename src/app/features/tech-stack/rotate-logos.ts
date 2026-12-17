import { afterRenderEffect, Directive, input, model, untracked } from '@angular/core';
import { logos } from './tech-logos';

const cycleMs = 1000;
const frames = 12;
const frameMs = 25;

@Directive({ selector: '[rotateLogos]' })
export class RotateLogos {
  readonly figure = input.required<HTMLElement>({ alias: 'rotateLogos' });
  readonly tools = input.required<readonly (keyof typeof logos)[]>();
  readonly frame = model.required<string>();
  readonly active = model.required<number>();

  constructor() {
    afterRenderEffect((onCleanup) => {
      const figure = this.figure();
      const tools = this.tools();
      if (!tools.length) return;
      if (!window.matchMedia || !window.IntersectionObserver) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let timer: number | undefined;
      let visible = false;
      const hold = () => {
        timer = window.setTimeout(
          () => {
            const next = (this.active() + 1) % tools.length;
            const tool = tools[next];
            if (!tool) return;
            const target = logos[tool];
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
          },
          cycleMs - frames * frameMs,
        );
      };
      const sync = () => {
        window.clearTimeout(timer);
        const tool = tools[untracked(this.active)];
        if (tool) this.frame.set(logos[tool]);
        if (visible && !document.hidden && !reduced.matches) hold();
      };
      const observer = new IntersectionObserver((entries) => {
        visible = entries.at(-1)?.isIntersecting ?? false;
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
  const cells = (art: string) =>
    art
      .split('\n')
      .flatMap((row, y) =>
        Array.from(row, (glyph, x) => ({ glyph, x, y })).filter((p) => p.glyph !== ' '),
      );
  const from = cells(source);
  const to = cells(target);
  const count = Math.max(from.length, to.length);
  const grid = Array<string>(53 * 28);
  return (time: number) => {
    const t = time * time * (3 - 2 * time);
    grid.fill(' ');
    for (let y = 0; y < 27; y++) grid[y * 53 + 52] = '\n';
    for (let i = 0; i < count; i++) {
      const a = from[Math.floor((i * from.length) / count)];
      const b = to[Math.floor((i * to.length) / count)];
      if (!a || !b) continue;
      const x = Math.round(a.x + (b.x - a.x) * t);
      const y = Math.round(a.y + (b.y - a.y) * t);
      grid[y * 53 + x] = t < 0.5 ? a.glyph : b.glyph;
    }
    return grid.join('');
  };
}
