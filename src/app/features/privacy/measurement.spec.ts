import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import { refused } from './consent';
import { Measurement, webTags } from './measurement';

function setup(origin = 'https://www.moucchi.me') {
  const reload = vi.fn();
  const cookies: string[] = [];
  const win = {
    location: { origin, reload, search: '' },
    dataLayer: [] as IArguments[],
    sessionStorage: { removeItem: vi.fn() },
    clarity: undefined as { q: IArguments[] } | undefined,
  };
  const doc = {
    defaultView: win,
    documentElement: { lang: 'fr' },
    title: 'Portfolio',
    head: document.createElement('head'),
    referrer: 'https://example.org/user?email=secret',
    createElement: (name: string) => document.createElement(name),
    get cookie() {
      return '_ga=demo; _ga_EXAMPLE123=demo; _clck=demo; _clsk=demo';
    },
    set cookie(value: string) {
      cookies.push(value);
    },
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: DOCUMENT, useValue: doc },
      { provide: webTags, useValue: { analytics: 'G-EXAMPLE123', clarity: 'example123' } },
    ],
  });
  const stats = TestBed.inject(Measurement);
  const scripts = () => [...doc.head.querySelectorAll('script')].map((node) => node.src);
  const commands = () => win.dataLayer.map((entry) => Array.from(entry));
  return { stats, win, doc, scripts, commands, cookies, reload };
}

it('keeps scripts out of non-production builds even with both services selected', () => {
  const { stats, scripts } = setup('http://localhost:4200');
  stats.apply({ analytics: true, clarity: true });
  expect(scripts()).toEqual([]);
});

it('does not queue or request anything before a grant or after refusal', () => {
  const { stats, scripts, commands } = setup();
  stats.page();
  stats.apply(refused);
  stats.project('RANEW');
  expect(scripts()).toEqual([]);
  expect(commands()).toEqual([]);
});

it('only starts Clarity with explicit replay consent and advertising denied', () => {
  const { stats, win, scripts, commands } = setup();
  stats.apply({ analytics: false, clarity: true });
  expect(scripts()).toEqual(['https://www.clarity.ms/tag/example123']);
  expect(Array.from(win.clarity!.q[0])).toEqual([
    'consentv2',
    { ad_Storage: 'denied', analytics_Storage: 'granted' },
  ]);
  expect(commands()).toEqual([]);
});

it('loads Analytics once, counts language changes and projects and omits email and URL parameters', () => {
  const { stats, doc, scripts, commands } = setup();
  for (let i = 0; i < 2; i++) stats.apply({ analytics: true, clarity: false });
  stats.page();
  stats.project('RANEW');
  stats.project('RANEW');
  doc.documentElement.lang = 'en';
  stats.page();
  const contact = document.createElement('section');
  contact.id = 'contact';
  contact.innerHTML = '<a href="mailto:secret@example.org">Mail</a><a download>CV</a>';
  for (const target of contact.children) stats.link({ target } as unknown as MouseEvent);
  expect(scripts()).toEqual(['https://www.googletagmanager.com/gtag/js?id=G-EXAMPLE123']);
  expect(commands()[0]).toEqual([
    'consent',
    'default',
    expect.objectContaining({ analytics_storage: 'denied' }),
  ]);
  expect(commands()[1]).toEqual([
    'consent',
    'update',
    {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    },
  ]);
  expect(commands()[2]).toEqual(['set', expect.objectContaining({ send_page_view: false })]);
  expect(commands()[3][0]).toBe('js');
  expect(commands()[4]).toEqual(['config', 'G-EXAMPLE123', { send_page_view: false }]);
  expect(
    commands()
      .filter((c) => c[0] === 'event')
      .map((c) => c[1]),
  ).toEqual(['page_view', 'project_view', 'page_view', 'email_click', 'cv_click']);
  expect(JSON.stringify(commands())).not.toContain('secret');
  expect(JSON.stringify(commands())).toContain('https://www.moucchi.me/en/');
});

