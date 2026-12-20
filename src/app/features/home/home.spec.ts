import { TestBed } from '@angular/core/testing';
import { Home, typewriter } from './home';

it('presents the lantern illustration without the former gallery', () => {
  const fixture = TestBed.createComponent(Home);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  expect(root.querySelector('figure img')?.getAttribute('src')).toBe('art/lanterne.webp');
  expect(root.querySelector('figure img')?.getAttribute('fetchpriority')).toBe('high');
  expect(root.querySelector('figure img')?.getAttribute('loading')).toBe('eager');
  const avif = root.querySelector('figure picture source[type="image/avif"]')!;
  const webp = root.querySelector('figure picture img')!;
  expect(avif.getAttribute('sizes')).toBe(webp.getAttribute('sizes'));
  for (const image of [avif, webp]) {
    expect(image.getAttribute('srcset')?.match(/\d+w/g)).toEqual([
      '384w',
      '576w',
      '768w',
      '1024w',
      '1254w',
    ]);
  }
  expect(root.querySelector('.gallery, .eyebrow')).toBeNull();
  expect(root.querySelectorAll('figure img')).toHaveLength(1);
});

it('keeps each role readable as text and exposes a single name to assistive technology', () => {
  const fixture = TestBed.createComponent(Home);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  expect(root.querySelector('h1')?.getAttribute('aria-label')).toBe('Emmanuel Rafidinjanahary');
  expect(root.querySelectorAll('.name-line[aria-hidden="true"]')).toHaveLength(2);
  expect(root.querySelector('.typed')?.textContent).toBe('Java & Angular Fullstack Developer.');
  expect(root.querySelector('.hero-foot button')).toBeNull();
  expect(root.querySelector('.role .sr-only')?.textContent).toBe(
    'Java & Angular Fullstack Developer. IoT Enthusiast. AI Evangelist. Valorant & Path of Exile 2 Enjoyer.',
  );
});

it('blinks only while holding a complete title between typing and erasing', () => {
  let value = '';
  let blinking = false;
  const animation = typewriter(['Java', 'Angular'], (text, resting) => {
    value = text;
    blinking = resting;
  }).pause();
  try {
    animation.time(0.09);
    expect(value).toBe('Ja');
    expect(blinking).toBe(false);
    animation.time(1);
    expect(value).toBe('Java');
    expect(blinking).toBe(true);
    animation.time(2.824);
    expect(value).toBe('Ja');
    expect(blinking).toBe(false);
    animation.time(3.003);
    expect(value).toBe('Ang');
    expect(blinking).toBe(false);
    animation.time(4);
    expect(value).toBe('Angular');
    expect(blinking).toBe(true);
  } finally {
    animation.kill();
  }
});
