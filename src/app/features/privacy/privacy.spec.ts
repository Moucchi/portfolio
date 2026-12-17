import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { consentKey, duration, readChoice, refused, remember } from './consent';
import { Privacy } from './privacy';

beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup(en = false) {
  const fixture = TestBed.createComponent(Privacy);
  fixture.componentRef.setInput('en', en);
  fixture.componentRef.setInput('email', 'test@example.org');
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  const click = (selector: string) => {
    root.querySelector<HTMLButtonElement>(selector)!.click();
    fixture.detectChanges();
  };
  return { root, click };
}

it('ignores malformed, expired and unexpectedly long permissions', () => {
  const now = Date.now();
  for (const value of [
    'broken',
    '{}',
    JSON.stringify({ analytics: 'true', clarity: false, expires: now + 1 }),
    JSON.stringify({ ...refused, expires: now }),
    JSON.stringify({ ...refused, expires: now + duration + 1 }),
  ]) {
    localStorage.setItem(consentKey, value);
    expect(readChoice(localStorage, now)).toBeNull();
  }
});

it('remembers a refusal in both languages for the same 180 days as consent', () => {
  const { root, click } = setup();
  expect(root.querySelector('aside')?.textContent).toContain('Tout refuser');
  click('aside .choices button');
  const saved = readChoice(localStorage)!;
  expect(saved).toMatchObject(refused);
  expect(saved.expires - Date.now()).toBeCloseTo(duration, -3);
  expect(root.querySelector('aside')).toBeNull();
  expect(setup(true).root.querySelector('aside')).toBeNull();
  expect(readChoice(localStorage, saved.expires)).toBeNull();
});

it('starts with both boxes empty and lets visitors edit their choice in the footer', () => {
  const { root, click } = setup(true);
  const dialog = root.querySelector('dialog')!;
  const open = vi.fn(() => {
    dialog.open = true;
  });
  dialog.showModal = open;
  dialog.close = () => {
    dialog.open = false;
  };
  click('aside .details');
  expect(root.querySelectorAll('input:checked')).toHaveLength(0);
  click('input');
  click('dialog .choices button:last-child');
  expect(readChoice(localStorage)).toMatchObject({ analytics: true, clarity: false });
  click(':scope > button');
  expect(open).toHaveBeenCalledTimes(2);
  expect(root.querySelectorAll('input:checked')).toHaveLength(1);
  click('dialog .choices button');
  expect(readChoice(localStorage)).toMatchObject(refused);
});

it('falls back to no tracking when preferences cannot be saved', () => {
  remember({ analytics: true, clarity: true });
  vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw Error();
  });
  expect(remember(refused)).toBeNull();
  expect(readChoice(localStorage)).toBeNull();
});