it('revokes replay independently, clears only its cookies and reloads the page', () => {
  const { stats, win, cookies, reload } = setup();
  stats.apply({ analytics: true, clarity: true });
  stats.apply({ analytics: true, clarity: false });
  expect(cookies.some((c) => c.startsWith('_clck='))).toBe(true);
  expect(cookies.some((c) => c.startsWith('_ga='))).toBe(false);
  expect(Array.from(win.clarity!.q[1])).toEqual([
    'consentv2',
    { ad_Storage: 'denied', analytics_Storage: 'denied' },
  ]);
  expect(reload).toHaveBeenCalledOnce();
});

it('drops the Analytics opt-in immediately on withdrawal', () => {
  const { stats, commands, cookies, reload } = setup();
  stats.apply({ analytics: true, clarity: false });
  stats.apply(refused);
  stats.project('ADEMA');
  expect(commands().at(-1)).toEqual([
    'consent',
    'update',
    expect.objectContaining({ analytics_storage: 'denied' }),
  ]);
  expect(cookies.some((c) => c.startsWith('_ga_EXAMPLE123='))).toBe(true);
  expect(reload).toHaveBeenCalledOnce();
});

it.each([
  ['github', 'referral'],
  ['linkedin', 'social'],
  ['cv', 'pdf'],
])('attributes the first view from %s without sending the query to GA4', (source, medium) => {
  const { stats, win, commands, doc } = setup();
  win.location.search = `?utm_source=${source}&utm_medium=${medium}&utm_campaign=portfolio&email=secret`;
  stats.apply({ analytics: true, clarity: false });
  doc.documentElement.lang = 'en';
  stats.page();
  expect(commands()[2]).toEqual([
    'set',
    expect.objectContaining({
      campaign_source: source,
      campaign_medium: medium,
      campaign_name: 'portfolio',
      page_location: 'https://www.moucchi.me/',
    }),
  ]);
  expect(commands().filter((c) => c[0] === 'set')).toHaveLength(1);
  expect(commands().filter((c) => c[1] === 'page_view')).toHaveLength(2);
  expect(JSON.stringify(commands())).not.toMatch(/secret|utm_|\?/);
  expect(win.clarity).toBeUndefined();
});

it('reads the original campaign only on consent even after in-page navigation', () => {
  const { stats, win, commands } = setup();
  const lookup = vi.fn(() => [
    {
      name: 'https://www.moucchi.me/en/?utm_source=GitHub&utm_medium=profile&utm_id=c1&utm_content=repo&utm_term=Java+Angular#projects',
    },
  ]);
  Object.assign(win, { performance: { getEntriesByType: lookup } });
  stats.apply(refused);
  expect(lookup).not.toHaveBeenCalled();
  stats.apply({ analytics: false, clarity: true });
  expect(commands()).toHaveLength(0);
  expect(win.clarity!.q.map((args) => Array.from(args))).toContainEqual([
    'set',
    'campaign_source',
    'github',
  ]);
  stats.apply({ analytics: true, clarity: true });
  expect(commands()[2][1]).toMatchObject({
    campaign_source: 'github',
    campaign_medium: 'profile',
    campaign_id: 'c1',
    campaign_content: 'repo',
    campaign_term: 'Java Angular',
  });
});

it('preserves ordinary referral attribution and rejects ambiguous or unsafe tags', () => {
  const { stats, win, commands } = setup();
  win.location.search =
    '?utm_source=a&utm_source=b&utm_medium=&utm_campaign=user%40example.org' +
    '&utm_term=tel%3A123&utm_content=https://example.org&access_token=secret&utm_id=' +
    'x'.repeat(101);
  stats.apply({ analytics: true, clarity: true });
  expect(commands()[2][1]).toMatchObject({ page_referrer: 'https://example.org' });
  expect(JSON.stringify(commands())).not.toMatch(/campaign_|access_token|secret/);
  expect(win.clarity!.q).toHaveLength(1);
});
