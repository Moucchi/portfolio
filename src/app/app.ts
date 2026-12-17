import { DOCUMENT, PlatformLocation } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Contact } from './features/contact/contact';
import { Home } from './features/home/home';
import { Measurement } from './features/privacy/measurement';
import { Privacy } from './features/privacy/privacy';
import { ProjectGallery } from './features/projects/project-gallery';
import { TechStack } from './features/tech-stack/tech-stack';
import { Valorant } from './features/valorant/valorant';
import { PageNavigation } from './layout/page-navigation';
import { updatePageInfo } from './seo';
import { contactEmail, SocialLinks } from './shared/social-links';

@Component({
  selector: 'app-root',
  imports: [Privacy, Home, ProjectGallery, TechStack, Valorant, Contact, SocialLinks],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
    '(window:popstate)': 'syncLanguage()',
    '(click)': 'measurement.link($event)',
  },
  hostDirectives: [PageNavigation],
})
export class App {
  private readonly doc = inject(DOCUMENT);
  private readonly location = inject(PlatformLocation);
  protected readonly navigation = inject(PageNavigation);
  protected readonly measurement = inject(Measurement);
  protected readonly email = contactEmail;
  protected readonly en = signal(false);
  protected readonly page = computed(() => (this.en() ? '/en/' : '/'));
  protected readonly shortcuts = [
    { id: 'projects', icon: 'folder', fr: 'Projets', en: 'Projects' },
    { id: 'tech-stack', icon: 'layers', fr: 'Tech stack', en: 'Tech stack' },
    { id: 'valorant', icon: 'gamepad', fr: 'Hors du code', en: 'After hours' },
    { id: 'contact', icon: 'mail', fr: 'Contact', en: 'Contact' },
  ] as const;

  constructor() {
    this.syncLanguage();
  }

  protected toggle(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    const url = new URL(this.location.href);
    url.pathname = this.en() ? '/' : '/en/';
    this.location.replaceState(this.location.getState(), '', url.pathname + url.search + url.hash);
    this.syncLanguage();
  }

  protected syncLanguage(): void {
    const path = this.location.pathname;
    this.en.set(path === '/en' || path.startsWith('/en/'));
    updatePageInfo(this.doc, this.en());
    this.measurement.page();
  }
}
