import { afterNextRender, DestroyRef, Directive, ElementRef, inject, signal } from '@angular/core';
import { gsap } from 'gsap';
import { Measurement } from '../features/privacy/measurement';
import { projects } from '../features/projects/projects';
import { watchReadingScale } from './reading-scale';
import { observeReveals } from './reveals';
import { watchProjectNavigation } from './section-scroll';

@Directive({ selector: '[appPageNavigation]' })
export class PageNavigation {
  private readonly currentProject = signal(projects[0].name);
  private readonly section = signal('top');
  private readonly measurement = inject(Measurement);
  readonly active = this.currentProject.asReadonly();
  readonly activeSection = this.section.asReadonly();

  constructor() {
    const host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) return;
      const start = () => {
        destroy.onDestroy(watchProjectNavigation(host));
        const blocks = Array.from(
          host.querySelectorAll<HTMLElement>('.story, #tech-stack, #valorant, #contact, footer'),
        );
        const footer = host.querySelector('footer');
        let tracker: IntersectionObserver;
        const updateTracker = () => {
          tracker?.disconnect();
          const visible = new Set<Element>();
          const middle = Math.floor(window.innerHeight / 2);
          tracker = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) visible.add(entry.target);
                else visible.delete(entry.target);
              }
              const current = blocks.find((block) => visible.has(block));
              this.measurement.project(
                current?.classList.contains('story') ? current.id : undefined,
              );
              if (current?.classList.contains('story')) {
                this.currentProject.set(current.id);
                this.section.set('projects');
              } else {
                this.section.set(
                  footer && visible.has(footer) ? 'contact' : (current?.id ?? 'top'),
                );
              }
            },
            { rootMargin: `-${middle}px -${Math.floor(innerWidth * 0.49)}px 0px` },
          );
          blocks.forEach((block) => tracker.observe(block));
        };
        updateTracker();
        window.addEventListener('resize', updateTracker);
        destroy.onDestroy(() => {
          tracker.disconnect();
          window.removeEventListener('resize', updateTracker);
        });

        const media = gsap.matchMedia();
        media.add('(prefers-reduced-motion: no-preference)', () => observeReveals(host));
        destroy.onDestroy(() => media.revert());
        if (window.ResizeObserver) destroy.onDestroy(watchReadingScale(host));
      };
      if (!window.ResizeObserver) return start();
      const ready = new ResizeObserver(() => {
        ready.disconnect();
        start();
      });
      ready.observe(host.ownerDocument.documentElement);
      destroy.onDestroy(() => ready.disconnect());
    });
  }
}
