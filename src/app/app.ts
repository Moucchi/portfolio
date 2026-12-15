import { Measurement } from './features/measurement';
import { Privacy } from './features/privacy';
import { watchReadingScale } from './features/reading-scale';
import { AsciiMark } from './features/ascii-mark';
import { stepProject, watchProjectNavigation } from './features/section-scroll';
import { updatePageInfo } from './seo';
import { DOCUMENT, NgOptimizedImage, PlatformLocation } from '@angular/common';
import { TechStack } from './features/tech-stack';
import { projects } from './features/projects';
import { gsap } from 'gsap';
import { observeReveals } from './features/reveals';
import { Component, signal, afterNextRender, inject, ElementRef, DestroyRef } from '@angular/core';
import { Home } from './features/home/home';

@Component({
  selector: 'app-root',
  imports: [Privacy, Home, TechStack, AsciiMark, NgOptimizedImage],
  templateUrl: './app.html',
  host: {
    class: 'block',
    '(window:popstate)': 'syncLanguage()',
    '(click)': 'measurement.link($event)',
  },
})
export class App {
  protected readonly measurement = inject(Measurement);
  readonly email = 'emmanuel.rafidinjanahary@etu.univ-cotedazur.fr';
  readonly copied = signal(false);
  readonly copyError = signal(false);
  private resetMessage?: number;
  readonly projects = projects;
  readonly stepProject = stepProject;
  readonly shortcuts = [
    { id: 'projects', icon: 'folder', fr: 'Projets', en: 'Projects' },
    { id: 'tech-stack', icon: 'layers', fr: 'Tech stack', en: 'Tech stack' },
    { id: 'valorant', icon: 'gamepad', fr: 'Hors du code', en: 'After hours' },
    { id: 'contact', icon: 'mail', fr: 'Contact', en: 'Contact' },
  ];
  readonly active = signal(projects[0].name);
  readonly activeSection = signal('top');
  en = false;
  page = '';

  private readonly doc = inject(DOCUMENT);

  constructor() {
    this.syncLanguage(inject(PlatformLocation).pathname);
    const host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => clearTimeout(this.resetMessage));
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) return;
      const start = () => {
        destroy.onDestroy(watchProjectNavigation(host));
        const blocks = Array.from(host.querySelectorAll<HTMLElement>(
          '.story, #tech-stack, #valorant, #contact, footer'
        ));
        const footer = host.querySelector('footer')!;
        let tracker: IntersectionObserver;
        const updateTracker = () => {
          tracker?.disconnect();
          const visible = new Set<Element>();
          const middle = Math.floor(window.innerHeight / 2);
          tracker = new IntersectionObserver(entries => {
            for (const entry of entries) {
              if (entry.isIntersecting) visible.add(entry.target);
              else visible.delete(entry.target);
            }
            const current = blocks.find(block => visible.has(block));
            this.measurement.project(current?.classList.contains('story') ? current.id : undefined);
            if (current?.classList.contains('story')) {
              this.active.set(current.id);
              this.activeSection.set('projects');
            } else {
              this.activeSection.set(visible.has(footer) ? 'contact' : current?.id ?? 'top');
            }
          }, { rootMargin: `-${middle}px -${Math.floor(innerWidth * .49)}px 0px` });
          blocks.forEach(block => tracker.observe(block));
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
      ready.observe(this.doc.documentElement);
      destroy.onDestroy(() => ready.disconnect());
    });
  }

  async copyEmail() {
    window.clearTimeout(this.resetMessage);
    try {
      await navigator.clipboard.writeText(this.email);
      this.copied.set(true);
      this.copyError.set(false);
    } catch {
      this.copied.set(false);
      this.copyError.set(true);
    }
    this.resetMessage = window.setTimeout(() => {
      this.copied.set(false);
      this.copyError.set(false);
    }, 3500);
  }

  toggle(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const url = new URL(location.href);
    url.pathname = this.en ? '/' : '/en/';
    history.replaceState(history.state, '', url);
    this.syncLanguage();
  }

  protected syncLanguage(path = location.pathname) {
    this.en = path === '/en' || path.startsWith('/en/');
    this.page = this.en ? '/en/' : '/';
    updatePageInfo(this.doc, this.en);
    this.measurement.page();
  }
}
