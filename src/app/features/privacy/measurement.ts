import { DOCUMENT } from '@angular/common';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { landingCampaign } from './campaign';
import { type Choices, duration, refused } from './consent';

export const webTags = new InjectionToken<{ analytics: string; clarity: string }>(
  'Public web tags',
  {
    factory: () => ({ analytics: 'G-HL8KPMN1QD', clarity: 'ztnsy2qdbu' }),
  },
);
const site = 'https://www.moucchi.me';
const adsDenied = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };

interface Tags extends Window {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: IArguments[] };
  [key: `ga-disable-${string}`]: boolean;
}

@Injectable({ providedIn: 'root' })
export class Measurement {
  private readonly doc = inject(DOCUMENT);
  private readonly tags = inject(webTags);
  private active = refused;
  private currentProject?: string;
  private lastPage?: string;

  apply(choice: Choices) {
    const win = this.doc.defaultView as Tags | null;
    if (!win || win.location.origin !== site) return;
    const previous = this.active;
    this.active = choice;
    if ((previous.analytics && !choice.analytics) || (previous.clarity && !choice.clarity)) {
      this.revoke(win, choice);
      return;
    }
    if (!choice.analytics && !choice.clarity) {
      this.clearCookies(['_ga', '_ga_' + this.tags.analytics.slice(2), '_clck', '_clsk']);
    }
    if (choice.analytics && !previous.analytics) this.startGoogle(win);
    if (choice.clarity && !previous.clarity) this.startClarity(win);
  }

  private load(src: string) {
    const script = this.doc.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = src;
    this.doc.head.append(script);
  }

  private startGoogle(win: Tags) {
    const queue = (win.dataLayer ??= []);
    const gtag = (win.gtag = function (..._args: unknown[]) {
      queue.push(arguments);
    });
    gtag('consent', 'default', { ...adsDenied, analytics_storage: 'denied' });
    gtag('consent', 'update', { ...adsDenied, analytics_storage: 'granted' });
    gtag('set', {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: duration / 1000,
      cookie_update: false,
      ...this.pageData(),
      ...landingCampaign(win),
    });
    gtag('js', new Date());
    gtag('config', this.tags.analytics, { send_page_view: false });
    this.page();
    this.load('https://www.googletagmanager.com/gtag/js?id=' + this.tags.analytics);
  }

  private startClarity(win: Tags) {
    const queue: IArguments[] = [];
    win.clarity = function (..._args: unknown[]) {
      queue.push(arguments);
    };
    win.clarity.q = queue;
    win.clarity('consentv2', { analytics_Storage: 'granted', ad_Storage: 'denied' });
    for (const [key, value] of Object.entries(landingCampaign(win))) {
      win.clarity('set', key, value);
    }
    this.load('https://www.clarity.ms/tag/' + this.tags.clarity);
  }

  private pageData() {
    const en = this.doc.documentElement.lang === 'en';
    const referrer = this.doc.referrer;
    return {
      page_location: site + (en ? '/en/' : '/'),
      page_referrer: /^https?:\/\//.test(referrer) ? new URL(referrer).origin : '',
      page_title: this.doc.title,
      site_language: en ? 'en' : 'fr',
    };
  }

  page() {
    if (!this.active.analytics) return;
    const location = this.pageData().page_location;
    if (location === this.lastPage) return;
    this.lastPage = location;
    this.event('page_view');
  }

  project(name?: string) {
    if (!this.active.analytics || name === this.currentProject) return;
    this.currentProject = name;
    if (name) this.event('project_view', { project_name: name });
  }

  link(event: MouseEvent) {
    if (!this.active.analytics || !(event.target instanceof Element)) return;
    const anchor = event.target.closest('a');
    if (anchor?.matches('a[download]')) this.event('cv_click');
    if (anchor?.matches('#contact a[href^="mailto:"]')) this.event('email_click');
  }

  private event(
    name: 'page_view' | 'project_view' | 'email_click' | 'cv_click',
    params: { project_name?: string } = {},
  ) {
    const win = this.doc.defaultView as Tags | null;
    win?.gtag?.('event', name, { ...this.pageData(), ...params });
  }

  private revoke(win: Tags, choice: Choices) {
    if (!choice.analytics) {
      win[`ga-disable-${this.tags.analytics}`] = true;
      win.gtag?.('consent', 'update', { ...adsDenied, analytics_storage: 'denied' });
      this.clearCookies(['_ga', '_ga_' + this.tags.analytics.slice(2)]);
    }
    if (!choice.clarity) {
      win.clarity?.('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
      win.clarity?.('stop');
      this.clearCookies(['_clck', '_clsk']);
      this.clearClaritySession(win);
    }
    win.location.reload();
  }

  private clearClaritySession(win: Window): void {
    try {
      win.sessionStorage.removeItem('_cltk');
    } catch {
      return;
    }
  }

  private clearCookies(names: string[]) {
    let existing: string[];
    try {
      existing = this.doc.cookie.split(';').map((pair) => pair.trim().split('=', 1)[0] ?? '');
    } catch {
      return;
    }
    for (const name of names) {
      if (!existing.includes(name)) continue;
      for (const domain of ['', '; Domain=www.moucchi.me', '; Domain=moucchi.me']) {
        try {
          this.doc.cookie = name + '=; Max-Age=0; Path=/' + domain;
        } catch {
          return;
        }
      }
    }
  }
}
