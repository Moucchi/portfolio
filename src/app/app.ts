import { TechStack } from './features/tech-stack';
import { projects } from './features/projects';
import { gsap } from 'gsap';
import { observeReveals } from './features/reveals';
import { Component, signal, afterNextRender, inject, ElementRef, DestroyRef } from '@angular/core';
import { Home } from './features/home/home';

@Component({
  selector: 'app-root',
  imports: [Home, TechStack],
  templateUrl: './app.html',
  host: { class: 'block', '(window:popstate)': 'syncLanguage()' },
})
export class App {
  readonly email = 'emmanuel.rafidinjanahary@etu.univ-cotedazur.fr';
  readonly copied = signal(false);
  readonly copyError = signal(false);
  private resetMessage?: number;
  readonly projects = projects;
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

  constructor() {
    this.syncLanguage();
    const host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => window.clearTimeout(this.resetMessage));
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) return;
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
          if (current?.classList.contains('story')) {
            this.active.set(current.id);
            this.activeSection.set('projects');
          } else {
            this.activeSection.set(visible.has(footer) ? 'contact' : current?.id ?? 'top');
          }
        }, { rootMargin: `-${middle}px 0px 0px` });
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

  toggle() {
    const url = new URL(location.href);
    url.searchParams.set('lang', this.en ? 'fr' : 'en');
    history.replaceState(null, '', url);
    this.syncLanguage();
  }

  protected syncLanguage() {
    this.page = location.pathname + location.search;
    this.en = new URLSearchParams(location.search).get('lang') === 'en';
    document.documentElement.lang = this.en ? 'en' : 'fr';
    document.querySelector('meta[name="description"]')?.setAttribute('content', this.en
      ? 'Emmanuel Rafidinjanahary, aka Moucchi. Angular, Java, Spring Boot and IoT projects in Madagascar.'
      : 'Portfolio d’Emmanuel Rafidinjanahary, alias Moucchi. Projets Angular, Java, Spring Boot et IoT à Madagascar.');
    document.title = 'Emmanuel Rafidinjanahary — ' + (this.en ? 'Full-stack Developer' : 'Développeur full-stack');
  }
}
